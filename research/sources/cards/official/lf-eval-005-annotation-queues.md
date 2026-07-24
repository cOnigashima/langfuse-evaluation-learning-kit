---
source_id: LF-EVAL-005
title: "Annotation Queues"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [human-evaluation, annotation]
---

# 30秒要約

ドメイン専門家が Trace、Observation、Session を手動評価し、Score、comment、corrected output を残すための仕組み。

# この資料が答える問い

- なぜ通常の一覧ではなく Queue を使うか
- 人間評価を Judge の基準にするにはどうするか

# 重要な主張

- [OFFICIAL] Annotation Queue はレビュー対象を集め、専門家が体系的に採点する。 `source_id: LF-EVAL-005`
- [OFFICIAL] corrected output を残し、モデルが出すべきだった出力を収集できる。 `source_id: LF-EVAL-005`

# 制約・変更されやすい点

- 評価者割当、重複アノテーション、裁定の詳細は実機で設計する必要がある。

# 実践ケースへの適用

- 第5章
- 候補 Dataset を annotated / adjudicated へ育てる流れ

# 原典

- URL: https://langfuse.com/docs/evaluation/evaluation-methods/annotation-queues
- 取得日: 2026-07-24

# 未解決の問い

- 実機または追加資料で確認すべき点を、このカードへ追記する。
