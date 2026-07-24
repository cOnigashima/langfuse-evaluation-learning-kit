---
source_id: LF-OBS-003
title: "Langfuse SDK Overview"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [tracing, sdk, typescript]
---

# 30秒要約

Langfuse の SDK と OpenTelemetry を使った計装方法の入口。現在の JS/TS 系では、用途ごとに分かれた package と OpenTelemetry 設定を確認する必要がある。

# この資料が答える問い

- JS/TS で Trace を送るために何を初期化するか
- SDK のバージョンと package 構成をどこで確認するか

# 重要な主張

- [OFFICIAL] JavaScript/TypeScript の計装は OpenTelemetry と Langfuse の processor を組み合わせる。 `source_id: LF-OBS-003`
- [OFFICIAL] バッチ処理や CLI では、終了前に span processor / SDK を flush または shutdown する必要がある。 `source_id: LF-OBS-003`

# 制約・変更されやすい点

- SDK の major version と package 名は変わりやすい。コード掲載前に SDK リファレンスも確認する。

# 実践・原稿への適用

- `labs/grading-assistant/src/run-langfuse-experiment.ts`

# 原典

- URL: https://langfuse.com/docs/observability/sdk/overview
- 取得日: 2026-07-24
