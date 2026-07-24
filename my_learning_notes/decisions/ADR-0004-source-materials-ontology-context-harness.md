# ADR-0004: Source materials・オントロジー・Context Pack を執筆ハーネスへ接続する

- Status: accepted
- Date: 2026-07-24
- Supersedes: `ADR-0002-source-cards.md`

## Context

URL と短い Source card だけでは、次の用途に不足する。

- HTML、PDF、動画字幕などの取得時点を固定する
- 原文と日本語訳の対応を追跡する
- 主張が原文のどこから得られたか確認する
- 複数資料の合意、反証、適用範囲を関係として表す
- 記事の問いに必要な情報だけを執筆コンテキストへ入れる
- 執筆後に根拠の欠落や古さを機械的に点検する

一方、このリポジトリは公開を想定している。外部資料を一律に Git 管理することも、一律に保存しないことも目的に合わない。

## Decision

外部資料の全文保存を一律禁止しない。資料ごとに権利確認と保存範囲を記録し、次の層を分離する。

```text
research/sources/registry.json
  URL、書誌情報、authority、review status
        ↓
research/sources/materials/<SOURCE_ID>/
  取得物、字幕、抽出テキスト、日本語作業訳、権利・派生 manifest
        ↓
research/ontology/
  Claim、Concept、Relation、原文位置、反証
        ↓
research/contexts/
  記事の問いに合わせて選択した Context Pack
        ↓
harness/ + books/ + articles/
  執筆、査読、根拠監査、公開範囲監査
```

## Storage policy

各Source materialは次のいずれかにする。

| scope | 用途 |
|---|---|
| `public` | 再配布・翻訳公開の根拠を確認でき、Git 管理してよいもの |
| `private` | 著者のローカル調査用。Git 管理しないもの |
| `metadata-only` | URLと取得情報だけを残し、本文を保持しないもの |

`private` は「公開しない」という保存境界であり、取得・利用・共有が自動的に許可されるという意味ではない。判断根拠は manifest の `rights` に記録する。

## Provenance policy

- 原文、字幕、翻訳、抽出物は別artifactにする
- 派生artifactは `derived_from` で直接の親を示す
- 外部事実のClaimは `source_id` と locator を持つ
- 実測Claimは report path と再現条件を持つ
- 解釈と著者判断は外部事実として偽装しない
- Context Pack は全文保管庫ではなく、問いに必要なClaim・Concept・反証・実測だけを選ぶ

## Harness policy

執筆ハーネスは次を別々に評価する。

1. Source material の由来、完全性、保存範囲
2. 翻訳と派生関係
3. Claim と原文位置の適合
4. Concept と Relation の根拠
5. Context Pack の問いへの適合と反証被覆
6. 原稿の根拠、実測、著者判断、公開可能性

## Consequences

- Source card は廃止せず、人間向けの短い入口として使う
- `research/raw/` は旧形式とし、新規取得物は `research/sources/materials/` を使う
- 全資料のmanifest化は一括で要求せず、使う資料から段階的に移行する
- 公開可能性が不明なartifactは既定で `private` または `metadata-only` にする
- 生成AIへ渡す入力は、原則として記事単位の Context Pack にする
