---
source_id: LF-SCORE-002
title: "Scores Data Model"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [scores, score-config]
---

# 30秒要約

Score の紐付け対象、フィールド、Score Config を説明する。評価尺度の標準化とバージョン管理を考える根拠になる。

# この資料が答える問い

- Trace、Observation、Session、Dataset Run のどこへ付けるか
- Score Config はなぜ必要か

# 重要な主張

- [OFFICIAL] Score は Trace、Observation、Session、Dataset Run に紐付く。 `source_id: LF-SCORE-002`
- [OFFICIAL] Score Config は data type、範囲、カテゴリなどを標準化する。 `source_id: LF-SCORE-002`

# 制約・変更されやすい点

- immutable や更新・重複の細部は公開前に API reference も再確認する。

# 実践ケースへの適用

- 第4章のデータ設計
- rubric_compliance と format_valid の Config 案

# 原典

- URL: https://langfuse.com/docs/evaluation/scores/data-model
- 取得日: 2026-07-24

# 未解決の問い

- 実機または追加資料で確認すべき点を、このカードへ追記する。
