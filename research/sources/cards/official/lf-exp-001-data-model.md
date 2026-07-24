---
source_id: LF-EXP-001
title: "Experiments Data Model"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [datasets, experiments, scores]
---

# 30秒要約

Dataset、Dataset Item、Dataset Run、Run Item、Trace、Score の関係を整理する公式データモデル。ローカル case ID と Langfuse 側 ID を混同しないための基礎資料。

# この資料が答える問い

- 一件のテストケースと一回の実験結果をどう関連付けるか
- item-level Score と run-level Score をどこへ付けるか

# 重要な主張

- [OFFICIAL] Dataset は再利用する item 群で、同じ Dataset に対する実行を Dataset Run として比較する。 `source_id: LF-EXP-001`
- [OFFICIAL] 個々の item 実行と Trace/Score を関連付け、run 全体にも評価を持たせられる。 `source_id: LF-EXP-001`

# 制約・変更されやすい点

- SDK で取得できる version や run の仕様は今後変わり得る。

# 実践・原稿への適用

- `datasets/` と `experiments/` の責務分離

# 原典

- URL: https://langfuse.com/docs/evaluation/experiments/data-model
- 取得日: 2026-07-24
