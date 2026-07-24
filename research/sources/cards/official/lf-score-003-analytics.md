---
source_id: LF-SCORE-003
title: "Score Analytics"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [scores, analytics, evaluator-validation]
---

# 30秒要約

Score の分布・時系列と、2つの評価者の一致度を分析する機能。人間と Judge の校正に使う。

# この資料が答える問い

- Matched data とは何か
- Numeric と categorical で何を見るか

# 重要な主張

- [OFFICIAL] 同じ対象に両方の Score が付いた matched data を比較に使う。 `source_id: LF-SCORE-003`
- [OFFICIAL] 数値では相関と誤差、カテゴリでは一致率、Kappa、F1 などを確認する。 `source_id: LF-SCORE-003`

# 制約・変更されやすい点

- 一致が高くても評価基準の妥当性は証明できない。サンプル偏りと機能上限を確認する。

# 実践ケースへの適用

- Judge の評価章
- 評価器を評価する拡張章

# 原典

- URL: https://langfuse.com/docs/evaluation/scores/score-analytics
- 取得日: 2026-07-24

# 未解決の問い

- 実機または追加資料で確認すべき点を、このカードへ追記する。
