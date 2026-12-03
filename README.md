# Twitter to Obsidian (Unofficial)

English | [日本語](README.ja.md)

A Firefox and Chrome extension that saves X (Twitter) posts to your Obsidian vault, together with their images, videos, articles and link cards.

> **Unofficial**: This is a personal project. It is not affiliated with, endorsed by, or sponsored by X Corp. or Obsidian (Dynalist Inc.). "X", "Twitter" and "Obsidian" are trademarks of their respective owners.

## How it differs from Obsidian Web Clipper

- Three destination folders, picked with one key (`Cmd+O` then `1`, `2` or `3`)
- Images and videos are saved as files in your vault, so they survive even if the post is deleted
- X Articles (title, body and images) and link cards (OGP) are saved too
- Posts already in your vault get a small mark on the timeline

## Features

- 🌐 The UI (toasts, options page, notifications) follows the browser language: English or Japanese
- ⌨️ Keyboard shortcut: `O` (or `Alt+O`). On timelines it saves the post selected with X's `J`/`K`
- 📂 `Cmd+O` then `1`, `2` or `3` saves to one of three folders (set in the options)
- ✍️ `Cmd+O` → `3` (the "try later" folder, `Clippings/try` by default) asks for a one-line note first and writes it to `intent:` in the frontmatter
- 🔗 `C` copies the link of the selected post (`https://x.com/<user>/status/<id>`)
- 🟣 Posts already saved get a small purple dot (left of the bookmark button on timelines, at the end of the timestamp row on a post page)
- 📝 Saved as Markdown with frontmatter
- 🖼️ Images are saved into the vault (all of them, up to 20 per post; ones not shown on screen are fetched via the fxtwitter API)
- 🎥 Videos are saved into the vault (mp4 up to 720p and 30 MB; otherwise a link and an iframe embed)
- 📰 X Articles are saved with title, body, cover and inline images (via the fxtwitter API)
- 🔗 External links are kept as expanded URLs (not `t.co`), and the link card (title, domain, description, image) is saved
- 🔒 Writes only through the Obsidian Local REST API running on your own machine
- 🔔 In-page toasts and system notifications

## Requirements

1. **Obsidian**
2. The **Local REST API** community plugin for Obsidian
   - Obsidian Settings → Community plugins → Browse
   - Search for "Local REST API", install and enable it
   - Copy the API key shown in the plugin settings

## Installation

### From Firefox Add-ons

Search for "Twitter to Obsidian (Unofficial)" on [addons.mozilla.org](https://addons.mozilla.org/) and add it to Firefox.

### Load the development version

1. Clone or download this repository
2. Open `about:debugging` in Firefox
3. Click "This Firefox"
4. Click "Load Temporary Add-on…"
5. Select `manifest.json` in this folder

### Chrome

The Chrome version is built from the same sources (Manifest V3, converted at build time).

1. Run `node scripts/build-chrome.mjs` in this folder (Node.js 18+). It writes `build/chrome/` and `web-ext-artifacts/chrome/twitter2obsidian-<version>.zip`
2. Open `chrome://extensions` and turn on "Developer mode"
3. Click "Load unpacked" and select the `build/chrome` folder

The zip is what gets uploaded to the Chrome Web Store.

## Usage

### Setup

1. Open `about:addons` in Firefox
2. Open the "Options" tab of "Twitter to Obsidian (Unofficial)"
3. Fill in:
   - **API Endpoint**: URL of the Local REST API (default: `http://127.0.0.1:27123`)
   - **API Key**: the key from the Local REST API plugin
   - **Folder Path (1)**: destination folder (default: `Clippings/twitter`), used by `O`, `Alt+O` and `Cmd+O → 1`
   - **Folder Path (2), (3)**: destinations for `Cmd+O → 2` and `Cmd+O → 3` (defaults: `Clippings/tech`, `Clippings/try`). Leave one empty to disable that number. (3) asks for a one-line note before saving
   - **Show Notifications**: system notifications on/off
4. Click "Test Connection"
5. Click "Save Settings"

### Saving a post

#### 1. Keyboard shortcut

1. On a timeline, search results, bookmarks and so on, select the post with X's `J`/`K`
   (on a post page, the post itself is used without selecting)
2. Press `O` (or `Alt+O`. `O` does nothing while a text field has focus)
3. A toast appears on the page when it is saved

You can change the keys in `about:addons` → gear menu → "Manage Extension Shortcuts" (Chrome: `chrome://extensions/shortcuts`).

#### 2. Pick a folder (Cmd+O → 1, 2, 3)

1. Select the post as in method 1
2. Press `Cmd+O`. A toast shows "1: Clippings/twitter / 2: … / 3: …"
3. Release `Cmd`, then press `1`, `2` or `3` to save to that folder (holding `Cmd` switches browser tabs instead)
4. Press `Esc` to cancel. It also cancels after 4 seconds

Only `3` opens a one-line input at the top right ("What do you want to try?").

- Type something and press `Enter` to save with `intent: "…"` in the frontmatter
- Press `Enter` on an empty input to save without `intent:`
- Press `Esc` (or click outside) to cancel

On X pages the extension takes over `Cmd+O` (the browser's "Open File"). It does nothing while a text field has focus. The purple dot appears if the post is in any of the three folders.

#### Copy link (C)

Press `C` on a selected post to copy its link (`https://x.com/<user>/status/<id>`) and get a toast.
For a quote post, the outer post's link is copied. On a post page with nothing selected, the page's post is used. It does nothing while a text field has focus.

#### Saved mark

Posts already in your vault get a small purple dot (display only, not clickable).
On timelines it sits left of the bookmark button; on a post page it is added at the end of the timestamp row (`· ● Saved`).
It does not take up layout space, so nothing around it moves.

### Saved files

File name: `{display name}-{post ID}.md`

Example: `Elon Musk-1234567890.md`

#### Text and image posts

```markdown
---
source: https://x.com/elonmusk/status/1234567890
author: Elon Musk
text: The text of the post
date: 2025-01-15
images:
  - "[[assets/twitter/xxxxx.webp]]"
  - "[[assets/twitter/yyyyy.webp]]"
image_urls:
  - https://pbs.twimg.com/media/xxxxx?format=jpg&name=large
  - https://pbs.twimg.com/media/yyyyy?format=jpg&name=large
---

The text of the post

![[assets/twitter/xxxxx.webp]]
![[assets/twitter/yyyyy.webp]]
```

Images are downloaded from `pbs.twimg.com` as webp (large) and written to `assets/twitter/<media ID>.webp` in your vault, so they stay even if the post is deleted. The original URLs are kept in `image_urls` (`quoted_image_urls` for a quoted post). If an image cannot be downloaded, only that image is kept as a URL and the note is still saved.

#### Video posts

Videos are saved to `assets/twitter/` as mp4 (up to 720p and 30 MB) and embedded in the note. When a video cannot be saved, the note gets a link and an iframe embed instead:

```markdown
🎥 [Watch Video on X](https://x.com/username/status/1234567890)

<iframe src="https://x.com/username/status/1234567890" width="550" height="700" frameborder="0" allowfullscreen></iframe>
```

#### Posts with external links

`t.co` links in the text are replaced with the expanded URLs from the fxtwitter API (`tweet.raw_text.facets`). X hides the last URL from the text when it shows a link card; the note puts it back on the last line. If the post has a link card (`tweet.card`), it is added below the text, its image is saved to `assets/twitter/card_img-<id>.webp`, and `link:` (the card's URL) is added to the frontmatter.

```markdown
---
source: https://x.com/username/status/1234567890
author: username
text: "Worth reading https://example.com/..."
date: 2026-12-01
link: "https://example.com/..."
---

Worth reading
https://example.com/...

> [Article title](https://example.com/...)
> example.com
>
> Description
>
> ![[assets/twitter/card_img-1234567890.webp]]
```

If the API is unavailable, the `t.co` URL is kept and no card is added.

#### X Articles

A post whose text is only a `https://x.com/i/article/<id>` link is saved as the article itself, taken from the fxtwitter API (`tweet.article`). `text` holds the article title and `article: true` is added.

The cover and inline images are saved to `assets/twitter/` as webp, like post images, and embedded where they appear. Headings become `##`/`###`, separators `---`, embedded posts their links, and code blocks fenced blocks. Videos inside articles are not saved; a link to the post is written instead.

## Troubleshooting

### "Please configure API settings first"

- Check the API Endpoint and API Key in the options
- Use Test Connection

### "Connection failed"

- Make sure Obsidian is running
- Make sure the Local REST API plugin is enabled
- Check the API key

**"Cannot reach ..." (self-signed certificate)**

The HTTPS port of the Local REST API (27124) uses a self-signed certificate, which Firefox rejects. The extension's background page cannot accept the certificate warning, so reloading the extension does not help. Either:

- **Use the HTTP port (easy)**: set the endpoint to `http://127.0.0.1:27123`. It only listens on loopback, so it is not exposed to the network
- **Accept the certificate**: open `https://127.0.0.1:27124/` in a normal tab, accept the warning, and try again

### "Failed to save: 404"

Make sure the destination folder exists in your vault. Folder paths are relative to the vault root (e.g. `Clippings/twitter`), without leading or trailing slashes.

## Technical details

- **Browser**: Firefox 142+, Chrome (Manifest V3 build)
- **Manifest version**: 2 (Firefox, `manifest.json`), 3 (Chrome, generated by `scripts/build-chrome.mjs`)
- **API**: Obsidian Local REST API, fxtwitter API
- **Language**: JavaScript (vanilla)

## Development

### Debugging

1. `about:debugging` → "This Firefox" → "Inspect" on the extension
2. Check the console logs

### Packaging

```bash
npm install -g web-ext
web-ext lint
web-ext build

# Chrome (zip for the Chrome Web Store)
node scripts/build-chrome.mjs
```

### Maintenance scripts

`scripts/` contains Node.js (18+) scripts for notes saved by older versions: adding quoted posts (`patch-quotes.mjs`), and downloading images (`localize-images.mjs`) and videos (`localize-videos.mjs`) into the vault. Each runs as a dry run unless `--apply` is given. See [README.ja.md](README.ja.md) for the options (Japanese).

## Privacy

Only when you save a post, its ID is sent to the fxtwitter API (`api.fxtwitter.com`) to get the full media list, article body and link card. Notes are written only to the Local REST API on your own machine (`127.0.0.1`). See [PRIVACY.md](PRIVACY.md).

## License

[MIT License](LICENSE)

## Links

- [Obsidian Local REST API](https://github.com/coddingtonbear/obsidian-local-rest-api)
- [FxTwitter](https://github.com/FxEmbed/FxEmbed)
