---
source_id: LF-EVAL-003
title: "LLM-as-a-Judge"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [llm-as-a-judge, online-evaluation, experiments]
---

# 30秒要約

LLM を評価者として使い、Observation、Trace、本番監視、Experiment に適用する方法と判断軸を説明する。

# この資料が答える問い

- 本番とオフラインで何を評価対象にするか
- Boolean、categorical、numeric をどう選ぶか

# 重要な主張

- [OFFICIAL] 開発時は Dataset/Experiment、本番では対象 Observation を評価するパターンが示される。 `source_id: LF-EVAL-003`
- [OFFICIAL] ルーブリックと固定された評価条件が再現性の鍵になる。 `source_id: LF-EVAL-003`

# 制約・変更されやすい点

- 人間とのキャリブレーション、bias、コスト、サンプリングを別途検討する。

# 実践ケースへの適用

- 第6章の中心資料
- 採点一致とフィードバック品質の Judge

# 原典

- URL: https://langfuse.com/docs/evaluation/evaluation-methods/llm-as-a-judge
- 取得日: 2026-07-24

# 未解決の問い

- 実機または追加資料で確認すべき点を、このカードへ追記する。
