# Privacy Policy

English | [日本語](#プライバシーポリシー)

Twitter to Obsidian (Unofficial) has no server of its own. The developer does not receive, collect or store any of your data.

## What is sent, and where

| Destination | When | What is sent |
| --- | --- | --- |
| fxtwitter API (`api.fxtwitter.com`) | Only when you save a post | The ID of the post being saved |
| X's media servers (`pbs.twimg.com`, `video.twimg.com`) | Only when you save a post | Requests for the images and videos of that post |
| Obsidian Local REST API on your own machine (`127.0.0.1` / `localhost`) | When you save a post, test the connection, or a post is shown on X (to check whether it is already saved) | The note, images and videos to write, the file paths to check, and your API key |

- The fxtwitter API is a third-party service operated by the FxEmbed project. Its own privacy policy applies to the requests it receives: <https://github.com/FxEmbed/FxEmbed>
- Nothing is sent while you just browse X, except the "already saved" check, which only talks to the Local REST API on your own machine.
- No analytics, tracking or advertising.

## What is stored

The extension stores only its settings (endpoint, API key, folder paths, notification setting) in the browser's sync storage (`storage.sync`). If you use Firefox Sync or Chrome sync, your browser syncs these settings between your devices; the developer cannot read them. Saved notes, images and videos go only to your Obsidian vault.

## Contact

Open an issue at <https://github.com/nasubi-dev/twitter2obsidian/issues>.

---

# プライバシーポリシー

Twitter to Obsidian (Unofficial) は自前のサーバーを持ちません。開発者があなたのデータを受け取ったり、集めたり、保存したりすることはありません。

## 送る先と中身

| 送る先 | いつ | 送る中身 |
| --- | --- | --- |
| fxtwitter の API（`api.fxtwitter.com`） | ポストを保存するときだけ | 保存するポストの ID |
| X のメディアサーバー（`pbs.twimg.com`・`video.twimg.com`） | ポストを保存するときだけ | そのポストの画像・動画の取得 |
| 自分の PC の Obsidian Local REST API（`127.0.0.1`・`localhost`） | 保存するとき、接続テストのとき、X でポストが表示されたとき（保存済みかの確認） | 書き込むノート・画像・動画、確認するファイルのパス、API キー |

- fxtwitter の API は FxEmbed プロジェクトが運営する第三者のサービスで、受け取ったリクエストにはそちらのポリシーが適用されます: <https://github.com/FxEmbed/FxEmbed>
- X を見ているだけのときは、保存済みの確認（自分の PC の Local REST API とのやりとり）のほかは何も送りません
- 解析・トラッキング・広告はありません

## 保存するもの

拡張が保存するのは設定（エンドポイント、API キー、フォルダ、通知の設定）だけで、ブラウザの同期ストレージ（`storage.sync`）に置きます。Firefox Sync や Chrome の同期を使っていれば、ブラウザがこの設定を端末の間で同期します（開発者は読めません）。保存したノート・画像・動画は、あなたの Obsidian の vault にだけ書き込まれます。

## 連絡先

<https://github.com/nasubi-dev/twitter2obsidian/issues> に Issue を立ててください。
