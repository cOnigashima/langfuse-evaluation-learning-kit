---
source_id: CLAUDE-CODE-005
title: "Claude Code settings"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [claude-code, settings, permissions]
---

# 30秒要約

user、project、local、managed scope の設定優先順位と、`.claude/settings.json` の役割を説明する公式資料。共有 Hooks と個人の秘密・許可を分ける根拠になる。

# この資料が答える問い

- project settings と local settings をどこに置くか
- team 共有する設定と個人設定をどう分離するか

# 重要な主張

- [OFFICIAL] Project settings は repository の `.claude/settings.json`、個人の project override は `.claude/settings.local.json` に置く。 `source_id: CLAUDE-CODE-005`
- [OFFICIAL] local settings は project/user setting より高い優先度を持ち、秘密や個人許可は共有設定へ書かない。 `source_id: CLAUDE-CODE-005`

# 制約・変更されやすい点

- setting keys と permission syntax は更新される。最小設定に留める。

# 実践・原稿への適用

- shared Hooks と gitignored local override

# 原典

- URL: https://code.claude.com/docs/en/settings
- 取得日: 2026-07-24
