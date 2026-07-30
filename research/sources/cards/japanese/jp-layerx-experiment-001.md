---
source_id: JP-LAYERX-EXPERIMENT-001
title: "Langfuse の Experiment Runner SDK を利用した AIエージェント機能の性能評価と実験管理"
kind: practical-blog
status: reviewed
last_verified_at: 2026-07-25
topics: [langfuse, experiments, evaluators, ai-agents]
---

# 30秒要約

`JP-LAYERX-DATASET-001` の後編。Dataset itemへtaskを実行し、code evaluatorで採点し、Experiment Runner SDKでrunを比較するところまで実装・実測する。Datasetを作った後に「何を固定し、何を変え、どのrunを比較するか」を考えるch09の実装資料。

# この資料が答える問い

- Datasetをexperimentへどう接続するか
- taskとevaluatorをどう分けて実装するか
- 複数runの結果をどう比較・管理するか

# 重要な主張

- `[SOURCE]` Dataset、task、evaluatorを分け、Experiment Runner SDKで全itemを実行するコード構成を示す。 `source_id: JP-LAYERX-EXPERIMENT-001`
- `[SOURCE]` code evaluatorを使ってaccuracy等を記録し、run間で比較する実践例を示す。 `source_id: JP-LAYERX-EXPERIMENT-001`
- `[SOURCE]` 記事内sampleでは17 itemのexperiment結果を扱っている。 `source_id: JP-LAYERX-EXPERIMENT-001`

# 制約・変更されやすい点

- SDKの導入直後の記事で、APIやUIは変更されやすい。実装前に現行のLangfuse公式資料を確認する。
- 17 itemの結果は当該exampleの実測であり、十分な一般評価件数を意味しない。

# 実践・原稿への適用

- ch09の主要な日本語実装ケース。
- task、Dataset version、prompt/model、evaluator versionをrun metadataとして固定・比較するlabへ変換する。
- `JP-LAYERX-DATASET-001` と必ず対で参照する。

# 図・画像候補

- Dataset → task → evaluator → experiment run → comparison のpipelineをrepo用に再作図する。
- 元記事のUI画像ではなく、repoの17件相当の架空Datasetを実行した自前画面を使う。

# 原典

- URL: https://tech.layerx.co.jp/entry/2025/10/22/133654
- 取得日: 2026-07-25
- 公開日: 2025-10-22
- Material manifest: `research/sources/materials/JP-LAYERX-EXPERIMENT-001/manifest.json`

# 未解決の問い

- 現行SDKでの同等APIとDataset version指定方法。
