# Research workspace

`research/` はリンク集ではなく、複数資料を根拠付きの理解へ変換するための作業場です。

## 構成

```text
sources/registry.json     全ソースの機械可読台帳
sources/cards/            重要資料の人間向け要約
sources/INDEX.md           台帳から生成する索引
topics/<topic>/           章・論点ごとの問い、brief、lab plan
generated/                topic packet の一時生成物
raw/                      一時取得物。gitignore 対象
```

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
npm run topic:packet -- scores
```

生成された `research/generated/` は編集せず、元の台帳・カード・topic files を変更してください。
