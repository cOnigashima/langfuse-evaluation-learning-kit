---
source_id: CLAUDE-CODE-003
title: "Automate actions with hooks"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [claude-code, hooks]
---

# 30秒要約

Hooks は tool 実行前後や session lifecycle で決定論的なスクリプトを動かし、フォーマットや危険操作の防止に使える。

# この資料が答える問い

- AI の判断に任せず守るべき規則は何か

# 重要な主張

- [OFFICIAL] PreToolUse は危険な操作を block できる。 `source_id: CLAUDE-CODE-003`
- [OFFICIAL] PostToolUse は編集後の formatter 実行などに使える。 `source_id: CLAUDE-CODE-003`

# 制約・変更されやすい点

- Hooks は完全な sandbox ではない。permission system と併用する。

# 実践ケースへの適用

- .claude/settings.json と hooks scripts

# 原典

- URL: https://code.claude.com/docs/en/hooks-guide
- 取得日: 2026-07-24

# 未解決の問い

- 実機または追加資料で確認すべき点を、このカードへ追記する。
