---
source_id: LF-EXP-002
title: "Experiments via SDK"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [experiments, sdk, typescript]
---

# 30秒要約

JS/TS / Python の Experiment runner で local または Langfuse-hosted Dataset を task に通し、item-level / run-level 評価を適用する。

# この資料が答える問い

- local dataset と hosted dataset の違いは何か
- runner が自動化するものは何か

# 重要な主張

- [OFFICIAL] runner は並列実行、tracing、評価、エラー分離を扱う。 `source_id: LF-EXP-002`
- [OFFICIAL] local data 実験では Trace と Score は作られるが、hosted Dataset のような Dataset Run は作られない。 `source_id: LF-EXP-002`

# 制約・変更されやすい点

- SDK は更新が速い。実装前に現行 reference を確認する。

# 実践ケースへの適用

- 第7章のコード
- labs/grading-assistant/src/run-langfuse-experiment.ts

# 原典

- URL: https://langfuse.com/docs/evaluation/experiments/experiments-via-sdk
- 取得日: 2026-07-24

# 未解決の問い

- 実機または追加資料で確認すべき点を、このカードへ追記する。
