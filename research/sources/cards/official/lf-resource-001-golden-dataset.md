---
source_id: LF-RESOURCE-001
title: "Golden dataset evaluation: build and maintain LLM test sets"
kind: official-resource
status: reviewed
last_verified_at: 2026-07-24
topics: [datasets, golden-set, regression]
---

# 30秒要約

固定したテストセットを作るだけでなく、プロンプト・モデル・利用者の変化に合わせて代表性を保つ難しさを扱う公式リソース。

# この資料が答える問い

- 良い golden dataset とは何か
- どう維持するか

# 重要な主張

- [OFFICIAL] 回帰確認用セットは本番の変化に合わせて継続更新する必要がある。 `source_id: LF-RESOURCE-001`
- [OFFICIAL] 作成より、代表性を長期間維持することが難しい。 `source_id: LF-RESOURCE-001`

# 制約・変更されやすい点

- このプロジェクトでは初期候補を安易に golden と呼ばず、状態遷移を明示する。

# 実践ケースへの適用

- Dataset lifecycle の設計
- 第7章の批判的補足

# 原典

- URL: https://langfuse.com/resources/engineering/golden-dataset-evaluation
- 取得日: 2026-07-24

# 未解決の問い

- 実機または追加資料で確認すべき点を、このカードへ追記する。
