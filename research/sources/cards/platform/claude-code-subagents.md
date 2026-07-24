---
source_id: CLAUDE-CODE-004
title: "Create custom subagents"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [claude-code, subagents, harness]
---

# 30秒要約

特定の役割、system prompt、tool allowlist を持つ Claude Code subagent を project 内に定義する方法。調査、査読、ローカル検証を分離するために使う。

# この資料が答える問い

- project-scoped subagent をどこに置くか
- read-only reviewer と command 実行 agent をどう分けるか

# 重要な主張

- [OFFICIAL] Project subagent は `.claude/agents/` の Markdown と YAML frontmatter で定義し、version control で共有できる。 `source_id: CLAUDE-CODE-004`
- [OFFICIAL] `tools` を allowlist として使い、agent が利用できる tool を絞れる。 `source_id: CLAUDE-CODE-004`

# 制約・変更されやすい点

- tool 名や agent loading behavior は CLI version で変わり得る。

# 実践・原稿への適用

- `source-researcher`、`chapter-reviewer`、`lab-verifier`、`evidence-auditor`

# 原典

- URL: https://code.claude.com/docs/en/sub-agents
- 取得日: 2026-07-24
