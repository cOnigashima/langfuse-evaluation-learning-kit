---
source_id: LF-EVAL-002
title: "Evaluation Core Concepts"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [evaluation, scores, datasets, experiments]
---

# 30秒要約

Evaluator が入力と出力を評価して Score を生成し、Dataset と Experiment がオフライン比較を支える、という基本モデルを説明する。

# この資料が答える問い

- Evaluator と Score の違いは何か
- Dataset item、task、experiment result はどう関係するか

# 重要な主張

- [OFFICIAL] Score は評価結果の保存オブジェクトであり、評価処理そのものではない。 `source_id: LF-EVAL-002`
- [OFFICIAL] Experiment では Dataset item を task に通し、出力へ評価手法を適用する。 `source_id: LF-EVAL-002`

# 制約・変更されやすい点

- オンラインとオフラインで対象粒度が異なるため、後続ページで確認する。

# 実践ケースへの適用

- 第2章の概念図
- 第4章で Evaluator と Score を分離する説明

# 原典

- URL: https://langfuse.com/docs/evaluation/core-concepts
- 取得日: 2026-07-24

# 未解決の問い

- 実機または追加資料で確認すべき点を、このカードへ追記する。
