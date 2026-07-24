# Trace: Brief

## 学習ゴール

1回の採点処理を Trace と Observation に分解し、原因調査に必要な情報を記録できる。

## 5分でつかむ地図

- Trace は一回のアプリケーション処理全体。
- Observation はその中の LLM call、retrieval、validation などの段階。
- 細かく切りすぎると運用しづらく、粗すぎると原因が分からない。
- 採点ケースでは prompt build、generation、parse、business validation が候補。

## 主要ソース

- `LF-OBS-001`
- `LF-OBS-002`
- `LF-OBS-003`
- `LF-OBS-004`
- `JP-ZOZO-001`

## 実践ケースへの接続

架空の社内 IT 研修・自由記述採点アプリへ適用する。実案件や実データは使わない。

## 状態

- source review: in-progress
- lab: planned
- author explanation: not-written
- Zenn chapter: scaffolded
