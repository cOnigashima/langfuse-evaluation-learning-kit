---
source_id: CLAUDE-CODE-002
title: "Extend Claude with skills"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [claude-code, skills]
---

# 30秒要約

Claude Code の project skill は `.claude/skills/<name>/SKILL.md` に置き、必要時だけ本文をロードできる。

# この資料が答える問い

- 反復する調査・執筆手順をどうパッケージ化するか

# 重要な主張

- [OFFICIAL] Skill は YAML frontmatter と Markdown 手順で構成される。 `source_id: CLAUDE-CODE-002`
- [OFFICIAL] 直接 `/skill-name` で呼ぶか、description に基づいて自動選択される。 `source_id: CLAUDE-CODE-002`

# 制約・変更されやすい点

- Claude Code の version で機能差があるため、実行環境で `/doctor` と version を確認する。

# 実践ケースへの適用

- このリポジトリの .claude/skills 設計

# 原典

- URL: https://code.claude.com/docs/en/skills
- 取得日: 2026-07-24

# 未解決の問い

- 実機または追加資料で確認すべき点を、このカードへ追記する。
