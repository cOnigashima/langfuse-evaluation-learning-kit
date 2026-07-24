---
source_id: BLOG-HAMEL-JUDGE-001
title: "Using LLM-as-a-Judge For Evaluation: A Complete Guide"
kind: expert-blog
status: reviewed
last_verified_at: 2026-07-24
topics: [llm-as-a-judge, datasets, error-analysis, human-evaluation]
---

# 30秒要約

domain expertの判断を集め、dataset、pass/failとcritique、Judge prompt、error analysisへ順に接続する実装寄りの長編。Judge modelそのものより、人間の判断基準を発見・記録・反復する過程に価値があるという筋が明確。

# この資料が答える問い

- Judgeを作る前に誰の判断を集めるべきか
- datasetをfeature、scenario、personaでどう多様化するか
- pass/failとcritiqueをどうJudge promptへ変換するか
- Judgeの誤りをどうerror analysisし、専門化するか

# 重要な主張

- [EXPERT] principal domain expert、diverse dataset、pass/fail＋critiqueをJudge構築より先に置くstepwise workflowを提案している。 `source_id: BLOG-HAMEL-JUDGE-001`
- [EXPERT] Judgeは一度作って終わりではなく、domain expertとの不一致とerror analysisから反復的に改善する。 `source_id: BLOG-HAMEL-JUDGE-001`
- [EXPERT] 価値の中心をJudge modelではなく、expert critiqueをproduct改善へつなぐprocessに置いている。 `source_id: BLOG-HAMEL-JUDGE-001`

# 制約・変更されやすい点

- 30件以上の実装経験に基づく著者の方法論であり、適用範囲を自分の実験で確認する必要がある。
- binary評価の推奨は出発点であり、ordinal・pairwiseが必要なtaskを否定する一次研究ではない。

# 実践・原稿への適用

- Langfuse Dataset、Annotation Queue、Judge evaluator、Experimentを一つのworkflowとして実装する
- critiqueを保存してrubric改善へ戻す実験
- 「Judgeを評価する」章の実務側の柱

# 原典

- URL: https://hamel.dev/blog/posts/llm-judge/
- 取得日: 2026-07-24
- 発見元: `LF-LIBRARY-001`
- Manifest: `research/sources/materials/BLOG-HAMEL-JUDGE-001/manifest.json`

# 未解決の問い

- 提案workflowを既存の合成datasetで再現し、採用・不採用を実測する。
- binary、Likert、pairwiseの比較は一次論文と実験で補う。
