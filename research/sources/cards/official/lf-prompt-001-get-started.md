---
source_id: LF-PROMPT-001
title: "Get Started with Prompt Management"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [prompt-management, typescript]
---

# 30秒要約

Prompt を Langfuse へ保存し、version と label で管理し、SDK から取得・compile する入口。

# この資料が答える問い

- ハードコード prompt をどう移行するか
- production label をどう使うか

# 重要な主張

- [OFFICIAL] 同名 Prompt を作成すると新しい version になる。 `source_id: LF-PROMPT-001`
- [OFFICIAL] JS/TS は @langfuse/client から Prompt を作成・取得できる。 `source_id: LF-PROMPT-001`

# 制約・変更されやすい点

- Prompt type は後から変えられない点、cache/fallback、label 運用を実機確認する。

# 実践ケースへの適用

- 将来の Prompt Management 章
- grading/v001 から Langfuse へ移す実験

# 原典

- URL: https://langfuse.com/docs/prompt-management/get-started
- 取得日: 2026-07-24

# 未解決の問い

- 実機または追加資料で確認すべき点を、このカードへ追記する。
