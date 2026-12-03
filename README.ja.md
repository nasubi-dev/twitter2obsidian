# Twitter to Obsidian (Unofficial)

[English](README.md) | 日本語

X（Twitter）のポストを、画像・動画・記事・リンクカードごと Obsidian の vault に保存する Firefox・Chrome 拡張機能です。

> **非公式**: この拡張は個人が作ったもので、X Corp. とも Obsidian（Dynalist Inc.）とも関係ありません。「X」「Twitter」「Obsidian」は各社の商標です。

## Obsidian Web Clipper との違い

- 保存先のフォルダを 3 つ設定し、キー 1 つで使い分けられる（`Cmd+O` → `1`・`2`・`3`）
- 画像・動画を vault にファイルとして保存し、元のポストが消えても残る
- X の記事（Articles）の本文とリンクカード（OGP）も取れる
- 保存済みのポストにタイムライン上で印が付く

## 機能

- 🌐 トースト・設定画面・システム通知の言葉はブラウザの言語に合わせる（英語・日本語）
- ⌨️ キーボードショートカット（`O`、または `Alt+O`）で素早く保存。タイムラインでは X の `J`/`K` で選んだツイートを保存
- 📂 `Cmd+O` のあと `1`・`2`・`3` で保存先のフォルダを選んで保存（フォルダは設定で 3 つまで）
- ✍️ `Cmd+O → 3`（試したいもの用の `Clippings/try`）では、保存の前に一行メモを聞いて frontmatter の `intent:` に書く
- 🔗 `C` で選んだツイートのリンク（`https://x.com/<user>/status/<id>`）をコピー
- 🟣 Vault に保存済みのツイートに小さな紫の丸を表示（タイムラインはブックマークの左、詳細ページは日時の行の末尾）
- 📝 Frontmatter 付き Markdown ファイルとして保存
- 🖼️ ツイート内の画像を vault に保存（1 ポスト 20 枚まで全部。画面に出ていない分は fxtwitter の API から取る）
- 🎥 動画ツイートの動画も vault に保存（720p 以下の mp4、30MB まで。保存できないときはリンクと iframe 埋め込み）
- 📰 X の記事（Articles）はタイトル・本文・カバーと本文中の画像をまとめて保存（fxtwitter の API から取る）
- 🔗 外部リンクは t.co を展開した URL で本文に残し、リンクカード（タイトル・ドメイン・説明・画像）も保存する
- 🔒 Obsidian Local REST API を使用した安全な保存
- 🔔 トースト通知とシステム通知で保存状態をお知らせ

## 前提条件

1. **Obsidian**がインストールされていること
2. **Obsidian Local REST API プラグイン**がインストールされていること
   - Obsidian Settings → Community Plugins → Browse
   - "Local REST API"を検索してインストール
   - プラグインを有効化して API キーを生成

## インストール方法

### Firefox Add-ons から入れる

[addons.mozilla.org](https://addons.mozilla.org/) で「Twitter to Obsidian (Unofficial)」を探して追加します。

### 開発版として読み込む

1. このリポジトリをクローンまたはダウンロード
2. Firefox を開いて`about:debugging`に移動
3. 「この Firefox」をクリック
4. 「一時的なアドオンを読み込む」をクリック
5. このフォルダの`manifest.json`を選択

### Chrome で使う

Chrome 版は同じソースから作ります（ビルド時に Manifest V3 に変換する）。

1. このフォルダで `node scripts/build-chrome.mjs` を実行する（Node.js 18 以上）。`build/chrome/` と `web-ext-artifacts/chrome/twitter2obsidian-<version>.zip` ができる
2. `chrome://extensions` を開き、右上の「デベロッパー モード」をオンにする
3. 「パッケージ化されていない拡張機能を読み込む」で `build/chrome` フォルダを選ぶ

Chrome Web Store に出すのは zip のほうです。

## 使い方

### 初期設定

1. Firefox で `about:addons` を開く
2. 「Twitter to Obsidian (Unofficial)」の「設定」タブをクリック
3. 以下を設定:
   - **API エンドポイント**: Obsidian Local REST API の URL (デフォルト: `http://127.0.0.1:27123`)
   - **API キー**: Obsidian で生成した API キー
   - **保存先フォルダ（1）**: 保存先フォルダ (デフォルト: `Clippings/twitter`)。`O`・`Alt+O`・`Cmd+O → 1` の保存先
   - **保存先フォルダ（2）・（3）**: `Cmd+O → 2`・`Cmd+O → 3` の保存先 (デフォルト: `Clippings/tech`・`Clippings/try`)。空にするとその番号は選べない。（3）は保存の前に一行メモを聞く
   - **保存したときにシステム通知を出す**: システム通知の ON/OFF
4. 「接続を試す」で接続確認
5. 「設定を保存」で設定を保存

### ツイートの保存

#### 方法 1: キーボードショートカット

1. タイムライン・検索・ブックマークなどで、X の `J`/`K` で保存したいツイートを選ぶ
   （ツイートの詳細ページなら選ばなくてもそのツイートが対象）
2. `O` キーを押す（`Alt+O` でも可。入力欄にカーソルがあるときは `O` は効かない）
3. 成功するとページ内にトースト通知が表示されます

キーは `about:addons` → 歯車メニュー →「拡張機能のショートカットキーを管理」で変えられます（Chrome は `chrome://extensions/shortcuts`）。

#### 方法 2: 保存先を選んで保存（Cmd+O → 1・2・3）

1. 方法 1 と同じように、保存したいツイートを選ぶ
2. `Cmd+O` を押す。トーストに「1: Clippings/twitter / 2: … / 3: …」と出る
3. `Cmd` を離してから `1`・`2`・`3` のどれかを押すと、そのフォルダに保存する（`Cmd` を押したままだとブラウザのタブ切り替えになる）
4. やめるときは `Esc`。4 秒たっても番号を押さなければやめる

`3` を押したときだけ、右上に一行メモの入力欄が出る（「何を試したい？」）。

- 言葉を入れて `Enter` で保存し、ノートの frontmatter に `intent: "…"` を書く
- 何も入れずに `Enter` なら、`intent:` なしで保存する
- `Esc`（または入力欄の外をクリック）で保存をやめる

X のページでは `Cmd+O`（ブラウザの「ファイルを開く」）を拡張が受け取る。入力欄にカーソルがあるときは何もしない。保存済みの紫の丸は、3 つのフォルダのどこかにあれば付く。

#### リンクをコピー（C）

方法 1 と同じように選んだツイートで `C` を押すと、そのツイートのリンク（`https://x.com/<user>/status/<id>`）をクリップボードに入れ、トーストで知らせる。
引用ツイートを含むポストでも、外側のポストのリンクになる。詳細ページで何も選んでいなければ、そのページのツイートのリンク。入力欄にカーソルがあるときは何もしない。

#### 保存済みの表示

Vault に保存済みのツイートには紫の小さな丸が付きます（表示だけで、クリックはできません）。
タイムラインではブックマークボタンの左、ツイートの詳細ページでは日時の行の末尾（`· ● 保存済み`）に出ます。
レイアウトを押し広げないので、表示されても周りのボタンは動きません。

### 保存されるファイル

ファイル名: `{投稿者の表示名}-{ツイートID}.md`

例: `Elon Musk-1234567890.md`

#### テキスト・画像ツイートの場合

```markdown
---
source: https://x.com/elonmusk/status/1234567890
author: Elon Musk
text: ツイートの本文がここに入ります
date: 2025-01-15
images:
  - "[[assets/twitter/xxxxx.webp]]"
  - "[[assets/twitter/yyyyy.webp]]"
image_urls:
  - https://pbs.twimg.com/media/xxxxx?format=jpg&name=large
  - https://pbs.twimg.com/media/yyyyy?format=jpg&name=large
---

ツイートの本文がここに入ります

![[assets/twitter/xxxxx.webp]]
![[assets/twitter/yyyyy.webp]]
```

画像は保存時に `pbs.twimg.com` から webp（large）で取得し、Vault の `assets/twitter/<メディアID>.webp` に書き込みます。元のポストが削除されても画像が残るようにするためです。元の URL は `image_urls`（引用元は `quoted_image_urls`）に残ります。画像の取得に失敗した場合は、その画像だけ従来どおり URL のまま保存し、ノートの保存は止めません。経緯は [docs/notes/画像のローカル保存.md](docs/notes/画像のローカル保存.md)。

#### 動画ツイートの場合

```markdown
---
source: https://x.com/username/status/1234567890
author: Username
text: 動画付きツイート
date: 2025-01-15
images:
  - https://pbs.twimg.com/media/xxxxx?format=jpg&name=large
---

動画付きツイート

🎥 [Watch Video on X](https://x.com/username/status/1234567890)

<iframe src="https://x.com/username/status/1234567890" width="550" height="700" frameborder="0" allowfullscreen></iframe>
```

> **Note**: 動画ツイートの場合、`images` には動画のサムネイル画像が含まれますが、本文には表示されません。代わりに動画リンクと iframe 埋め込みが表示されます。

#### 外部リンク付きのポストの場合

本文の `t.co` のリンクは、fxtwitter の API（`tweet.raw_text.facets`）で展開した URL にして残します。X はリンクカードを出すとき末尾の URL を本文から隠しますが、ノートでは本文の最後の行に戻します。リンクカード（`tweet.card`）があれば本文の下に入れ、カードの画像は `assets/twitter/card_img-<id>.webp` に保存し、frontmatter に `link:`（カードの URL）を足します。

```markdown
---
source: https://x.com/username/status/1234567890
author: username
text: "ためになった https://note.com/..."
date: 2026-12-01
link: "https://note.com/..."
---

ためになった
https://note.com/...

> [記事のタイトル](https://note.com/...)
> note.com
>
> 説明文
>
> ![[assets/twitter/card_img-1234567890.webp]]
```

API が取れなかったときは `t.co` の URL のまま残し、カードは入れません。

#### X の記事（Articles）の場合

本文が `https://x.com/i/article/<id>` のリンクだけのポストは、fxtwitter の API（`tweet.article`）から記事そのものを取って保存します。`text` には記事のタイトルが入り、`article: true` が付きます。

```markdown
---
source: https://x.com/username/status/1234567890
author: Username
text: 記事のタイトル
article: true
date: 2025-01-15
images:
  - "[[assets/twitter/<カバー>.webp]]"
  - "[[assets/twitter/<本文の画像>.webp]]"
image_urls:
  - …
---

![[assets/twitter/<カバー>.webp]]

# 記事のタイトル

## 見出し

本文の段落（**太字**・*斜体*・[リンク](https://example.com) はそのまま）

![[assets/twitter/<本文の画像>.webp]]

- 箇条書き
1. 番号付きリスト

> 引用
```

カバーと本文中の画像は、ふつうのポストの画像と同じく `assets/twitter/` に webp で保存し、本文の位置に埋め込みます。記事の見出しは `##`・`###`、区切り線は `---`、埋め込みポストはそのリンク、コードブロックはフェンスで書きます。記事内の動画は保存せず、ポストへのリンクにします。

## トラブルシューティング

### 「先に設定画面で API を設定してください」エラー

- 設定画面で API エンドポイントと API キーが正しく設定されているか確認
- 「接続を試す」で接続をテスト

### 「つながりませんでした」エラー

- Obsidian が起動しているか確認
- Local REST API プラグインが有効になっているか確認
- API キーが正しいか確認

**「… につながりません」と出る場合（自己署名証明書）**

Local REST API の HTTPS ポート（27124）は自己署名証明書を使っており、Firefox はこれを拒否します。拡張のバックグラウンドページからは証明書の警告を承認できないため、拡張をリロードしても直りません。次のどちらかで解消します。

- **HTTP ポートを使う（簡単）**: API エンドポイントを `http://127.0.0.1:27123` にする。ループバック限定なので外部には露出しません
- **証明書を承認する**: Firefox の通常タブで `https://127.0.0.1:27124/` を開き、警告を承認してから再実行

### 「保存できませんでした: 404」エラー

保存先フォルダが Vault 内に存在するか確認してください。設定の保存先フォルダは Vault ルートからの相対パス（例: `Clippings/twitter`）で、先頭・末尾のスラッシュは不要です。

## 技術仕様

- **対象ブラウザ**: Firefox 142+、Chrome（Manifest V3 のビルド）
- **Manifest Version**: 2（Firefox。`manifest.json`）、3（Chrome。`scripts/build-chrome.mjs` が作る）
- **API**: Obsidian Local REST API
- **言語**: JavaScript (Vanilla)

## 開発

### 必要なツール

- Firefox Developer Edition (推奨)
- Obsidian
- Obsidian Local REST API プラグイン

### デバッグ

1. `about:debugging` → 「この Firefox」→ 拡張機能の「調査」ボタン
2. コンソールでログを確認

### 署名（メンテナ向け）

AMO の JWT 鍵は 1Password の「AMO JWT」に置き、拡張機能をまたいで共有している
（共通の手順は `~/development/extensions/CLAUDE.md`）。

1. `manifest.json` の `version` を上げる
2. このフォルダで `~/development/extensions/bin/amo-sign.sh` を実行する
   （初回だけ、先に `~/development/extensions/bin/amo-key-setup.sh` で鍵を 1Password に登録する）
3. `web-ext-artifacts/` にできた `.xpi` を Firefox にドラッグ＆ドロップして上書きインストールする
4. 開いている X のタブを再読み込みする

### パッケージング

```bash
# web-extのインストール
npm install -g web-ext

# パッケージング
web-ext build

# Chrome（Chrome Web Store に出す zip）
node scripts/build-chrome.mjs
```

### 保存済みノートに引用元を後付けする

引用リツイート対応より前に保存したノートには引用元の情報が入っていません。`scripts/patch-quotes.mjs` が X の公開 syndication API から取得して後付けします（Node.js 18+ が必要）。

対象フォルダは環境変数 `T2O_VAULT_DIR` または `--vault` で指定します。

```bash
export T2O_VAULT_DIR="$HOME/Documents/obsidian/Clippings/twitter"

# ドライラン(書き込みなし)。何件パッチされるか確認する
node scripts/patch-quotes.mjs

# 問題なければ書き込む
node scripts/patch-quotes.mjs --apply
```

| 環境変数 | 既定値 | 説明 |
| --- | --- | --- |
| `T2O_VAULT_DIR` | （必須） | 対象フォルダ。`--vault <path>` が優先 |
| `T2O_CACHE_FILE` | `scripts/.quote-patch-cache.json` | 再開用キャッシュの位置 |
| `T2O_DELAY_MS` | `400` | リクエスト間の待機ミリ秒 |

### 保存済みノートの画像を Vault に取り込む

画像のローカル保存に対応する前のノートは、`pbs.twimg.com` の画像を URL で表示しているだけです。`scripts/localize-images.mjs` が画像を `<vault>/assets/twitter/` にダウンロードし、ノートの参照をローカルの画像に書き換えます。取得できなかった画像（ポスト削除などで 404 / 403）は URL のまま残し、frontmatter に `images_lost: true` を付けます。何度実行しても同じ結果になります。

```bash
export T2O_VAULT_DIR="$HOME/Documents/obsidian/Clippings/twitter"

# ドライラン(HEAD で生死だけ確認、書き込みなし)
node scripts/localize-images.mjs

# 問題なければ書き込む
node scripts/localize-images.mjs --apply
```

| 環境変数 | 既定値 | 説明 |
| --- | --- | --- |
| `T2O_VAULT_DIR` | （必須） | 対象フォルダ。`--vault <path>` が優先。Vault のルートは親をたどって `.obsidian` のある場所を使う |
| `T2O_DELAY_MS` | `300` | リクエスト間の待機ミリ秒 |
| `T2O_CONCURRENCY` | `3` | 同時リクエスト数 |

既存の本文と `created` / `updated` などのプロパティは保持されます。処理済みのツイート ID はキャッシュに記録されるため、中断しても再開できます。

### 保存済みノートの動画を Vault に取り込む

動画の保存に対応する前のノートは、`<iframe>` で X のポストを表示しているだけです。`scripts/localize-videos.mjs` が fxtwitter の API で mp4 を取り、拡張と同じ規則（720p 以下、30MB まで）で `<vault>/assets/twitter/` に保存して、`<iframe>` を `![[…mp4]]` に置き換えます。ポストが消えているノートは `<iframe>` のまま残し、`videos_lost: true` を付けます。動画のサムネイルが無いノートには、サムネイルも `images:` に足します。対象フォルダ以下を再帰的に見ます。何度実行しても同じ結果になります。詳しくは [docs/notes/動画のローカル保存.md](docs/notes/動画のローカル保存.md)。

```bash
# ドライラン(API と HEAD だけ、書き込みなし)
node scripts/localize-videos.mjs --vault "$HOME/Documents/obsidian/Clippings"

# 問題なければ書き込む
node scripts/localize-videos.mjs --vault "$HOME/Documents/obsidian/Clippings" --apply
```

環境変数は `localize-images.mjs` と同じ（`T2O_CONCURRENCY` の既定は `2`）。

## プライバシー

ポストを保存するときだけ、そのポストの ID を fxtwitter の API（`api.fxtwitter.com`）に送ります。ノートの書き込みは自分の PC の Local REST API（`127.0.0.1`）だけです。詳しくは [PRIVACY.md](PRIVACY.md)。

## ライセンス

[MIT License](LICENSE)

## 参考

- [Obsidian Local REST API](https://github.com/coddingtonbear/obsidian-local-rest-api)
- [Firefox Extension Workshop](https://extensionworkshop.com/)
