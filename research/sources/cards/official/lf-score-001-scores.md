---
source_id: LF-SCORE-001
title: "Scores"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [scores]
---

# 30秒要約

人間、LLM Judge、コード、ユーザーフィードバックの評価結果を共通の Score オブジェクトへ保存する考え方を説明する。

# この資料が答える問い

- Score は何を表すか
- 4つの data type をどう使い分けるか
- Score と Tag は何が違うか

# 重要な主張

- [OFFICIAL] Score には name、value、data type があり、comment を追加できる。 `source_id: LF-SCORE-001`
- [OFFICIAL] NUMERIC、CATEGORICAL、BOOLEAN、TEXT の4型がある。 `source_id: LF-SCORE-001`

# 制約・変更されやすい点

- 型の選択は集計可能性とルーブリックの説明可能性を考える。TEXT は分析機能の対応範囲を再確認する。

# 実践ケースへの適用

- 第4章の中心資料
- 採点一致、format validity、review note の設計

# 原典

- URL: https://langfuse.com/docs/evaluation/scores/overview
- 取得日: 2026-07-24

# 未解決の問い

- 実機または追加資料で確認すべき点を、このカードへ追記する。
