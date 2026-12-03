# Chrome Web Store 掲載文の下書き

Chrome Web Store の開発者ダッシュボードで入れる内容。アップロードするのは `node scripts/build-chrome.mjs` で作る `web-ext-artifacts/chrome/twitter2obsidian-<version>.zip`。

## ストアの掲載情報（Store listing）

| 項目 | 値 |
| --- | --- |
| 名前・概要 | zip の manifest（`_locales` の `extName`・`extDescription`）から入る。英語の概要は Chrome の 132 文字の上限に合わせて、ビルドで短い文に差し替えている |
| カテゴリ | Productivity › Tools（候補: Social & Communication） |
| 言語 | English（既定）、日本語 |
| ホームページ | https://github.com/nasubi-dev/twitter2obsidian |
| サポート | https://github.com/nasubi-dev/twitter2obsidian/issues |
| アイコン | `icons/icon-128.png` |
| スクリーンショット | 1280×800 か 640×400 を 1 枚以上（保存のトースト、Cmd+O の選択、Obsidian に保存されたノート） |

説明（Description）は AMO と同じ文面を使う。[amo-listing.md](amo-listing.md) の「Description」（英語）と「説明」（日本語）を貼る。CWS は HTML を解釈しないので、`<b>`・`<ul>`・`<li>`・`<code>` を外し、項目は「- 」の行にする。

## プライバシーへの取り組み（Privacy practices）

### 単一用途（Single purpose）

Save X (Twitter) posts, with their images, videos, articles and link cards, as Markdown notes in the user's Obsidian vault through the Obsidian Local REST API plugin.

### 権限ごとの理由（Permission justification）

| 権限 | 理由 |
| --- | --- |
| `storage` | Stores the extension's settings (Local REST API endpoint, API key, three folder paths, notification setting). |
| `notifications` | Shows a desktop notification when a post is saved, already saved, or fails to save. Can be turned off in the options. |
| `clipboardWrite` | The `C` key copies the selected post's link to the clipboard. |
| `tabs` | The keyboard shortcut (`Alt+O`) reads the active tab's URL to act only on x.com / twitter.com pages and sends the save request to that tab. |
| ホスト権限 `x.com`・`twitter.com` | The content script reads the selected post from the page and handles the `O`, `Cmd+O` and `C` keys. |
| ホスト権限 `pbs.twimg.com`・`video.twimg.com` | Downloads the images and videos of the post being saved, to store them in the vault. |
| ホスト権限 `api.fxtwitter.com` | Gets the full media list, article body and link card of the post being saved (only its ID is sent). |
| ホスト権限 `127.0.0.1`・`localhost` | Writes notes and media to the Obsidian Local REST API running on the user's own machine, and checks whether a post is already saved. |

### リモートコード（Remote code）

「No, I am not using remote code」。読み込むスクリプトはすべて zip に入っている。

### データの使用（Data usage）

集めるデータの種類で当てはまるもの:

| 種類 | チェック | 中身 |
| --- | --- | --- |
| Website content | する | 保存するポストの本文・画像・動画を、ユーザー自身の PC の Obsidian に書き込む。保存するポストの ID を fxtwitter の API（api.fxtwitter.com、第三者のサービス）に送る |
| Authentication information | する | ユーザーが入れた Local REST API の API キーを設定に保存し、自分の PC の Local REST API にだけ送る |
| それ以外（個人を特定する情報、健康、金融、位置、閲覧履歴、操作の記録など） | しない | — |

3 つの宣誓にはすべてチェックする:

- I do not sell or transfer user data to third parties, outside of the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

fxtwitter に ID を送るのは、ユーザーが保存を選んだポストの画像・記事を取るためで、単一用途の範囲に入る。

### プライバシーポリシーの URL

https://github.com/nasubi-dev/twitter2obsidian/blob/main/PRIVACY.md

## 審査担当へのメモ（Test instructions）

To test saving, install Obsidian, enable the "Local REST API" community plugin, and enter its API key and `http://127.0.0.1:27123` in the extension options. Then open any post on x.com while logged in and press `O` (or `Cmd+O` then `1`). The only remote API used is api.fxtwitter.com (post ID only, on save).
