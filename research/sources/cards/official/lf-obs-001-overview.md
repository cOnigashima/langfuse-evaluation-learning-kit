---
source_id: LF-OBS-001
title: "LLM Observability & Application Tracing"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [tracing, observability]
---

# 30秒要約

LLM アプリケーションの実行を Trace と Observation として記録し、入出力、レイテンシ、コスト、エラー、メタデータを調査する Observability の入口。

# この資料が答える問い

- なぜ最終出力だけでなく実行経路を残すのか
- Langfuse の Observability でどの情報を調査できるか

# 重要な主張

- [OFFICIAL] Trace は一回の処理全体をまとめ、内部の生成や処理を Observation として表現する。 `source_id: LF-OBS-001`
- [OFFICIAL] 評価結果だけでなく、品質問題の原因に近い実行情報を調査するために Observability を使う。 `source_id: LF-OBS-001`

# 制約・変更されやすい点

- UI の項目名、フィルター、集計機能は更新される。

# 実践・原稿への適用

- 採点一件を Trace、LLM 呼び出しと parse を Observation に分ける設計

# 原典

- URL: https://langfuse.com/docs/observability/overview
- 取得日: 2026-07-24
