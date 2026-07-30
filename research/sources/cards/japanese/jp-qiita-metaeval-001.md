---
source_id: JP-QIITA-METAEVAL-001
title: "ジャッジを評価するジャッジ ― LLM-as-a-Judgeの信頼性をメタ評価で保証する"
kind: practical-tutorial
status: reviewed
last_verified_at: 2026-07-25
topics: [llm-as-a-judge, meta-evaluation, human-alignment, inter-annotator-agreement]
---

# 30秒要約

人手ラベルを基準に複数judgeを比較し、混同行列、false positive/negative、bias、Cohen's kappaで信頼性を測る日本語チュートリアル。アプリ本体とjudgeのmodelを分ける構成も含むため、ch07の再現実験の入口として使いやすい。

# この資料が答える問い

- judgeを人手判断とどう比較するか
- accuracyだけでなく誤りの向きと一致度をどう見るか
- 複数judgeを同じDatasetでどう比べるか

# 重要な主張

- `[SOURCE]` 人手ラベル付きDatasetに複数judgeを適用し、混同行列とCohen's kappaを計算する実装手順を示す。 `source_id: JP-QIITA-METAEVAL-001`
- `[SOURCE]` judgeのfalse positive、false negative、偏りを分けて観察する構成を示す。 `source_id: JP-QIITA-METAEVAL-001`
- `[SOURCE]` 記事内デモではjudge間で大きく異なる一致度が得られており、judgeを導入しただけでは信頼性を仮定できないことを例示する。 `source_id: JP-QIITA-METAEVAL-001`

# 制約・変更されやすい点

- Databricks/MLflow中心のサンプルで、Datasetとラベルはデモ用。掲載値や判定thresholdを一般化しない。
- kappaの解釈はsample size、class imbalance、label設計に左右される。理論説明は `PAPER-IAA-001` へ戻る。

# 実践・原稿への適用

- ch07: human gold label、複数judge、混同行列、kappaを一つのlabにまとめる。
- judge modelと評価対象modelを分離し、model名・prompt版・temperatureを記録するチェック項目にする。

# 図・画像候補

- 混同行列は記事画像を流用せず、repoの実験結果から自動生成する。
- 「対象model／judge model／human label」の三者関係は再作図候補。

# 原典

- URL: https://qiita.com/taka_yayoi/items/65be4c75b65a6b7363e3
- 取得日: 2026-07-25
- 公開日: 2026-05-18
- Material manifest: `research/sources/materials/JP-QIITA-METAEVAL-001/manifest.json`

# 未解決の問い

- holdoutを分けたときにも同じjudge比較結果が維持されるか。
