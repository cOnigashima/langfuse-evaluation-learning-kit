---
source_id: JP-GAUDIY-JUDGE-001
title: "自動化するLLMシステムの品質管理: LLM-as-a-judge の作り方"
kind: practical-blog
status: reviewed
last_verified_at: 2026-07-25
topics: [llm-as-a-judge, code-evaluators, evaluator-validation, datasets]
---

# 30秒要約

決定論的に判定できる項目はcode evaluatorへ、意味判断が必要な項目はLLM judgeへ分け、さらにjudge自体を人手正解付きDatasetで評価するところまでコードでつないだ実務記事。judgeを作って終わりにせず、evaluatorのevaluatorを持つ設計が特に有用。

# この資料が答える問い

- code evaluatorとLLM judgeをどう分担するか
- judge promptのscoreとreasonをどう扱うか
- judge自体の妥当性をどう検証するか

# 重要な主張

- `[SOURCE]` 言語判定のような決定論的処理と、文脈依存の品質判断を同じevaluatorへ押し込まず分離している。 `source_id: JP-GAUDIY-JUDGE-001`
- `[SOURCE]` judgeにscoreだけでなくreasonも返させ、誤判定の調査可能性を残す実装を示す。 `source_id: JP-GAUDIY-JUDGE-001`
- `[SOURCE]` 人手ラベル付きDatasetでjudgeを採点する構成を示し、few-shot例と評価Datasetの重複を避けるよう注意している。 `source_id: JP-GAUDIY-JUDGE-001`

# 制約・変更されやすい点

- 実装はLangSmith中心で、APIや型をLangfuseの現行SDKへそのまま移せない。
- 記事のコードと著者の実測は有用な実務例だが、特定Datasetでの結果を一般性能として扱わない。

# 実践・原稿への適用

- ch04: まずcodeで判定できるものを切り出す判断。
- ch07: judgeの出力理由、誤判定分析、meta-evaluation。
- ch09: Dataset上でevaluatorを再実行するexperiment構成。

# 図・画像候補

- 「対象出力 → evaluator → evaluatorの評価」という二段構造は再作図価値が高い。
- 記事のスクリーンショットは転載せず、Langfuseで同じ構造を再実装した画面を自前で撮る。

# 原典

- URL: https://techblog.gaudiy.com/entry/2024/10/22/105609
- 取得日: 2026-07-25
- 公開日: 2024-10-22
- Material manifest: `research/sources/materials/JP-GAUDIY-JUDGE-001/manifest.json`

# 未解決の問い

- Langfuseでjudge自体のaccuracy・agreementをexperiment runとして比較する最小実装。
