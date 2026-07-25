---
source_id: LF-CHANGELOG-001
title: "Evaluate Individual Operations: Faster, More Precise LLM-as-a-Judge"
kind: official-changelog
status: reviewed
last_verified_at: 2026-07-25
topics: [llm-as-a-judge, observation, score, online-evaluation]
---

# 30秒要約

2026-02-13 のリリース。**LLM-as-a-Judge を Trace 全体ではなく個別の Observation に対して実行できるようになった**。それ以前は Trace 単位でしか評価できなかった。Score は trace tree 内の特定 Observation に紐づく。

# この資料が答える問い

- Judge は何を評価対象にできるのか（Trace / Observation / Experiment）
- 本書の入れ子構造（採点LLMの1呼び出しだけを Judge が評価する）は Langfuse で素直に実装できるのか
- 必要な SDK バージョンは

# 重要な主張

- `[OFFICIAL]` 評価対象を **Live Observations** に設定でき、`type` / `name` / `metadata` でフィルタできる。例: `type = "GENERATION" AND name = "final-response"`。
- `[OFFICIAL]` **compositional evaluation** が可能。1つの Trace 内で、LLM出力にはtoxicity、retrievalにはrelevance、というように**別々の評価器を同時に走らせられる**。
- `[OFFICIAL]` 評価量とコストを絞れる（対象を絞る／sampling percentage を設定する）。
- `[OFFICIAL]` 実行はingest時に非同期キュー処理。
- `[OFFICIAL]` 要件: **Python SDK v3+ または JS/TS SDK v4+（いずれもOTelベース）**。trace属性でのフィルタには `propagate_attributes()` が必要。
- `[OFFICIAL]` 既存の trace-level evaluator はそのまま動く。移行ガイドあり。

# 本書への影響（重要）

**本書の設計と非常に相性が良い。** 本書の構造は「`grade_submission` が Trace、`grade_answer` が Generation」（ch03）で、Judge が評価すべきは**個々の採点（Generation）であって提出全体ではない**。この機能はまさにそれを直接サポートする。

- **07章**: Judge の評価対象を `grade_answer` Generation に絞る設定が素直に書ける。「Trace全体を投げて何を評価しているのか曖昧」という説明の濁りを回避できる。
- **02章の二層図**: 層2（Judge）が層1のどこを見ているのかを、機能上の裏づけ付きで描ける。
- `[MEASURED]` 待ち: 実際のUI操作（Evaluation → LLM-as-a-Judge → Set up Evaluator → "Live Observations"）は未確認。

# 制約・変更されやすい点

- changelog であり、機能仕様は今後変わりうる。原稿化する際は docs 側（`LF-EVAL-*`）と突き合わせる。
- 本リポジトリは `@langfuse/client` **5.6.0**（OTelベースのJS SDK v5系）を使用しており、要件（JS/TS v4+）を満たす `[MEASURED]` package.json 確認済み。
- ONTOLOGY の「Score の付く先: Trace / Observation / Session / Dataset Run」という記述は元から正しいが、**Judge が Observation を直接ターゲットにできる**という点は追記が要る。

# 原典

- URL: https://langfuse.com/changelog/2026-02-13-observation-level-evals
- 取得日: 2026-07-25（本文を直接取得して確認）
- 関連: `LF-EVAL-*`（docs側）/ `LF-CHANGELOG-002`（versioned dataset experiments）

# 未解決の問い

- observation-level と trace-level を**どう使い分けるか**の指針。本書では07で1つに絞りたい。
- sampling percentage の既定値と、コストへの実際の効き `[TODO-VERIFY]`
- 日本リージョン／セルフホストでの利用可否 `[TODO-VERIFY]`
