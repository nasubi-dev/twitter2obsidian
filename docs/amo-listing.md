# AMO 掲載文の下書き

addons.mozilla.org に listed で出すときの掲載ページの文面。英語を既定のロケールにし、日本語を翻訳として足す。

## 共通の項目

| 項目 | 値 |
| --- | --- |
| 名前 | Twitter to Obsidian (Unofficial)（manifest の `name` から入る） |
| カテゴリ | Social & Communication、Other |
| タグ | obsidian, twitter, x, bookmarks, notes, markdown |
| ライセンス | MIT License |
| ホームページ | https://github.com/nasubi-dev/twitter2obsidian |
| サポートサイト | https://github.com/nasubi-dev/twitter2obsidian/issues |
| プライバシーポリシー | 下の「プライバシーポリシー」の欄に PRIVACY.md の英語部分を貼る |
| データ収集 | 閲覧の記録（`browsingActivity`）を必須で申告。保存するポストの ID を fxtwitter の API に送るため |

## 出し方

上の文面は `docs/amo-metadata.json` にまとめてあり、提出のときに API で掲載ページへ入る。拡張のフォルダで次を実行する（1Password の承認が出る）。

```bash
~/development/extensions/bin/amo-sign.sh --channel listed --amo-metadata docs/amo-metadata.json --approval-timeout 0
```

listed は審査が通るまで署名版が出ないので、`--approval-timeout 0` で提出だけして終わる。プライバシーポリシーとスクリーンショットは API で入らないので、Developer Hub の掲載ページの編集で入れる。

## English (default locale)

### Summary

Unofficial. Save X (Twitter) posts to your Obsidian vault with images, videos, X Articles and link cards. Pick one of three folders with a single key. Requires the Obsidian Local REST API plugin.

### Description

Twitter to Obsidian saves X (Twitter) posts as Markdown notes in your Obsidian vault.

<b>Not affiliated with X Corp. or Obsidian.</b> This is an unofficial, personal project.

<b>What it does</b>
<ul>
<li>Save the post you are looking at with the <code>O</code> key or <code>Alt+O</code></li>
<li>Pick one of three folders with <code>Cmd+O</code> then <code>1</code>, <code>2</code> or <code>3</code></li>
<li>Images and videos are saved as files in your vault, so they stay even if the post is deleted</li>
<li>X Articles are saved with their title, body and images</li>
<li>External links are expanded (no <code>t.co</code>) and the link card is saved</li>
<li>Posts already in your vault get a small purple dot on the timeline</li>
<li>Press <code>C</code> to copy the link of the selected post</li>
<li>The interface is in English or Japanese, following your browser language</li>
</ul>

<b>Requirements</b>
<ul>
<li>Obsidian with the "Local REST API" community plugin enabled</li>
<li>Enter the plugin's API key in this add-on's options (the key is never bundled or sent anywhere except your own Local REST API)</li>
</ul>

<b>Privacy</b>
When you save a post, its ID is sent to the third-party fxtwitter API (api.fxtwitter.com) to get the full list of images and videos, the article body and the link card. Notes are written only to the Local REST API on your own machine. There is no analytics or tracking. See the privacy policy for details.

Source code and documentation: https://github.com/nasubi-dev/twitter2obsidian

## 日本語

### 概要

非公式。X（Twitter）のポストを、画像・動画・記事・リンクカードごと Obsidian の vault に保存します。保存先のフォルダはキー 1 つで 3 つから選べます。Obsidian の Local REST API プラグインが必要です。

### 説明

Twitter to Obsidian は、X（Twitter）のポストを Markdown のノートとして Obsidian の vault に保存します。

<b>X Corp. とも Obsidian とも関係のない、個人が作った非公式の拡張です。</b>

<b>できること</b>
<ul>
<li>見ているポストを <code>O</code> キーか <code>Alt+O</code> で保存</li>
<li><code>Cmd+O</code> のあと <code>1</code>・<code>2</code>・<code>3</code> で保存先のフォルダを選ぶ</li>
<li>画像と動画を vault にファイルとして保存し、元のポストが消えても残る</li>
<li>X の記事（Articles）をタイトル・本文・画像ごと保存</li>
<li>外部リンクは <code>t.co</code> を展開した URL で残し、リンクカードも保存</li>
<li>保存済みのポストにタイムライン上で紫の丸が付く</li>
<li><code>C</code> で選んだポストのリンクをコピー</li>
<li>画面の言葉はブラウザの言語に合わせて英語か日本語になる</li>
</ul>

<b>必要なもの</b>
<ul>
<li>Obsidian と、有効にしたコミュニティプラグイン「Local REST API」</li>
<li>プラグインの API キーをこの拡張の設定に入れる（キーは同梱しておらず、自分の PC の Local REST API 以外には送らない）</li>
</ul>

<b>プライバシー</b>
ポストを保存するときだけ、そのポストの ID を第三者のサービスである fxtwitter の API（api.fxtwitter.com）に送り、画像・動画の一覧、記事の本文、リンクカードを取ります。ノートは自分の PC の Local REST API にだけ書き込みます。解析やトラッキングはありません。詳しくはプライバシーポリシーを見てください。

ソースコードと説明: https://github.com/nasubi-dev/twitter2obsidian

## 審査担当へのメモ（Notes to Reviewer）

The add-on has no build step; the submitted files are the source. To test saving, install Obsidian, enable the "Local REST API" community plugin, and enter its API key and `http://127.0.0.1:27123` in the add-on options. Then open any post on x.com and press `O`. The only remote API used is api.fxtwitter.com (post ID only, on save), declared as `browsingActivity` in `data_collection_permissions`.
