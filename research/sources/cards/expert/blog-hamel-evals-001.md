---
source_id: BLOG-HAMEL-EVALS-001
title: "Your AI Product Needs Evals"
kind: expert-blog
status: reviewed
last_verified_at: 2026-07-24
topics: [why-evaluation, evaluation-system, tracing, rag]
---

# 30秒要約

実際のAI製品を改善するために、評価・デバッグ・変更を一つの反復ループとして説明する実務記事。unit test、human/model evaluation、A/B testを段階として示し、Trace観察、RAG、データ合成、fine-tuningまでつなぐ。

# この資料が答える問い

- なぜprompt改善だけでは製品品質が頭打ちになるのか
- 最小の評価システムをどこから始めるか
- unit test、human/model eval、A/B testをどう使い分けるか
- Trace、評価データ、改善作業をどう循環させるか

# 重要な主張

- [EXPERT] AI製品の改善には、品質評価、問題のdebug、system behaviorの変更を反復できる仕組みが必要だと著者は論じる。 `source_id: BLOG-HAMEL-EVALS-001`
- [EXPERT] 評価をunit test、human/model evaluation、A/B testingの段階として説明している。 `source_id: BLOG-HAMEL-EVALS-001`
- [CASE] 実務ケースを通じて、vibe checkだけではtask横断の品質を把握しづらい問題を示している。 `source_id: BLOG-HAMEL-EVALS-001`

# 制約・変更されやすい点

- 著者の実務経験と判断を中心とした記事であり、普遍的な研究結論ではない。
- 紹介されるtoolやmodelのcurrent behaviorは公式Docsで再確認する。

# 実践・原稿への適用

- 「なぜ評価が必要か」の抽象論を具体的な改善ループへ落とす
- LangfuseのTrace、Dataset、Experiment、Scoreを製品改善へ接続する説明
- 小さく始めて成熟度を上げる実践章の骨格

# 原典

- URL: https://hamel.dev/blog/posts/evals/
- 取得日: 2026-07-24
- 発見元: `LF-LIBRARY-001`
- Manifest: `research/sources/materials/BLOG-HAMEL-EVALS-001/manifest.json`

# 未解決の問い

- 記事の三段階をLangfuse上の具体的な操作と実測へ対応付ける。
