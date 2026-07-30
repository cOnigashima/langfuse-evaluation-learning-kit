---
source_id: JP-PHARMAX-JUDGE-001
title: "LLMによるLLMの評価（LLM as a judge）の精度改善のためのプロンプトエンジニアリング"
kind: practical-blog
status: reviewed
last_verified_at: 2026-07-25
topics: [llm-as-a-judge, prompt-engineering, rubric, few-shot]
---

# 30秒要約

PharmaXでの改善経験から、judge promptを一観点ずつに分け、OK/NG境界、positive/negative few-shot、理由や計算過程を明示させる実務的な工夫をまとめた記事。定量結果は公開されていないため、best practiceではなく検証候補の仮説として扱う。

# この資料が答える問い

- judge promptの曖昧さをどう減らすか
- 誤判定を調査しやすい出力形式をどう作るか
- few-shot例をどう選ぶか

# 重要な主張

- `[SOURCE]` 一つのevaluatorに複数観点を詰めず、一観点ずつ分ける方法を提案する。 `source_id: JP-PHARMAX-JUDGE-001`
- `[SOURCE]` OK/NGの境界、positive/negative例、判定理由をpromptへ入れる改善案を示す。 `source_id: JP-PHARMAX-JUDGE-001`
- `[SOURCE]` 著者は社内実験で精度改善があったと述べるが、Dataset、件数、数値は公開していない。 `source_id: JP-PHARMAX-JUDGE-001`

# 制約・変更されやすい点

- 実務経験に基づく二次資料。改善効果を外部事実として断定できない。
- evaluator分割やreason出力はcost・latencyを増やすため、offline/onlineの用途を分ける必要がある。

# 実践・原稿への適用

- ch07で同じhuman labelに対し、複合rubricと一観点rubricをA/B比較する。
- reasonは採点結果そのものではなく、誤判定の分類とprompt修正のdiagnosticに使う。

# 図・画像候補

- 画像を使うより、「複合evaluator → 単一観点evaluator群」のbefore/afterをrepo用に再作図する。
- prompt全文は転載せず、構造だけを抽出して架空Datasetで再実装する。

# 原典

- URL: https://zenn.dev/pharmax/articles/0be099ec150e45
- 取得日: 2026-07-25
- 公開日: 2024-06-11 / 更新日: 2025-02-17
- Material manifest: `research/sources/materials/JP-PHARMAX-JUDGE-001/manifest.json`

# 未解決の問い

- 一観点化のaccuracy改善と、cost・latency増加のtrade-offをどう記録するか。
