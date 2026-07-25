# Research workspace

`research/` はリンク集ではなく、複数資料を根拠付きの理解へ変換するための作業場です。

## 構成

```text
sources/registry.json     全ソースの機械可読台帳
sources/cards/            重要資料の人間向け要約
sources/INDEX.md           台帳から生成する索引
sources/COVERAGE.md        公式corpusの取得・登録・review状況
sources/REFERENCE_LEADS.md 公式Docsから見つけた外部資料候補
source-coverage-matrix.md  topicごとの根拠と不足
topics/<topic>/           章・論点ごとの問い、brief、lab plan
generated/                topic packet の一時生成物
raw/                      旧形式。新規取得物は sources/materials/ へ
```

原文、字幕、抽出、翻訳は `sources/materials/`、再利用するClaim・Concept・Relationは `ontology/`、記事別の入力は `contexts/` で管理します。

## Source card を作る基準

台帳に登録した全 URL へカードを作る必要はありません。次のどれかに当てはまる資料をカード化します。

- 章の定義や仕様の根拠になる
- 複数回参照する
- 動画の重要箇所を記録したい
- 他資料と矛盾または補完関係がある
- 実装・操作を再現するために必要

## 使い方

```bash
npm run sources:check
npm run sources:index
npm run sources:catalog
npm run sources:leads
npm run topic:packet -- scores
```

生成された `research/generated/` は編集せず、元の台帳・カード・topic files を変更してください。
