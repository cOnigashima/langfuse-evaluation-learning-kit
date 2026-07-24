# Langfuse の全体像: Brief

## 学習ゴール

Tracing、Prompt Management、Evaluation、Dataset、Experiment を一つの改善ループとして説明できる。

## 5分でつかむ地図

- Observe: Trace と Observation で挙動を記録する。
- Evaluate: 人間、コード、Judge の結果を Score として保存する。
- Build: 本番失敗や設計ケースを Dataset にする。
- Experiment: Prompt、Model、Code variant を同じケースで比較する。
- Deploy and monitor: 改善後も本番 Score とフィードバックを監視する。

## 主要ソース

- `LF-DOC-001`
- `LF-EVAL-001`
- `LF-EVAL-002`
- `LF-COOKBOOK-001`
- `LF-YT-002`

## 実践ケースへの接続

架空の社内 IT 研修・自由記述採点アプリへ適用する。実案件や実データは使わない。

## 状態

- source review: in-progress
- lab: planned
- author explanation: not-written
- Zenn chapter: scaffolded
