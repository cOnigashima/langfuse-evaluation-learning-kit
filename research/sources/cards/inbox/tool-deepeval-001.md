---
source_id: TOOL-DEEPEVAL-001
title: "DeepEval — The LLM Evaluation Framework"
kind: oss-tool
status: to-review
last_verified_at: 2026-07-31
topics: [llm-as-a-judge, evaluation-framework, g-eval, metrics]
note: "2026-07-31 に Cowork が一次ソース（GitHub・公式 docs・PyPI）を Web で確認して起草。TOOL- は新規プレフィックス提案（既存 registry に OSS ツールの枠が無い）。ID/kind の確定は著者。"
---

# 30秒要約

Confident AI が開発する評価専用 OSS フレームワーク（Apache-2.0）。「Pytest for LLMs」を標榜し、事前定義メトリクスの大半が LLM-as-a-judge ベース。G-Eval（自然言語で評価基準を書くカスタム judge メトリクス）を看板機能に、RAG・エージェント・マルチターン・安全性・マルチモーダルまでカバーする。2023-08 初リリース、2026-07 時点でも高頻度でリリースが続く活発なプロジェクト。

# この資料が答える問い

- Judge の実装を自作せずフレームワークに乗せる選択肢はどの程度成熟しているか
- G-Eval 系のカスタムメトリクスは実務ツールとしてどう提供されているか

# 重要な主張

- `[SOURCE]` 公式 docs は「50+ SOTA, ready-to-use metrics」と記載（GitHub README 側は「30+」表記で数字に揺れあり）。 `source_id: TOOL-DEEPEVAL-001`
- `[SOURCE]` G-Eval の実装を含む（deepeval/metrics/g_eval/）。 `source_id: TOOL-DEEPEVAL-001`
- `[SOURCE]` 2026-07-31 時点で PyPI v4.1.5（同日リリース）。直近2週間で5リリース。Stars 15.4k。 `source_id: TOOL-DEEPEVAL-001`

# 制約・変更されやすい点

- フレームワーク自体の論文は無い（学術的根拠は各メトリクスの原論文側にある。G-Eval は arXiv:2303.16634）
- Confident AI のクラウドプラットフォームと統合されており、docs の導線は商用側へ誘導が強い
- バージョンの動きが速く、API・メトリクス数の記述はすぐ古くなる（本書で数字を書くなら確認日を必ず添える）

# 実践・原稿への適用

- 07章「この分野は動いている」節の深掘り先（評価専用フレームワークの代表例として1行）
- 本書は Langfuse + 自作 Judge の最小構成で通す方針のため、DeepEval は「その先の選択肢」として置く。乗り換え比較はスコープ外

# 原典

- URL: https://github.com/confident-ai/deepeval
- Docs: https://deepeval.com/docs
- 取得日: 2026-07-31

# 未解決の問い

- 「50+」と「30+」の表記揺れの実数（本書で言及するなら「数十」とぼかすか、数え直すか）
