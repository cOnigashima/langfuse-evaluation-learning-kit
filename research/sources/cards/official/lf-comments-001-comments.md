---
source_id: LF-COMMENTS-001
title: "Comments"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-29
topics: [comments, collaboration, annotation]
---

# 30秒要約

Trace / Observation / Session / Prompt の4種のオブジェクトに付けられる**チーム内の議論用コメント**。UI（サイドドロワー）と API（GET/POST `/api/public/comments`）の両方から作成できる。Markdown・@メンション（メール通知）・絵文字リアクション対応。**Score とは別物**で、評価データではなくコラボレーションの道具。

# この資料が答える問い

- 「これはおかしい」というメモを、Score にする前の段階でどこに残すか
- コメントは何に付けられて、誰が消せるか
- 元データが変わったらコメントはどうなるか

# 重要な主張

- `[SOURCE]` 付け先は **Traces / Observations / Sessions / Prompts の4種**。 `source_id: LF-COMMENTS-001`
- `[SOURCE]` API は `GET /api/public/comments` / `GET /api/public/comments/{commentId}` / `POST /api/public/comments` の3本。 `source_id: LF-COMMENTS-001`
- `[SOURCE]` 削除は**本人のみ**（他人のコメントは project admin 権限が必要）。 `source_id: LF-COMMENTS-001`
- `[SOURCE]` テキスト選択に対するアンカー付きコメントがある（JSON Beta view）。**元データが変わるとコメントは「detached」になる**。 `source_id: LF-COMMENTS-001`

# 本書への含意

- **03章の「目視の気づきが残らない」問題への公式の第一回答はここ**だが、04章の主題（判断を **Score という集計可能な器**に残す）とは役割が違う。コメントは議論・引き継ぎ用で、**集計に乗らない**——TEXT Score とコメントの違いも「まだ分類できない観察」の置き場の選択として04章の脚注候補
- Score の `comment` フィールド（判定理由の往復・実測済み）とオブジェクトへの Comments 機能は**別物**。用語が衝突するので本文で書き分けに注意

# 制約・変更されやすい点

- メンション・リアクション・テキストアンカー等の UI 機能は変わりやすい
- detached の発生条件の詳細は未確認

# 原典

- URL: https://langfuse.com/docs/observability/features/comments
- 取得日: 2026-07-29（本文を取得して確認）
- 関連: `LF-SCORE-001` / `LF-EVAL-005`

# 未解決の問い

- 自前ホスト OSS v3 でメール通知（@メンション）が動くか `[TODO-VERIFY]`
