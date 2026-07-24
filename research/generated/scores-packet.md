# Learning Packet: scores

> Generated composition. The source files remain the editable originals.

<!-- BEGIN questions.md -->
## Questions

# Scores: Questions

## 学習ゴール

評価処理と評価結果を分け、Score の型・粒度・Config を実践ケースに合わせて設計できる。

## 問い

- [ ] Evaluator と Score は何が違うか
- [ ] Trace、Observation、Session、Dataset Run のどこへ付けるか
- [ ] NUMERIC、CATEGORICAL、BOOLEAN、TEXT の選択基準は何か
- [ ] comment と TEXT Score は何が違うか
- [ ] Score Config はなぜ必要か
- [ ] Score 名と評価器 version をどう管理するか

## 自分の説明

> 資料を閉じて、5〜15分で書く。AI に先に完成文を書かせない。
<!-- END questions.md -->

<!-- BEGIN brief.md -->
## Brief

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
<!-- END brief.md -->

<!-- BEGIN source-map.md -->
## Source map

# Scores: Source map

| Source ID | 役割 | 読む深さ | 状態 |
|---|---|---|---|
| `LF-SCORE-001` | Scoreの目的、型、作成経路、Tagとの差 | important sections | reviewed |
| `LF-SCORE-002` | 対象・field・Score Configのデータモデル | important sections | reviewed |
| `LF-SCORE-003` | 人間・Judge間のmatched比較と統計指標 | important sections | reviewed |
| `LF-EVAL-006` | SDK/APIでScoreを作成・関連付ける方法 | important sections | reviewed |

## 使うときの注意

- 公式 Docs を仕様の根拠にする。
- Blog / YouTube はワークフローと具体例の補助に使う。
- 論文の数値を今回のケースへそのまま外挿しない。
<!-- END source-map.md -->

<!-- BEGIN lab-plan.md -->
## Lab plan

# Scores: Lab plan

## 試すこと

1. 候補 Score を numeric / categorical / boolean / text に分類する。
2. 同じ correctness を 0-1 と 1-5 で混在させたときの問題を確認する。
3. ローカル実験で rubric_coverage と format_valid を出力する。

## 記録先

- 実行ログ: `reports/learning/`
- 実験判断: `reports/decisions/`
- 再現可能な結果: `reports/experiments/`

## 完了条件

- [ ] 手順が別環境で再現できる
- [ ] 期待と実測の差を書いた
- [ ] 実測していないことを断定していない
- [ ] 次の問いを残した
<!-- END lab-plan.md -->

