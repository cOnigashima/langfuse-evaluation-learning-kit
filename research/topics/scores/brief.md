# Scores: Brief

## 学習ゴール

評価処理と評価結果を分け、Score の型・粒度・Config を実践ケースに合わせて設計できる。

## 5分でつかむ地図

- 人間、LLM Judge、コード、ユーザーの評価結果は Score に集約される。
- 結果を集計したいなら型と尺度を固定する。
- 総合 Score 一つより、原因へ結びつく複数軸を優先する。
- 自由記述採点では grading_agreement、rubric_coverage、format_valid、feedback_quality が候補。

## 主要ソース

- `LF-SCORE-001`
- `LF-SCORE-002`
- `LF-SCORE-003`
- `LF-EVAL-006`

## 実践ケースへの接続

架空の社内 IT 研修・自由記述採点アプリへ適用する。実案件や実データは使わない。

## 状態

- source review: in-progress
- lab: planned
- author explanation: not-written
- Zenn chapter: scaffolded
