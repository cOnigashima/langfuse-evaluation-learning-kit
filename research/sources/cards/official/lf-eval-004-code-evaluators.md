---
source_id: LF-EVAL-004
title: "Code Evaluators"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [evaluation, code-evaluators, scores]
---

# 30秒要約

決定論的または明示的なロジックで出力を検証し、Score を返す Code Evaluator の公式説明。意味評価を LLM Judge に任せる前に、形式・範囲・必須フィールドなどをコードで検証する判断材料になる。

# この資料が答える問い

- Code Evaluator と SDK 内の evaluator function をどう区別するか
- どんな評価をコードで書くべきか

# 重要な主張

- [OFFICIAL] Python または TypeScript で evaluator logic を定義し、一つ以上の Score を返せる。 `source_id: LF-EVAL-004`
- [OFFICIAL] JSON 妥当性、正規表現、厳密一致など、決定論的に判定できる条件に向く。 `source_id: LF-EVAL-004`

# 制約・変更されやすい点

- 実行環境、利用可能 package、UI の編集手順は更新されるため実機確認が必要。

# 実践・原稿への適用

- `format_valid`、点数範囲、criterion の合計整合性

# 原典

- URL: https://langfuse.com/docs/evaluation/evaluation-methods/code-evaluators
- 取得日: 2026-07-24
