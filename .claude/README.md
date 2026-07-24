# Claude Code setup

このディレクトリは、Claude Code を「大量の原稿を自動生成する道具」ではなく、調査・実験・査読を反復する作業環境として使うためのプロジェクト設定です。

## 同梱物

- `settings.json`: project-scoped Hooks
- `skills/*/SKILL.md`: `/ingest-source` などの再利用可能なワークフロー
- `agents/*.md`: read-only researcher / reviewer と、ローカル検証 agent
- `hooks/*.mjs`: 秘密ファイル・破壊的コマンドの軽い guard、format、compaction 後の文脈再注入

Claude Code はプロジェクトルートの `CLAUDE.md` も読みます。

## 最初に確認する

```text
/doctor
/hooks
What skills are available?
```

Project Skills と Hooks は、リポジトリを信頼した後に有効になります。中身を確認せず、見知らぬリポジトリの `.claude/` を信用しないでください。

## Skills

| Command | Use |
|---|---|
| `/ingest-source <URL>` | registry、Source card、Source ID別materialsへ正規化 |
| `/research-topic <slug>` | 問い、Claim、Concept、Relation、欠落を整理 |
| `/build-learning-packet <slug>` | topic packetと記事用Context Packを生成・点検 |
| `/write-zenn-chapter <path-or-slug>` | source と実測を根拠に章を執筆 |
| `/review-zenn-chapter <path>` | 書き換えずに、事実・実践・AI臭さを査読 |
| `/run-grading-lab [definition]` | ローカル実験を再現し、代表的失敗を分析 |
| `/record-experiment <id>` | 条件・結果・判断を report と decision に記録 |
| `/audit-evidence <path>` | 主張と source / measured evidence の対応を監査 |

`/write-zenn-chapter` を最初に使うのではなく、通常は次の順です。

```text
/ingest-source
/research-topic
/build-learning-packet
/run-grading-lab
/write-zenn-chapter
/review-zenn-chapter
/audit-evidence
```

## Subagents

- `source-researcher`: Web と repository を読むが、ファイルを変更しない
- `chapter-reviewer`: 原稿を査読するが、勝手に全面改稿しない
- `lab-verifier`: ローカル command を実行して再現性を確認
- `evidence-auditor`: source fit と freshness を確認

例:

```text
Use the source-researcher agent to find primary sources for Langfuse Annotation Queues.
Use the chapter-reviewer agent to review books/langfuse-evaluation-notes/04-scores.md.
```

## Hooks

### PreToolUse: Bash

次のような破壊的操作を block します。

- `git reset --hard`
- `git clean -fd`
- force push
- 広範囲の `rm -rf`
- `curl | sh`
- `.env` や private Dataset の shell 読み出し

### PreToolUse: Edit / Write

`.env`、`.git/`、`datasets/raw/private/` への変更をblockします。Source ID配下の `private/` と旧 `research/raw/` は、Source Skillがローカル研究素材を扱えるよう許可しますが、Git管理外です。

### PostToolUse: Edit / Write

ローカルに Prettier がインストールされている場合だけ、対象ファイルを format します。`npx` で勝手にダウンロードしません。

### SessionStart

compaction や再開後にも、source hierarchy、Source materialの公開境界、Context Pack優先、実測の捏造禁止、現在のGit差分を短く文脈へ戻します。

## Guard の限界

Hooks は補助であり、秘密管理や OS sandbox の代替ではありません。正規表現を回避する command、別ツール、外部プロセスまですべて防ぐものではありません。Claude Code の permission 設定、Git review、バックアップ、秘密情報の分離も使います。

## Local override

個人環境の許可や model 設定は `.claude/settings.local.json` へ置けます。このファイルは Git 管理外です。API キーを project settings へ書かないでください。
