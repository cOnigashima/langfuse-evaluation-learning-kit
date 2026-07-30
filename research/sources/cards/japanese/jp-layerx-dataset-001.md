---
source_id: JP-LAYERX-DATASET-001
title: "Langfuse の Datasets 機能を利用したAIエージェント機能の性能評価のためのデータセット構築"
kind: practical-blog
status: reviewed
last_verified_at: 2026-07-25
topics: [langfuse, datasets, production-feedback, ai-agents]
---

# 30秒要約

LayerXの本番AIエージェントで、最初はLLM生成sampleを人手reviewし、運用後は失敗traceと明示・暗黙feedbackからLangfuse Datasetを育てる実務ケース。Datasetを静的benchmarkではなく、本番の失敗を改善実験へ戻すmemoryとして扱う点がch05/ch09に直結する。

# この資料が答える問い

- 本番dataがないcold startでDatasetをどう作るか
- production traceから価値ある失敗例をどう拾うか
- Dataset itemの粒度をどう決めるか

# 重要な主張

- `[SOURCE]` 初期DatasetをLLM生成sampleと人手reviewで作り、運用開始後に実環境dataへ置き換えていく手順を示す。 `source_id: JP-LAYERX-DATASET-001`
- `[SOURCE]` Good/Badの明示feedbackに加え、userがAI提案をskipした行動も失敗候補として扱う設計を紹介する。 `source_id: JP-LAYERX-DATASET-001`
- `[SOURCE]` scoreでtraceをfilterし、選んだcaseをDatasetへ追加して次の改善へ戻すloopを示す。 `source_id: JP-LAYERX-DATASET-001`
- `[SOURCE]` Datasetの粒度をtask、tool、customerなどの軸で検討している。 `source_id: JP-LAYERX-DATASET-001`

# 制約・変更されやすい点

- 特定企業・製品の実務ケース。データ構造や運用判断を一般仕様として扱わない。
- 公開sampleには説明用・架空の要素があり得る。個人情報や実顧客dataをrepoへ持ち込まず、再現は架空dataだけで行う。

# 実践・原稿への適用

- ch05: Dataset itemとtraceの関係、cold startの作り方。
- ch09: feedback → filter → Dataset → experimentの主要ケース。
- Journeyの「ソース導線」から、Datasetを作る段階で呼び出す優先カード。

# 図・画像候補

- synthetic sample → production trace/feedback → Dataset → experiment → production のloopは再作図価値が高い。
- skip UXの画面は転載せず、「作業を止めずに暗黙feedbackを得る」という設計だけを架空UIで図示する。

# 原典

- URL: https://tech.layerx.co.jp/entry/2025/10/02/200000
- 取得日: 2026-07-25
- 公開日: 2025-10-02
- Material manifest: `research/sources/materials/JP-LAYERX-DATASET-001/manifest.json`

# 未解決の問い

- explicit/implicit feedbackを同じlabelとして扱わず、provenanceをどう保持するか。
