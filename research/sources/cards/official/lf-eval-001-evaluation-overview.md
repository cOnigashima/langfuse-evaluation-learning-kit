---
source_id: LF-EVAL-001
title: "Evaluation Overview"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [evaluation, overview, online-evaluation, offline-evaluation]
---

# 30秒要約

Langfuse の Eval は「LLM アプリの挙動を、推測ではなくデータで繰り返しチェックする」仕組み。出荷前に回帰を捕まえるのが目的。評価は online（本番 Trace をリアルタイム採点）と offline（デプロイ前に Dataset で試す）の2場面に分かれ、唯一の万能スコアを1個決めるのではなく複数の方法を組み合わせる。

# この資料が答える問い

- そもそも「評価する」とは何をすることか
- online と offline はどう違い、それぞれ何のためにあるか
- Langfuse が用意している評価方法にはどんな種類があるか

# 重要な主張 `source_id: LF-EVAL-001`

- `[OFFICIAL]` 定義: "Evals give you a repeatable check of your LLM application's behavior. You replace guesswork with data, and catch regressions before you ship."（推測をデータに置き換え、出荷前に回帰を捕まえる）
- `[OFFICIAL]` Online = 本番 Trace をリアルタイムに採点。監視ダッシュボード、LLM-as-a-Judge、ユーザーフィードバックを含む。
- `[OFFICIAL]` Offline = デプロイ前。Dataset を作り Experiment を回し、prompt / model / code の変種を横並び比較する。
- `[OFFICIAL]` 評価方法の一覧: Annotation Queue / Scores via UI、User Feedback、Text Scores、Score Configs、Datasets、Experiments（UI/SDK/CI-CD）、Code Evaluators、LLM-as-a-Judge、Score Analytics。
- `[OFFICIAL]` まず Core Concepts を読み、evaluator / score / dataset / experiment の相互関係を掴んでから個別機能へ進むよう案内している。

# 制約・変更されやすい点

- `[TODO-VERIFY]` Getting Started の機能一覧・呼称は UI 改定で変わりうる。公開前に再確認。

# 実践・原稿への適用

- 01章「評価が必要な理由」の骨子（推測→データ、回帰を捕まえる）に直結。
- online/offline の2場面は、本の背骨（一周の循環）の導入として使う。

# 原典

- URL: https://langfuse.com/docs/evaluation/overview
- 取得日: 2026-07-24 / 確認日: 2026-07-24

# 未解決の問い

- online の「リアルタイム採点」は具体的にどのオブジェクトへ Score が付くか（03〜05章で実機確認）。
