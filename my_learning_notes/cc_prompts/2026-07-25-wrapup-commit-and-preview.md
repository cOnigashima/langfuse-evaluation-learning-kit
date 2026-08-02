# Claude Code 作業指示: 2026-07-25 のセッション成果をコミットし、Zenn 表示を確認する

- 日付: 2026-07-25
- 前提: Cowork セッション2で ch01 を8フェーズ一周した。引き継ぎは `my_learning_notes/handoffs/2026-07-25-ch01-loop.md`（旧 `HANDOFF-2026-07-25-session2.md`。2026-07-25 に handoffs/ へ整理）
- 未コミット差分: 59件（2日分。設計セッションの成果も未コミットで残っていた）
- ブランチ: `main`

## 0. 先に確認すること

**`.git/index.lock.stale-cowork` があれば削除する。** Cowork のサンドボックスから `git status` を実行した際に作られ、権限の都合で削除できなかったものをリネームして退避してある。git の動作には影響しないが、残っていても意味がない。

```bash
rm -f .git/index.lock.stale-cowork
```

**以後、git 操作は Cowork から行わない。** サンドボックスのマウント越しでは `index.lock` を削除できず、ロックが残って手元の git を止める。

### 0-b. `.claude/agents/chapter-reviewer.md` を差し替える

Cowork からは `.claude/` へ書き込めないため、差し替え後の内容を `my_learning_notes/cc_prompts/2026-07-25-chapter-reviewer-agent.md` に置いてある。**これを `.claude/agents/chapter-reviewer.md` へ上書きコピーし、置いた側は削除する。**

```bash
cp my_learning_notes/cc_prompts/2026-07-25-chapter-reviewer-agent.md .claude/agents/chapter-reviewer.md
rm my_learning_notes/cc_prompts/2026-07-25-chapter-reviewer-agent.md
```

変更内容: 参照先の重複（`AUTHORING.md` が3回並んでいた）を修正し、journey・journal・`runs/` を参照対象に追加。そして「必ず見る観点」6項目を追記した（`[MEASURED]` の数値を1つずつ突き合わせる／journal と本文の食い違い／引用の文字レベル照合／主張の射程／source_id が本当に効いているか／`rough-draft` に author-rewrite の不足を指摘しない）。

この差し替えは commit (5) tooling に含める。

## 1. コミット前のチェック

```bash
npm run check:base
npm run zenn:check
npm run sources:check
npm run references:check
```

いずれも通っている状態で引き継いだ。warn は下記が既知で、**いずれも意図したもの**。

| warn                                                                                 | 理由                                                                                                        |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `00-preface.md` / `01-why-evaluation.md`: 内部語（`rough-draft` / `author-rewrite`） | `<!-- status: -->` コメント。公開時に外す。`published: true` にすると error で落ちる仕様（2026-07-25 追加） |
| `01` / `05` / `08`: contains unfinished marker                                       | `[TODO-VERIFY]` 等                                                                                          |
| `registry.sources[86]`: URL duplicates `BLOG-EUGENE-EVAL-001`                        | `BLOG-EUGENE-EVAL-002` が同じ URL を持つ。**未決**（統合するか URL にアンカーを付けるか）                   |

## 2. コミット計画（この順で8本）

依存の順序で並べてある。**まとめて1本にしない**（2日分・別種の変更が混ざっているため、後から追えなくなる）。

規約は `CONTRIBUTING.md` の変更種別（`research` / `lab` / `writing` / `tooling`）と、既存コミットの形式（Conventional Commits・日本語 subject）に合わせる。

### (1) リネームの反映

```
chore(notes): ADR-0004→0005 と cc_prompt のリネームを反映
```

- `my_learning_notes/decisions/ADR-0004-zero-base-restructure.md` → `ADR-0005-zero-base-restructure.md`
- `my_learning_notes/cc_prompts/2026-07-24-migration-adr-0004.md` → `2026-07-24-migration-adr-0005.md`

### (2) 全9章の journey 設計

```
docs(notes): 全9章の journey 設計を追加（ch02–ch09）
```

- `my_learning_notes/journeys/ch02.md` 〜 `ch09.md`（新規8件）
- `my_learning_notes/journeys/ch01.md`（三世代・OR複合・出典リンクを最新化）
- `my_learning_notes/assets/`（`book-cover.svg`）

**注（2026-07-25 追記）**: `ch02-nested-two-layers.svg` は ch02 セッションで差し替えられ、`ch02-ai-engineering-loop.svg` と `ch02-loop-and-layers.svg` になった。旧ファイルは `my_learning_notes/assets/_to_delete/` へ退避してある（Cowork からは削除できないため）。**`_to_delete/` ごと削除してからコミットする。** 新しい2枚は (2) ではなく ch02 セッションのコミットに含める。

### (3) 進め方と方針の更新

```
docs(notes): SCOPE/SEEDS を新設し、GUIDE・ONTOLOGY・AUTHORING・CONTEXT を更新
```

- `my_learning_notes/SCOPE.md` `SEEDS.md`（新規）
- `my_learning_notes/GUIDE.md`（三段階の進め方＋「学んだことは文書に積まず、仕組みへ落とす」＋フェーズ8の順序）
- `my_learning_notes/ONTOLOGY.md` `AUTHORING.md`（§4 執筆分担の変更＋**AI 下書きは査読とセットで成立する**）
- `my_learning_notes/runs/reviews-README.md`（保存しない査読は査読として数えない）
- `my_learning_notes/CONTEXT.md` `CLAUDE.md` `README.md`
- `my_learning_notes/HANDOFF-2026-07-24.md` `HANDOFF-2026-07-25.md` `HANDOFF-2026-07-25-session2.md`（当時のパス。現在は `handoffs/` 配下へ改名済み）
- `my_learning_notes/journal/2026-07-24-ch01.md` `2026-07-25-ch01.md`
- `my_learning_notes/cc_prompts/` 配下の新規5件

### (4) 決定

```
docs(decisions): ADR-0008 読者向けリポジトリを別に切り出す（二重管理）
```

- `my_learning_notes/decisions/ADR-0008-reader-facing-repository.md`

### (5) ツール

```
feat(tooling): zenn:check に内部語検出を追加し、chapter-reviewer の観点を強化
```

- `scripts/check-zenn.mjs`
- `.claude/agents/chapter-reviewer.md`（0-b でコピーしたもの）
- `my_learning_notes/templates/journal-chapter.md`（新規）

`check-zenn.mjs` は、本文を draft と分けない方針にしたかわりの歯止め。`published: false` の間は warn、`true` にすると error。

`templates/journal-chapter.md` と `chapter-reviewer.md` は、01を回して分かった作法を**文書に積まずに仕組みへ落とした**もの（`GUIDE.md`「学んだことは文書に積まず、仕組みへ落とす」）。

### (6) 資料

```
docs(research): registry を11件追加し、CheckList と criteria drift を原典で確認してカード化
```

- `research/sources/registry.json`（追加11件＋`PAPER-EVAL-002` / `PAPER-EVAL-004` を `reviewed` へ）
- `research/sources/cards/papers/paper-eval-002-checklist.md` `paper-eval-004-criteria-drift.md`（新規）
- `cards/inbox/paper-eval-002.md`（削除。papers/ へ昇格したもの）
- `research/sources/cards/official/` 新規5件、`cards/expert/blog-eugene-eval-001.md`（重複解消）、`cards/inbox/blog-eugene-eval-002-prompting.md`
- `research/sources/INDEX.md` `REFERENCE_LEADS.md` `official-reference-leads.json` `research/README.md`
- `scripts/build-source-index.mjs` `scripts/build-source-leads.mjs`

### (7) 原稿

```
writing(book): 「はじめに」を新設し、01 を author-rewrite まで仕上げる
```

- `books/langfuse-evaluation-notes-draft/00-preface.md`（新規）
- `books/langfuse-evaluation-notes-draft/config.yaml`（chapters 先頭に `00-preface`）
- `books/langfuse-evaluation-notes-draft/01-why-evaluation.md`（288行。全面改稿＋著者FB12件＋査読反映）
- `books/langfuse-evaluation-notes-draft/README.md`（ラベル凡例の正の所在を明記）

### (8) 実施記録

```
docs(records): ch01 の査読結果・author-rewrite マップ・失敗モードの畳み込みを記録
```

- `my_learning_notes/runs/2026-07-25-ch01-review-author-fb.md`（著者FB）
- `my_learning_notes/runs/2026-07-25-ch01-review-agents.md`（機械査読）
- `my_learning_notes/runs/2026-07-25-ch01-author-rewrite-map.md`
- `my_learning_notes/runs/2026-07-25-baseline-v2-or.md`（追記）
- `reports/learning/2026-07-25-ch01-failure-modes.md`（14個→5類型）

## 3. コミット後: Zenn の表示確認

```bash
npm run zenn:preview
```

ブラウザで確認する。**見るべき点は3つ。**

1. **`00-preface` が「はじめに」として先頭に出るか**（`config.yaml` の chapters 先頭に追加した）
2. **01 の Type 別の表**。`<br>` でセル内改行を使っている（`` `keyword-stuffing-negation`<br>`it-db-index-003` ``）。**意図どおり2行で出るか。崩れるなら列を分けるか改行をやめる**
3. 01 の `:::message` が1つだけ残っていないか（ラベル凡例は「はじめに」へ移した。01 の冒頭 message は削除済み）

崩れた箇所があれば直して、`writing(book): Zenn の表示崩れを修正` で追いコミットする。

## 4. やらないこと

- 8本を1本にまとめる
- `registry.sources[86]` の URL 重複を独断で解消する（**統合か区別かは著者の判断待ち**）
- `00-preface.md` の文言を書き換える（著者の言葉から下書きした状態。author-rewrite は著者が行う）
- 01 の non-blocking 指摘への対応（`runs/2026-07-25-ch01-review-agents.md` B節。別セッションで扱う）
