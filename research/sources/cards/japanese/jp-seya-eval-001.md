---
source_id: JP-SEYA-EVAL-001
title: "LLMプロダクト開発における独自評価基準とデータセットの作り方の考察"
kind: practical-blog
status: reviewed
last_verified_at: 2026-07-25
topics: [evaluation, datasets, human-evaluation, production-feedback]
---

# 30秒要約

LLMプロダクト固有の評価基準とDatasetは、最初から完成形を作るのではなく、探索的評価、人手確認、本番feedbackを往復して育てるという実務者の考察。公開benchmarkをそのまま当てる難しさと、cold startから運用監視までの道筋を一枚で俯瞰できる。

# この資料が答える問い

- 独自評価基準とDatasetをどこから作り始めるか
- 人手、LLM、code evaluatorをどう使い分けるか
- 開発時の評価と本番feedbackをどう接続するか

# 重要な主張

- `[SOURCE]` 著者は、場当たり的なprompt調整では品質改善の再現性が得にくく、先にプロダクト固有の要求とguardrailを評価可能な形へ分解すべきだと論じる。 `source_id: JP-SEYA-EVAL-001`
- `[SOURCE]` 公開Datasetが自社の入力分布や成功条件に合うとは限らないため、探索的評価と本番feedbackから固有Datasetを育てる流れを提案する。 `source_id: JP-SEYA-EVAL-001`
- `[SOURCE]` evaluatorを人手、model、codeに分け、単体評価から統合評価、threshold、monitoringへ進む段階的な構成を示す。 `source_id: JP-SEYA-EVAL-001`

# 制約・変更されやすい点

- 論文ではなく著者の経験と判断をまとめた二次資料。一般的事実の根拠には、記事が参照する一次資料を使う。
- LangSmithを含む具体的なtool画面・APIは公開時点のもの。Langfuseへ移植するときは現行公式資料で確認する。

# 実践・原稿への適用

- ch01/ch02: 「先に評価の物差しを作る」導入とcold startの説明。
- ch06: 人手評価をjudgeの参照点にする前提。
- ch09: 本番の失敗をDatasetへ戻すloop。具体例は `JP-LAYERX-DATASET-001` で補強する。

# 図・画像候補

- 記事の評価loopやevaluator分類は構造理解に使えるが、画像の転載可否は未確認。概念だけを抽出し、本リポジトリの工程に合わせて再作図する。
- 元記事中の引用図は権利元が別の場合があるため、画像を保存・転載せず原典へ戻る。

# 原典

- URL: https://zenn.dev/seya/articles/ba06e37d226182
- 取得日: 2026-07-25
- 公開日: 2024-04-22
- Material manifest: `research/sources/materials/JP-SEYA-EVAL-001/manifest.json`

# 未解決の問い

- このrepoの各Journeyで、cold start・探索・運用のどの段階を実験として再現するか。
