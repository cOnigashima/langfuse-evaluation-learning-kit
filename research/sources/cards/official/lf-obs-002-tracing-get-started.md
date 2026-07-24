---
source_id: LF-OBS-002
title: "Get Started with Tracing"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [tracing, sdk, quickstart]
---

# 30秒要約

最初の Trace を送るための公式クイックスタート。現行 JS/TS SDK が OpenTelemetry ベースで、Cloud Japan の base URL も案内されている。

# この資料が答える問い

- JS/TS で最初の Trace をどう送るか
- 短命プロセスで flush/shutdown が必要か

# 重要な主張

- [OFFICIAL] JS/TS のカスタム tracing では @langfuse/tracing、@langfuse/otel、@opentelemetry/sdk-node を使う。 `source_id: LF-OBS-002`
- [OFFICIAL] 短命 CLI は終了前に span processor を shutdown して送信を完了させる。 `source_id: LF-OBS-002`

# 制約・変更されやすい点

- import 順と OpenTelemetry 初期化は実機で確認する。パッケージは更新が速い。

# 実践ケースへの適用

- 第3章のハンズオン
- labs/grading-assistant の Langfuse 実験

# 原典

- URL: https://langfuse.com/docs/observability/get-started
- 取得日: 2026-07-24

# 未解決の問い

- 実機または追加資料で確認すべき点を、このカードへ追記する。
