---
source_id: PAPER-JUDGE-003
title: "Large Language Models are not Fair Evaluators"
kind: paper
status: reviewed
last_verified_at: 2026-07-24
topics: [llm-as-a-judge, position-bias, calibration]
---

# 30秒要約

回答の提示順だけで判定が変わる position bias を示し、複数順序・証拠・人間へのエスカレーションを提案する。

# この資料が答える問い

- pairwise evaluation の順序依存をどう検出するか

# 重要な主張

- [SOURCE] 候補回答の順序変更で判定が偏ることがある。 `source_id: PAPER-JUDGE-003`
- [SOURCE] 順序を入れ替えた再評価や、人間への差し戻しが緩和策になる。 `source_id: PAPER-JUDGE-003`

# 制約・変更されやすい点

- 単一回答採点にも別種の bias があるため、位置 bias だけに限定しない。

# 実践ケースへの適用

- 第6章の bias 実験
- harness の judge consistency scenario

# 原典

- URL: https://arxiv.org/abs/2305.17926
- 取得日: 2026-07-24

# 未解決の問い

- 実機または追加資料で確認すべき点を、このカードへ追記する。
