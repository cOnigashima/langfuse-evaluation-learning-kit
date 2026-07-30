---
source_id: LF-EVAL-007
title: "User Feedback"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-29
topics: [user-feedback, scores, online-evaluation]
---

# 30秒要約

本番ユーザーからのフィードバックを **Score として Trace に紐付けて**収集する仕組み。明示的（thumbs up/down・星・コメント）と暗黙的（読了時間・コピー・リトライ等の行動）の2種。フロントエンドからは Browser SDK（public key のみ）、バックエンドからは各言語 SDK の score 作成メソッドで送る。

# この資料が答える問い

- ユーザーの「この回答は納得いかない」をどうデータにするか
- フロントエンドから直接送ってよいのか（鍵の扱い）
- 集めたフィードバックをその後どう使うか

# 重要な主張

- `[SOURCE]` フィードバックは Langfuse の **scores システムの中で**動く（専用の別モデルではない）。 `source_id: LF-EVAL-007`
- `[SOURCE]` 明示的フィードバックは**シグナルが明確だが回収率が低く、不満なユーザーほど答えやすい**偏りがある。暗黙的フィードバックは量が取れるが解釈が要る。 `source_id: LF-EVAL-007`
- `[SOURCE]` Browser SDK は **public key のみを要求**する。「secret key をフロントエンドに露出させない」ことが明記されている。 `source_id: LF-EVAL-007`
- `[SOURCE]` Score 値でのフィルタ（例: `user-feedback < 1`）で低評価 Trace を絞り、**Annotation Queue に積んで構造化されたレビューへ回せる**。 `source_id: LF-EVAL-007`

# 本書への含意

- **04章 §7（参照点のもう一つの源）の根拠。** 本番の異議申し立ては「人が本気で見た・間違っている可能性が高い」ケースだけが集まる理想のアノテーション源。`user-feedback < 1` → Annotation Queue という導線が公式に描かれている
- **06章の `raw` の出所**として接続（04では実装しない。道筋のみ）
- フィードバックも Score である以上、`source` や Config の設計論（04章・付録）がそのまま適用される

# 制約・変更されやすい点

- 回収率の低さと否定的バイアス（明示的）/ シグナルの曖昧さ（暗黙的）は設計で補う必要がある
- Browser SDK の API 表面は変わりやすい

# 原典

- URL: https://langfuse.com/docs/observability/features/user-feedback
- 取得日: 2026-07-29（本文を取得して確認）
- 関連: `LF-EVAL-005`（Annotation Queue）/ `LF-SCORE-002`

# 未解決の問い

- 暗黙的フィードバックの具体的な送信実装（イベント→Score 変換の置き場）は本書の範囲外。商業書 backlog 候補
