---
source_id: COURSE-HF-AGENT-EVAL-001
title: "AI Agent Observability & Evaluation"
kind: course
status: reviewed
last_verified_at: 2026-07-24
topics: [agents, observability, evaluation, llm-as-a-judge]
---

# 30秒要約

agentをOpenTelemetryでinstrumentし、token cost、latency、error traceを観測しながら、user feedback、LLM-as-a-Judge、offline benchmarkで評価するHugging Face Agents Courseの実践unit。agent評価を単一scoreではなくexecution traceと組み合わせて学べる。

# この資料が答える問い

- agentでは何をTraceとして観測するか
- cost、latency、errorとqualityをどう同時に見るか
- real-time feedbackとoffline benchmarkをどう使い分けるか
- OpenTelemetryを使ったhands-onをどこで学ぶか

# 重要な主張

- [COURSE] agent observabilityの対象としてtoken usage、latency、error tracesを挙げている。 `source_id: COURSE-HF-AGENT-EVAL-001`
- [COURSE] live evaluationとしてuser feedbackとLLM-as-a-Judge、offline analysisとしてbenchmark datasetを扱う。 `source_id: COURSE-HF-AGENT-EVAL-001`
- [COURSE] OpenTelemetryとsmolagentsを使う実践学習経路を提供する。 `source_id: COURSE-HF-AGENT-EVAL-001`

# 制約・変更されやすい点

- courseのtool versionとcodeは更新されるため、実行時にrepositoryと依存versionを固定する。
- Langfuse固有の仕様根拠ではない。比較・hands-on用に使う。

# 実践・原稿への適用

- agent/multi-turn評価章の外部hands-on
- Langfuse workshopとのobservability設計比較
- cost・latency・error・qualityを同じtraceで見る実験

# 原典

- URL: https://huggingface.co/learn/agents-course/bonus-unit2/introduction
- 取得日: 2026-07-24
- 発見元: `LF-LIBRARY-001`
- Manifest: `research/sources/materials/COURSE-HF-AGENT-EVAL-001/manifest.json`

# 未解決の問い

- Course repositoryのlicenseと具体的なcode pathを確認する。
- Langfuse integrationへ置き換えた場合の差分を実測する。
