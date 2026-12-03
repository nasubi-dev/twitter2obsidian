/**
 * Background script for Twitter to Obsidian extension
 * Handles communication between content script and Obsidian Local REST API
 */

// Chrome has no `browser`; its `chrome` namespace returns promises too (MV3).
// Firefox already defines `browser`, so this is a no-op there.
globalThis.browser ??= globalThis.chrome;

// Handle keyboard shortcut command
browser.commands.onCommand.addListener(async (command) => {
  if (command === "save-tweet") {
    const tabs = await browser.tabs.query({
      active: true,
      currentWindow: true,
    });
    // Any X page: content.js saves the tweet focused with J/K, or the
    // tweet of a /status/ page when nothing is focused.
    if (tabs[0] && /^https:\/\/(x|twitter)\.com\//.test(tabs[0].url || "")) {
      handleSaveTweet(tabs[0]);
    }
  }
});

/** UI text in the browser's language (_locales/<lang>/messages.json) */
function t(key, ...subs) {
  return browser.i18n.getMessage(key, subs.map(String)) || key;
}

/**
 * Handle save tweet action (from a keyboard shortcut)
 * slot: 1〜3（Cmd+O のあとに押した番号）。省略すると 1 番のフォルダ
 * intent: Cmd+O → 3 で入れた一行メモ。空なら frontmatter に書かない
 */
async function handleSaveTweet(tab, slot = 1, intent = "") {
  try {
    // Show loading toast
    await browser.tabs.sendMessage(tab.id, {
      action: "showToast",
      text: t("toastSaving"),
      type: "info",
    });

    // Extract tweet from content script
    const extractResult = await browser.tabs.sendMessage(tab.id, {
      action: "extractTweet",
    });

    if (!extractResult.success) {
      await browser.tabs.sendMessage(tab.id, {
        action: "showToast",
        text: "❌ " + extractResult.error,
        type: "error",
      });
      showNotification(t("notifyErrorTitle"), extractResult.error, "error");
      return;
    }

    // Save tweet
    const saveResult = await saveTweetToObsidian(extractResult.data, slot, intent);

    if (saveResult.success || saveResult.alreadyExists) {
      browser.tabs
        .sendMessage(tab.id, {
          action: "markSaved",
          tweetId: extractResult.data.tweetId,
        })
        .catch(() => {});
    }

    if (saveResult.success) {
      await browser.tabs.sendMessage(tab.id, {
        action: "showToast",
        text: t("toastSaved"),
        type: "success",
      });
      showNotification(
        t("notifySavedTitle"),
        t("notifySavedBody", saveResult.filepath),
        "success"
      );
    } else if (saveResult.alreadyExists) {
      await browser.tabs.sendMessage(tab.id, {
        action: "showToast",
        text: t("toastAlreadySaved"),
        type: "info",
      });
      showNotification(t("notifyAlreadyTitle"), t("notifyAlreadyBody"), "info");
    } else {
      await browser.tabs.sendMessage(tab.id, {
        action: "showToast",
        text: "❌ " + (saveResult.error || t("errorSaveFailed")),
        type: "error",
      });
      showNotification(
        t("notifyErrorTitle"),
        saveResult.error || t("errorSaveFailed"),
        "error"
      );
    }
  } catch (error) {
    console.error("Error handling save tweet:", error);
    try {
      await browser.tabs.sendMessage(tab.id, {
        action: "showToast",
        text: "❌ " + error.message,
        type: "error",
      });
    } catch (e) {
      // Ignore if can't send message to tab
    }
    showNotification(t("notifyErrorTitle"), error.message, "error");
  }
}

// Listen for messages from content script
addMessageHandler(async (message, sender) => {
  if (message.action === "saveShortcut") {
    // Plain "o" pressed on an X page (content.js listens for it, because
    // manifest commands can't bind a key without a modifier).
    // Cmd+O → 1/2/3 also arrives here with message.slot set.
    // Cmd+O → 3 also carries the one-line note typed in content.js (intent).
    if (sender.tab) handleSaveTweet(sender.tab, message.slot || 1, message.intent);
    return;
  }

  if (message.action === "getFolderSlots") {
    // content.js shows these in the Cmd+O picker toast.
    const settings = await getSettings();
    return { folders: folderSlots(settings) };
  }

  if (message.action === "checkSaved") {
    // Drives the chip next to the bookmark button. Any failure (no API key,
    // Obsidian closed) just reads as "not saved".
    try {
      const settings = await getSettings();
      if (!settings.apiKey || !settings.endpoint) return { saved: false };
      // Saved in any of the 1〜3 folders counts as saved.
      for (const folder of folderSlots(settings)) {
        if (folder && (await checkFileExists(settings, tweetFilepath(folder, message.data)))) {
          return { saved: true };
        }
      }
      return { saved: false };
    } catch (error) {
      return { saved: false };
    }
  }

  if (message.action === "saveTweet") {
    try {
      const result = await saveTweetToObsidian(message.data);
      return Promise.resolve(result);
    } catch (error) {
      console.error("Error saving tweet:", error);
      return Promise.resolve({ success: false, error: error.message });
    }
  }
});

/** Vault path of a tweet's note: {folder}/{username}-{tweetId}.md */
function tweetFilepath(folder, { username, tweetId }) {
  return `${folder}/${username}-${tweetId}.md`;
}

/** Folders for slots 1〜3 (index 0〜2). An empty string means the slot is unused. */
function folderSlots(settings) {
  return [settings.folderPath, settings.folderPath2, settings.folderPath3];
}

/**
 * Save tweet to Obsidian via Local REST API
 * slot: 1〜3。空のフォルダの番号を選んだときはエラーにする
 */
async function saveTweetToObsidian(tweetData, slot = 1, intent = "") {
  const settings = await getSettings();

  if (!settings.apiKey || !settings.endpoint) {
    throw new Error(t("errorNoSettings"));
  }

  const folder = folderSlots(settings)[slot - 1];
  if (!folder) {
    throw new Error(t("errorFolderNotSet", slot));
  }

  const { tweetId, images } = tweetData;

  const filepath = tweetFilepath(folder, tweetData);

  // Check if file already exists
  const exists = await checkFileExists(settings, filepath);
  if (exists) {
    return {
      success: false,
      error: "Tweet already saved",
      alreadyExists: true,
    };
  }

  // The page only renders the first few photos of a post (X allows up to 20),
  // so take the full media list from the fxtwitter API and keep the DOM
  // list as the fallback when the lookup fails.
  const fxTweet = await lookupTweet(tweetId);
  // X Articles: the post itself is just a link to /i/article/<id>, and the
  // title, body blocks and images come from fxtwitter's tweet.article.
  const article = fxTweet?.article?.content ? fxTweet.article : null;
  const allImages = article
    ? mergeImageUrls(articleImages(article), images)
    : mergeImages(images, fxTweet?.media);
  // A video past the rendered grid has no player in the DOM, so trust the API too.
  const hasVideo =
    tweetData.hasVideo || (fxTweet?.media?.videos?.length || 0) > 0;
  // Link card (OGP) of an external link. Articles keep their own layout.
  const card = article ? null : linkCard(fxTweet?.card);
  const text = article ? tweetData.text : expandLinks(tweetData.text, fxTweet, card);
  const quoted = tweetData.quoted
    ? {
        ...tweetData.quoted,
        text: expandLinks(tweetData.quoted.text, fxTweet?.quote, null),
        images: mergeImages(tweetData.quoted.images, fxTweet?.quote?.media),
        hasVideo:
          tweetData.quoted.hasVideo ||
          (fxTweet?.quote?.media?.videos?.length || 0) > 0,
      }
    : tweetData.quoted;

  // Copy images into the vault first, so the note survives the post being
  // deleted. Images that fail keep their pbs.twimg.com URL.
  const localImages = await saveImagesToVault(settings, [
    ...allImages,
    ...(quoted?.images || []),
    ...(card?.image ? [card.image] : []),
  ]);

  // Same for videos (mp4 via the fxtwitter API). Failures keep the X link only.
  const { videos: localVideos, quotedVideos: localQuotedVideos } =
    hasVideo || quoted?.hasVideo
      ? await saveVideosToVault(settings, fxTweet)
      : { videos: [], quotedVideos: [] };

  // Generate markdown content
  const markdown = generateMarkdown({
    ...tweetData,
    text,
    card,
    hasVideo,
    images: allImages,
    quoted,
    localImages,
    localVideos,
    localQuotedVideos,
    intent,
    article,
  });

  // Save to Obsidian
  let response;
  try {
    response = await fetch(buildVaultUrl(settings, filepath), {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${settings.apiKey}`,
        "Content-Type": "text/markdown",
      },
      body: markdown,
    });
  } catch (error) {
    // fetch only rejects on transport-level problems, so the endpoint is
    // unreachable rather than the request being refused by the plugin.
    throw new Error(t("errorUnreachable", settings.endpoint, error.message));
  }

  if (!response.ok) {
    const errorText = await response.text();
    if (response.status === 401 || response.status === 403) {
      throw new Error(t("errorRejected", response.status));
    }
    throw new Error(t("errorSaveStatus", response.status, errorText));
  }

  return { success: true, filepath };
}

// Vault folder for downloaded images. Keep in sync with scripts/localize-images.mjs
// (the vault's .gitignore excludes this folder).
const IMAGE_FOLDER = "assets/twitter";

/**
 * The post text with t.co links expanded to the URLs they point at, using
 * fxtwitter's raw_text.facets. X hides the last link from the text when it
 * shows a link card for it, so that one is added back on its own line.
 * Without the API (lookup failed) the t.co URLs stay as they are.
 */
function expandLinks(text, fxTweet, card) {
  let out = text || "";
  const urls = (fxTweet?.raw_text?.facets || []).filter(
    (f) => f.type === "url" && f.original && f.replacement
  );
  urls.forEach((f, i) => {
    if (out.includes(f.original)) {
      out = out.split(f.original).join(f.replacement);
    } else if (card && i === urls.length - 1 && !out.includes(f.replacement)) {
      out = out ? `${out}\n${f.replacement}` : f.replacement;
    }
  });
  return out;
}

/** fxtwitter tweet.card as { url, title, domain, description, image }, or null */
function linkCard(card) {
  if (!card?.url || !card.title) return null;
  const image = card.image?.url;
  return {
    url: card.url,
    title: card.title,
    domain: card.domain || "",
    description: card.description || "",
    image: image && image.startsWith("https://pbs.twimg.com/") ? image : null,
  };
}

/**
 * The link card under the post text: title linked to the URL, domain,
 * description and the card image (vault copy if saved).
 */
function linkCardSection(card, localImages) {
  const title = card.title.replace(/\s+/g, " ").replace(/([\[\]])/g, "\\$1");
  const url = /[\s()<>]/.test(card.url) ? `<${card.url}>` : card.url;
  let out = `> [${title}](${url})\n`;
  if (card.domain) out += `> ${card.domain}\n`;
  if (card.description) {
    out += `>\n> ${card.description.replace(/\s*\n\s*/g, " ")}\n`;
  }
  if (card.image) {
    out += `>\n> ${imageEmbed(card.title, card.image, localImages)}`;
  }
  return out;
}

/** Image URL without query and extension, e.g. https://pbs.twimg.com/media/<id> */
function imageBase(url) {
  return url.split("?")[0].replace(/\.(?:jpe?g|png|webp|gif)$/i, "");
}

/** Vault path for an image: assets/twitter/<media id>.webp */
function imageVaultPath(url) {
  // Link card images: card_img/<card image id>/<hash>
  const card = imageBase(url).match(/\/card_img\/(\d+)\//);
  if (card) return `${IMAGE_FOLDER}/card_img-${card[1]}.webp`;
  return `${IMAGE_FOLDER}/${imageBase(url).split("/").pop()}.webp`;
}

/**
 * Download pbs.twimg.com images (webp, large) and write them into the vault.
 * Returns a Map of original URL -> vault path for the ones that were saved.
 * A failure never blocks saving the note; that image just stays a URL.
 */
async function saveImagesToVault(settings, urls) {
  const saved = new Map();
  for (const url of new Set(urls)) {
    if (!url.startsWith("https://pbs.twimg.com/")) continue;
    try {
      const res = await fetch(`${imageBase(url)}?format=webp&name=large`);
      if (!res.ok) continue;
      const blob = await res.blob();
      const filepath = imageVaultPath(url);
      const put = await fetch(buildVaultUrl(settings, filepath), {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${settings.apiKey}`,
          "Content-Type": "image/webp",
        },
        body: blob,
      });
      if (put.ok) saved.set(url, filepath);
    } catch (error) {
      console.warn("Could not save image", url, error);
    }
  }
  return saved;
}

// Videos: highest variant at or below this height, skipped above MAX_VIDEO_BYTES.
// X's mp4 is already small (35 s at 720p is about 2.3 MB); re-encoding to webm
// made it larger, so the mp4 is saved as is. See docs/notes/動画のローカル保存.md
const MAX_VIDEO_HEIGHT = 720;
const MAX_VIDEO_BYTES = 30 * 1024 * 1024;

/** Height of a video.twimg.com variant from its "/<w>x<h>/" path part, or null */
function variantHeight(url) {
  const m = url.match(/\/(\d+)x(\d+)\//);
  return m ? Number(m[2]) : null;
}

/**
 * Pick the mp4 variant to save from an fxtwitter video object:
 * the tallest at or below MAX_VIDEO_HEIGHT, else the shortest.
 * Variants without a size in the URL (GIFs) rank by bitrate.
 */
function pickVideoVariant(video) {
  const mp4s = (video?.variants || []).filter(
    (v) => v.content_type === "video/mp4" && v.url
  );
  if (mp4s.length === 0) return video?.url || null;
  const sized = mp4s.map((v) => ({ ...v, h: variantHeight(v.url) }));
  const known = sized.filter((v) => v.h !== null);
  if (known.length === 0) {
    return sized.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))[0].url;
  }
  const fits = known.filter((v) => v.h <= MAX_VIDEO_HEIGHT);
  if (fits.length > 0) {
    return fits.sort((a, b) => b.h - a.h || (b.bitrate || 0) - (a.bitrate || 0))[0].url;
  }
  return known.sort((a, b) => a.h - b.h)[0].url;
}

/**
 * Media id of a video.twimg.com URL:
 * ext_tw_video/<id>/..., amplify_video/<id>/..., tweet_video/<name>.mp4
 */
function videoMediaId(url) {
  const path = url.split("?")[0];
  const m = path.match(/\/(?:ext_tw_video|amplify_video)\/(\d+)\//);
  if (m) return m[1];
  const t = path.match(/\/tweet_video\/([^/]+)\.mp4$/);
  return t ? t[1] : null;
}

/** Vault path for a video: assets/twitter/<media id>.mp4 */
function videoVaultPath(url) {
  const id = videoMediaId(url);
  return id ? `${IMAGE_FOLDER}/${id}.mp4` : null;
}

/** Download one mp4 and PUT it into the vault. Returns the vault path or null. */
async function saveVideoToVault(settings, url) {
  const filepath = videoVaultPath(url);
  if (!filepath) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const length = Number(res.headers.get("content-length") || 0);
    if (length > MAX_VIDEO_BYTES) {
      res.body?.cancel();
      return null;
    }
    const blob = await res.blob();
    if (blob.size > MAX_VIDEO_BYTES) return null;
    const put = await fetch(buildVaultUrl(settings, filepath), {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${settings.apiKey}`,
        "Content-Type": "video/mp4",
      },
      body: blob,
    });
    return put.ok ? filepath : null;
  } catch (error) {
    console.warn("Could not save video", url, error);
    return null;
  }
}

/**
 * The tweet object from the fxtwitter API (media.all lists every photo and
 * video in order, quote holds the quoted tweet), or null on any failure.
 */
async function lookupTweet(tweetId) {
  if (!tweetId) return null;
  try {
    const res = await fetch(`https://api.fxtwitter.com/status/${tweetId}`, {
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    return (await res.json()).tweet || null;
  } catch (error) {
    console.warn("Could not look up tweet", tweetId, error);
    return null;
  }
}

/**
 * Every image of a post in display order: photos and video/GIF thumbnails
 * from fxtwitter media.all, then any DOM-only image the API did not list.
 * URLs use the same "<base>?format=jpg&name=large" form as content.js.
 */
function mergeImages(domImages, media) {
  const dom = domImages || [];
  const fromApi = (media?.all || [])
    .map((m) => (m.type === "photo" ? m.url : m.thumbnail_url))
    .filter((u) => u && u.startsWith("https://pbs.twimg.com/"))
    .map((u) => `${imageBase(u)}?format=jpg&name=large`);
  return mergeImageUrls(fromApi, dom);
}

/** Concatenate image URL lists, dropping repeats of the same image */
function mergeImageUrls(...lists) {
  const out = [];
  const seen = new Set();
  for (const url of lists.flat()) {
    const key = imageBase(url);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(url);
  }
  return out;
}

/**
 * Save the videos of an fxtwitter tweet object (and its quoted tweet's) into
 * the vault. Returns the vault paths that were saved.
 * Never throws: on any failure the note just keeps the link to X.
 */
async function saveVideosToVault(settings, tweet) {
  const result = { videos: [], quotedVideos: [] };
  if (!tweet) return result;
  const save = async (videos) => {
    const paths = [];
    for (const video of videos || []) {
      const url = pickVideoVariant(video);
      const path = url && (await saveVideoToVault(settings, url));
      if (path && !paths.includes(path)) paths.push(path);
    }
    return paths;
  };
  result.videos = await save(tweet?.media?.videos);
  result.quotedVideos = await save(tweet?.quote?.media?.videos);
  return result;
}

/** Frontmatter list of saved videos as "[[assets/twitter/<id>.mp4]]" */
function videoListFrontmatter(key, paths) {
  if (!paths || paths.length === 0) return "";
  return `${key}:\n` + paths.map((p) => `  - "[[${p}]]"\n`).join("");
}

/**
 * Build the /vault/ URL for a vault-relative path.
 *
 * The path separators must stay real slashes - the REST API routes on them to
 * reach nested folders. Encoding the whole path with encodeURIComponent turns
 * "Clippings/twitter/foo.md" into a single "Clippings%2Ftwitter%2Ffoo.md"
 * segment, which the API answers with 404 (errorCode 40400). So encode each
 * segment on its own and rejoin with "/".
 */
function buildVaultUrl(settings, filepath) {
  const encodedPath = filepath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `${settings.endpoint}/vault/${encodedPath}`;
}

/**
 * Check if file exists in Obsidian vault
 */
async function checkFileExists(settings, filepath) {
  try {
    const response = await fetch(buildVaultUrl(settings, filepath), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${settings.apiKey}`,
      },
    });
    return response.ok;
  } catch (error) {
    return false;
  }
}

/**
 * Generate markdown content with frontmatter
 */
function generateMarkdown(tweetData) {
  const { username, sourceUrl, images, date, tweetId, hasVideo, quoted, article, card } =
    tweetData;
  // An article's title stands in for the post text (which is only a link)
  const text = article ? article.title || tweetData.text : tweetData.text;
  const localImages = tweetData.localImages || new Map();
  const localVideos = tweetData.localVideos || [];
  const localQuotedVideos = tweetData.localQuotedVideos || [];

  let frontmatter = "---\n";
  frontmatter += `source: ${sourceUrl}\n`;
  frontmatter += `author: ${username}\n`;
  frontmatter += `text: ${escapeFrontmatterString(text)}\n`;
  if (article) {
    frontmatter += "article: true\n";
  }
  frontmatter += `date: ${date}\n`;
  // One-line note from Cmd+O → 3. JSON strings are valid YAML double-quoted
  // scalars, so any character the user types stays intact.
  const intent = (tweetData.intent || "").trim();
  if (intent) {
    frontmatter += `intent: ${JSON.stringify(intent)}\n`;
  }
  if (card) {
    frontmatter += `link: ${JSON.stringify(card.url)}\n`;
  }

  if (images && images.length > 0) {
    frontmatter += imageListFrontmatter("images", "image_urls", images, localImages);
  }
  frontmatter += videoListFrontmatter("videos", localVideos);

  // Add quoted tweet info to frontmatter (one level deep)
  if (quoted) {
    if (quoted.username) {
      frontmatter += `quoted_author: ${quoted.username}\n`;
    }
    if (quoted.text) {
      frontmatter += `quoted_text: ${escapeFrontmatterString(quoted.text)}\n`;
    }
    if (quoted.sourceUrl) {
      frontmatter += `quoted_source: ${quoted.sourceUrl}\n`;
    }
    if (quoted.images && quoted.images.length > 0) {
      frontmatter += imageListFrontmatter(
        "quoted_images",
        "quoted_image_urls",
        quoted.images,
        localImages
      );
    }
    frontmatter += videoListFrontmatter("quoted_videos", localQuotedVideos);
  }

  frontmatter += "---\n\n";

  // Add tweet text as body
  let body = text;

  if (article) {
    // The article itself: cover, title and every body block
    const { markdown, embedded } = articleMarkdown(article, localImages, sourceUrl);
    body = markdown;
    // Images the article did not place (rare: only on the rendered card)
    const rest = (images || []).filter((img) => !embedded.has(imageBase(img)));
    if (rest.length > 0) {
      body += "\n\n";
      rest.forEach((img, index) => {
        body += imageEmbed(
          `${username} - Tweet ${tweetId} - Photo ${index + 1}`,
          img,
          localImages
        );
      });
    }
  } else if (hasVideo) {
    // Add video link and embed if video exists
    body += "\n\n";
    body += `🎥 [Watch Video on X](${sourceUrl})\n\n`;
    if (localVideos.length > 0) {
      // The vault copy plays in Obsidian even after the post is gone
      localVideos.forEach((p) => {
        body += `![[${p}]]\n`;
      });
    } else {
      body += `<iframe src="${sourceUrl}" width="550" height="700" frameborder="0" allowfullscreen></iframe>\n`;
    }
    // Photos posted alongside the video (the thumbnails are not repeated)
    (images || []).filter((img) => !isVideoThumb(img)).forEach((img, index) => {
      body += imageEmbed(
        `${username} - Tweet ${tweetId} - Photo ${index + 1}`,
        img,
        localImages
      );
    });
  } else if (images && images.length > 0) {
    // Add images in markdown format only if no video
    body += "\n\n";
    images.forEach((img, index) => {
      body += imageEmbed(
        `${username} - Tweet ${tweetId} - Photo ${index + 1}`,
        img,
        localImages
      );
    });
  }

  if (card) {
    body = body.replace(/\n+$/, "") + "\n\n" + linkCardSection(card, localImages);
  }

  // Append quoted tweet as a blockquote (one level deep)
  if (quoted) {
    body += generateQuotedSection(quoted, localImages, localQuotedVideos);
  }

  return frontmatter + body;
}

/* ------------------------------------------------------------------------
 * X Articles (fxtwitter tweet.article)
 *
 * content is Draft.js raw state: blocks (type, text, inlineStyleRanges,
 * entityRanges) and entityMap (MEDIA, LINK, TWEET, DIVIDER, MARKDOWN...).
 * --------------------------------------------------------------------- */

/** pbs.twimg.com URL of an article media entity (images only), or null */
function articleMediaUrl(entity) {
  const info = entity?.media_info || {};
  const url = info.original_img_url || info.preview_image?.original_img_url;
  return url && url.startsWith("https://pbs.twimg.com/")
    ? `${imageBase(url)}?format=jpg&name=large`
    : null;
}

/**
 * Cover and body images of an article in reading order, in the
 * "<base>?format=jpg&name=large" form. Media the body never places come last.
 */
function articleImages(article) {
  const entities = articleEntities(article.content?.entityMap);
  const mediaById = new Map(
    (article.media_entities || []).map((m) => [String(m.media_id), m])
  );
  const placed = [];
  for (const block of article.content?.blocks || []) {
    if (block.type !== "atomic") continue;
    for (const r of block.entityRanges || []) {
      const entity = entities.get(String(r.key));
      if (String(entity?.type).toUpperCase() !== "MEDIA") continue;
      for (const item of entity.data?.mediaItems || []) {
        placed.push(mediaById.get(String(item.mediaId)));
      }
    }
  }
  return mergeImageUrls(
    [article.cover_media, ...placed, ...(article.media_entities || [])]
      .map(articleMediaUrl)
      .filter(Boolean)
  );
}

/** entityMap as a key -> entity lookup (fxtwitter sends [{key, value}]) */
function articleEntities(entityMap) {
  const map = new Map();
  if (Array.isArray(entityMap)) {
    entityMap.forEach((e) => map.set(String(e.key), e.value));
  } else if (entityMap) {
    Object.entries(entityMap).forEach(([k, v]) => map.set(String(k), v));
  }
  return map;
}

const ARTICLE_STYLE_MARKS = {
  BOLD: "**",
  ITALIC: "*",
  STRIKETHROUGH: "~~",
  CODE: "`",
};

/**
 * Inline Markdown of one block: bold/italic/strikethrough/code styles and
 * LINK entities. Whitespace is kept outside the markers so "** a **" never
 * appears (Markdown would not read it as bold).
 */
function articleInline(block, entities) {
  const chars = Array.from(block.text || "");
  // Offsets are UTF-16 code units (Draft.js); map them onto code points.
  const unitToIndex = [];
  chars.forEach((c, i) => {
    for (let u = 0; u < c.length; u++) unitToIndex.push(i);
  });
  unitToIndex.push(chars.length);
  const range = (r) => [
    unitToIndex[Math.min(r.offset, unitToIndex.length - 1)],
    unitToIndex[Math.min(r.offset + r.length, unitToIndex.length - 1)],
  ];

  const styles = chars.map(() => new Set());
  for (const r of block.inlineStyleRanges || []) {
    const mark = ARTICLE_STYLE_MARKS[String(r.style).toUpperCase()];
    if (!mark) continue;
    const [from, to] = range(r);
    for (let i = from; i < to; i++) styles[i].add(mark);
  }
  const links = chars.map(() => null);
  for (const r of block.entityRanges || []) {
    const entity = entities.get(String(r.key));
    if (entity?.type !== "LINK" || !entity.data?.url) continue;
    const [from, to] = range(r);
    for (let i = from; i < to; i++) links[i] = entity.data.url;
  }

  // Runs of characters sharing the same styles and link
  const runs = [];
  chars.forEach((c, i) => {
    const key = [...styles[i]].sort().join("") + "|" + (links[i] || "");
    const last = runs[runs.length - 1];
    if (last && last.key === key) last.text += c;
    else runs.push({ key, text: c, marks: [...styles[i]].sort(), link: links[i] });
  });

  // Group consecutive runs with the same link into one [text](url)
  let out = "";
  for (let i = 0; i < runs.length; ) {
    const link = runs[i].link;
    let inner = "";
    for (; i < runs.length && runs[i].link === link; i++) {
      inner += styleRun(runs[i].text, runs[i].marks);
    }
    out += link ? `[${inner}](${link})` : inner;
  }
  return out;
}

function styleRun(text, marks) {
  if (marks.length === 0 || !text.trim()) return text;
  const m = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
  const open = marks.join("");
  const close = [...marks].reverse().join("");
  return `${m[1]}${open}${m[2]}${close}${m[3]}`;
}

/** Keep a paragraph from turning into a heading/list/quote by its first character */
function escapeLineStart(text) {
  return text
    .replace(/^(\s*)([#>+\-])(?=\s|$)/gm, "$1\\$2")
    .replace(/^(\s*\d+)([.)])(?=\s|$)/gm, "$1\\$2");
}

/**
 * Markdown of an atomic block (images, embedded posts, dividers, code).
 * Returns null when there is nothing to show.
 */
function articleAtomic(block, entities, mediaById, localImages, sourceUrl, embedded) {
  const parts = [];
  for (const r of block.entityRanges || []) {
    const entity = entities.get(String(r.key));
    if (!entity) continue;
    const type = String(entity.type || "").toUpperCase();
    const data = entity.data || {};
    if (type === "MEDIA") {
      for (const item of data.mediaItems || []) {
        const url = articleMediaUrl(mediaById.get(String(item.mediaId)));
        if (url) {
          embedded.add(imageBase(url));
          parts.push(imageEmbed("Article image", url, localImages).trimEnd());
        } else {
          // Videos and GIFs are not saved; point at the post instead
          parts.push(`🎥 [Watch Video on X](${sourceUrl})`);
        }
      }
    } else if (type === "TWEET" && data.tweetId) {
      parts.push(`https://x.com/i/status/${data.tweetId}`);
    } else if (type === "DIVIDER") {
      parts.push("---");
    } else if (type === "MARKDOWN" && data.markdown) {
      parts.push(String(data.markdown).trim());
    } else if (type === "LATEX" && data.markdown) {
      parts.push(`$$\n${data.markdown}\n$$`);
    }
  }
  return parts.length > 0 ? parts.join("\n\n") : null;
}

/**
 * Body Markdown of an article: cover image, "# title", then every block.
 * embedded holds the image bases placed in the body.
 */
function articleMarkdown(article, localImages = new Map(), sourceUrl = "") {
  const entities = articleEntities(article.content?.entityMap);
  const mediaById = new Map(
    (article.media_entities || []).map((m) => [String(m.media_id), m])
  );
  const embedded = new Set();
  const chunks = []; // { text, list } - list items join with a single newline

  const cover = articleMediaUrl(article.cover_media);
  if (cover) {
    embedded.add(imageBase(cover));
    chunks.push({ text: imageEmbed("Article cover", cover, localImages).trimEnd() });
  }
  if (article.title) chunks.push({ text: `# ${article.title}` });

  const blocks = article.content?.blocks || [];
  let ordered = 0;
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    const type = block.type || "unstyled";
    if (type !== "ordered-list-item") ordered = 0;

    if (type === "atomic") {
      const md = articleAtomic(block, entities, mediaById, localImages, sourceUrl, embedded);
      if (md) chunks.push({ text: md });
      continue;
    }
    if (type === "code-block") {
      const lines = [block.text || ""];
      while (blocks[i + 1]?.type === "code-block") lines.push(blocks[++i].text || "");
      chunks.push({ text: "```\n" + lines.join("\n") + "\n```" });
      continue;
    }

    const inline = articleInline(block, entities);
    if (!inline.trim()) continue; // empty paragraphs are only spacing
    const indent = "  ".repeat(block.depth || 0);
    switch (type) {
      case "header-one":
        chunks.push({ text: `## ${inline}` });
        break;
      case "header-two":
        chunks.push({ text: `### ${inline}` });
        break;
      case "header-three":
      case "header-four":
      case "header-five":
      case "header-six":
        chunks.push({ text: `#### ${inline}` });
        break;
      case "unordered-list-item":
        chunks.push({ text: `${indent}- ${inline}`, list: true });
        break;
      case "ordered-list-item":
        ordered += 1;
        chunks.push({ text: `${indent}${ordered}. ${inline}`, list: true });
        break;
      case "blockquote":
        chunks.push({ text: inline.split("\n").map((l) => `> ${l}`).join("\n") });
        break;
      default:
        chunks.push({ text: escapeLineStart(inline) });
    }
  }

  let markdown = "";
  chunks.forEach((c, i) => {
    if (i > 0) markdown += c.list && chunks[i - 1].list ? "\n" : "\n\n";
    markdown += c.text;
  });
  return { markdown, embedded };
}

/**
 * Frontmatter list for images. Saved images become "[[assets/twitter/...]]"
 * links and their original URLs go under urlKey (same shape as
 * scripts/localize-images.mjs writes).
 */
function imageListFrontmatter(key, urlKey, images, localImages) {
  let out = `${key}:\n`;
  images.forEach((img) => {
    const local = localImages.get(img);
    out += local ? `  - "[[${local}]]"\n` : `  - ${img}\n`;
  });
  const moved = images.filter((img) => localImages.has(img));
  if (moved.length > 0) {
    out += `${urlKey}:\n`;
    moved.forEach((img) => {
      out += `  - ${img}\n`;
    });
  }
  return out;
}

/** Video/GIF poster (ext_tw_video_thumb, amplify_video_thumb, tweet_video_thumb) */
function isVideoThumb(url) {
  return /_video_thumb\//.test(url);
}

/** Embed an image: the vault copy if saved, otherwise the remote URL */
function imageEmbed(alt, img, localImages) {
  const local = localImages.get(img);
  return local ? `![[${local}]]\n` : `![${alt}](${img})\n`;
}

/**
 * Render a quoted tweet as a markdown blockquote section
 */
function generateQuotedSection(quoted, localImages = new Map(), localVideos = []) {
  const author = quoted.handle
    ? `${quoted.username} (${quoted.handle})`
    : quoted.username;

  let section = "\n\n---\n\n";
  section += "引用元:";
  if (author) {
    section += ` ${author}`;
  }
  if (quoted.sourceUrl) {
    section += ` - [${quoted.sourceUrl}](${quoted.sourceUrl})`;
  }
  section += "\n\n";

  // Quoted text as blockquote
  if (quoted.text) {
    const quotedLines = quoted.text
      .split("\n")
      .map((line) => `> ${line}`)
      .join("\n");
    section += quotedLines + "\n";
  }

  // Quoted video link / images
  if (quoted.hasVideo && quoted.sourceUrl) {
    section += `\n🎥 [Watch Video on X](${quoted.sourceUrl})\n`;
    localVideos.forEach((p) => {
      section += `![[${p}]]\n`;
    });
    (quoted.images || []).filter((img) => !isVideoThumb(img)).forEach((img, index) => {
      section += imageEmbed(
        `${quoted.username} - Quoted Photo ${index + 1}`,
        img,
        localImages
      );
    });
  } else if (quoted.images && quoted.images.length > 0) {
    section += "\n";
    quoted.images.forEach((img, index) => {
      section += imageEmbed(
        `${quoted.username} - Quoted Photo ${index + 1}`,
        img,
        localImages
      );
    });
  }

  return section;
}

/**
 * Escape special characters in frontmatter strings
 */
function escapeFrontmatterString(str) {
  if (!str) return "";
  // If contains special characters, wrap in quotes and escape quotes
  if (str.includes(":") || str.includes("\n") || str.includes('"')) {
    return '"' + str.replace(/"/g, '\\"').replace(/\n/g, " ") + '"';
  }
  return str;
}

/**
 * Show notification to user
 */
function showNotification(title, message, type = "success") {
  const settings = getSettings();

  // Only show if notifications are enabled
  settings.then((s) => {
    if (s.showNotifications) {
      browser.notifications.create({
        type: "basic",
        iconUrl: "icons/icon-96.png",
        title: title,
        message: message,
      });
    }
  });
}

/**
 * Get extension settings from storage
 */
async function getSettings() {
  const defaultSettings = {
    endpoint: "http://127.0.0.1:27123",
    apiKey: "",
    folderPath: "Clippings/twitter",
    folderPath2: "Clippings/tech",
    folderPath3: "Clippings/try",
    showNotifications: true,
  };

  const stored = await browser.storage.sync.get(defaultSettings);
  stored.apiKey = normalizeApiKey(stored.apiKey);
  stored.endpoint = normalizeEndpoint(stored.endpoint);
  stored.folderPath = normalizeFolderPath(stored.folderPath);
  stored.folderPath2 = normalizeFolderPath(stored.folderPath2);
  stored.folderPath3 = normalizeFolderPath(stored.folderPath3);
  return stored;
}

/**
 * Strip trailing slashes so `${endpoint}/vault/...` never becomes `//vault/...`,
 * which the Local REST API answers with a redirect/404 instead of the file.
 */
function normalizeEndpoint(endpoint) {
  return (endpoint || "").trim().replace(/\/+$/, "");
}

/**
 * Strip surrounding slashes so the vault path has exactly one separator.
 */
function normalizeFolderPath(folderPath) {
  return (folderPath || "").trim().replace(/^\/+/, "").replace(/\/+$/, "");
}

/**
 * Strip a leading "Bearer " prefix so the API key can be pasted as-is,
 * whether or not the REST API plugin includes it.
 */
function normalizeApiKey(apiKey) {
  // Remove any "Bearer" tokens and all whitespace so the key can be pasted
  // as-is (the REST API plugin shows it as "Bearer <key>"). A lowercase hex
  // key never contains the substring "Bearer", so global removal is safe.
  return (apiKey || "").replace(/Bearer/gi, "").replace(/\s+/g, "");
}

/**
 * runtime.onMessage that answers with the handler's return value.
 * Chrome ignores a Promise returned from the listener, so reply through
 * sendResponse (Firefox supports this form too).
 */
function addMessageHandler(handler) {
  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    const result = handler(message, sender);
    if (!result || typeof result.then !== "function") return false;
    result.then(sendResponse, (error) =>
      sendResponse({ success: false, error: error?.message || String(error) })
    );
    return true;
  });
}
