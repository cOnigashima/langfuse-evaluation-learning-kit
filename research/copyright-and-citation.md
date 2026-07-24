# 著作権・翻訳・引用の運用

## 原則

- 全文、字幕、抽出、翻訳の保存を一律禁止しない
- artifactごとに `public`、`private`、`metadata-only` を選ぶ
- `public` にする場合は、再配布と必要に応じて翻訳公開の根拠をmanifestへ記録する
- 判断根拠がない場合は `private` または `metadata-only` にする
- 引用、要約、翻訳、著者の文章を区別し、原典URLと確認日を残す
- 画像・図表・スクリーンショットも同じくartifact単位で扱う

## Source card に保存してよいもの

- タイトル、著者、公開日、URL
- 自分の要約
- 自分が作った用語整理・比較表
- 短い引用と引用位置
- 動画のタイムスタンプと、自分の要約

Source card は全文保管場所ではない。原文や作業訳は `research/sources/materials/<SOURCE_ID>/` で管理し、card は何を読んだかを短く把握する入口にする。

## Corpusの保存範囲

| scope | 保存場所 | 条件 |
|---|---|---|
| `public` | `<SOURCE_ID>/public/` | manifestに公開根拠、確認日、権利状態を記録 |
| `private` | `<SOURCE_ID>/private/` | Git管理外。ローカル調査・検索・作業訳用 |
| `metadata-only` | manifestのみ | 本文を保持しない |

`private` は公開境界であって、取得・利用・共有の許可を保証する分類ではない。利用条件や機密性を別途確認する。

翻訳、字幕、抽出物は別artifactにし、`derived_from` で直接の親へ戻れるようにする。

## 公開前チェック

- 訳文が原文をほぼ置換していないか
- 公開artifactのmanifestに根拠と確認日があるか
- private corpusの内容が公開Context Packや原稿へ混入していないか
- 主要な価値が著者の検証・整理・判断にあるか
- 引用元が分かるか
- 古い UI 画像に確認日があるか
