---
source_id: JP-DXC-JUDGE-001
title: "Langfuseの自動評価機能LLM-as-a-Judgeを試してみた（LLMモデルの性能比較編）"
kind: practical-tutorial
status: reviewed
last_verified_at: 2026-07-25
topics: [langfuse, llm-as-a-judge, model-comparison, evaluation]
---

# 30秒要約

LangGraph agentのtraceへtagを付け、Langfuse UIのevaluator library、model connection、variable mappingからLLM-as-a-Judgeを実行する操作例。現行UIの導線確認には使えるが、4問・単一judge・人手照合なしのmodel比較なので、性能差の根拠には使わない。

# この資料が答える問い

- Langfuse UIでjudgeを設定・実行する基本導線は何か
- model別のtraceをどう選別するか
- 小さすぎる評価実験に何が欠けるか

# 重要な主張

- `[SOURCE]` tags、evaluator template、judge model、variable mappingを設定して対象traceへ評価を走らせる操作手順を示す。 `source_id: JP-DXC-JUDGE-001`
- `[SOURCE]` GPT-4oとGPT-4.1 nanoを4問で比較し、GPT-5 judgeによる平均値0.933と0.858を報告する。 `source_id: JP-DXC-JUDGE-001`
- `[SOURCE]` 人手label、反復実行、分散やconfidence intervalは示していない。 `source_id: JP-DXC-JUDGE-001`

# 制約・変更されやすい点

- 4問の小標本かつ単一judgeであり、model性能の一般比較には利用しない。
- 画面、evaluator名、model名は変わりやすい。操作は現行Langfuseで再確認する。

# 実践・原稿への適用

- ch07のUI補助資料。
- 「平均scoreだけで結論を出す弱い実験」のanti-exampleとして、sample size、人手参照、repeat、誤差分析を追加する演習に変換する。

# 図・画像候補

- UIは自分のlocal/hosted環境で再現撮影する。元記事画像は転載しない。
- 4問の棒グラフは作らず、各item・人手label・judge disagreementが見える表へ作り直す。

# 原典

- URL: https://zenn.dev/data_and_ai/articles/9802483ddc2510
- 取得日: 2026-07-25
- 公開日: 2025-10-23
- Material manifest: `research/sources/materials/JP-DXC-JUDGE-001/manifest.json`

# 未解決の問い

- 現行UIで同じevaluator導線が維持されているか。
