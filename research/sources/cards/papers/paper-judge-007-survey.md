---
source_id: PAPER-JUDGE-007
title: "A Survey on LLM-as-a-Judge"
kind: paper
status: reviewed
last_verified_at: 2026-07-25
topics: [llm-as-a-judge, survey, reliability, bias, meta-evaluation]
---

# 30秒要約

LLM-as-a-Judgeの定義、設計、改善、human agreement、bias、adversarial robustness、meta-evaluationを一つの枠組みに整理したSurvey。v6では複数judgeの比較実験も含み、ch07で「何を試し、何を疑うか」を決める中核の研究地図として使える。

# この資料が答える問い

- judge pipelineをどの構成要素に分けて設計できるか
- judgeの信頼性を損なう要因と改善策には何があるか
- judge自体をどう比較・meta-evaluateするか

# 重要な主張

- `[SOURCE]` Surveyはjudge pipelineをin-context/prompt format、model selection、post-processing、evaluation pipelineなどの構成要素で整理する。 `source_id: PAPER-JUDGE-007`
- `[SOURCE]` human agreement、複数種類のbias、adversarial robustness、meta-evaluationを、judge導入後に別々に検証すべき論点として整理する。 `source_id: PAPER-JUDGE-007`
- `[SOURCE]` 著者らの比較実験では、より強いjudge、候補順の入れ替え、複数回判定の多数決が一部biasの緩和に寄与した一方、人間との整合は未解決だと報告する。 `source_id: PAPER-JUDGE-007`

# 制約・変更されやすい点

- arXiv preprintのSurveyであり、整理は学界の唯一の合意ではない。
- 比較実験のDataset、model version、prompt条件に依存するため、改善策を万能な結論として扱わない。
- 初版は2024-11-23、確認した版はv6（2025-10-19）。

# 実践・原稿への適用

- ch07の中核map。最小再現はposition swapping、multi-run aggregation、人手labelとのagreement。
- `JP-TSURUBEE-JUDGE-001` と `JP-AISHIFT-BIAS-001` は日本語の入口、本Sourceは根拠と一次論文探索の起点。
- LLMEval² 2,553件、EVALBIASBENCH 80件という論文内比較のDataset構成は、自作labのsample sizeを考える比較材料にする。

# 図・画像候補

- Figure 2: evaluation pipelineの全体像。
- Figure 8: quick practiceの要約。
- Figure 13: meta-evaluation pipeline。
- Table 1: benchmark一覧。arXivページのlicense表示はCC0だが、採用時はfigure captionと第三者素材の有無を確認し、可能ならrepo用に再作図する。

# 原典

- URL: https://arxiv.org/abs/2411.15594
- 取得日: 2026-07-25
- 確認版: v6（2025-10-19）
- Material manifest: `research/sources/materials/PAPER-JUDGE-007/manifest.json`

# 未解決の問い

- Figure 8のpracticeをこのrepoのどのlabで一つずつ検証するか。
- 個別biasの主張は、原稿化前にSurveyから元論文へ降りて確認する。
