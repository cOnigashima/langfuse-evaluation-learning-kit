# Raw research material

このディレクトリは旧形式です。新規のHTML、動画字幕、PDF、スクリーンショット、抽出、翻訳は `research/sources/materials/<SOURCE_ID>/` を使います。

- 既存の一時物は、利用時にSource IDごとのmanifestを作って移行する
- Git管理可能なartifactは `<SOURCE_ID>/public/` に置く
- ローカル限定artifactは `<SOURCE_ID>/private/` に置く
- 再取得可能な一時物は `research/sources/materials/cache/` に置く

Source cardへ全文を移すのではなく、corpusからClaim・Concept・Relationを作成し、記事単位のContext Packへ選択します。
