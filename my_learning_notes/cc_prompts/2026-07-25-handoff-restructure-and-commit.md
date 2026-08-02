# Claude Code 作業指示: ch02 の成果をコミットし、handoff の置き場を整理する

<!-- planned-paths: research/sources/cards/inbox/_to_delete -->
<!-- 上の宣言は「削除済みパスへの言及」を参照チェックから外すためのもの（実行済みの手順0を指す） -->

- 日付: 2026-07-25 作成
- 実行者: **Claude Code**（Cowork からは git を触らない）
- 前提: Cowork で ch02 を8フェーズ一周した。記録は `my_learning_notes/runs/2026-07-25-ch02-review-agents.md`
- ブランチ: `main`

## 0. 先にやること

**`_to_delete/` を3つ消す。** Cowork のサンドボックスからはファイルを削除できないため、退避してある。中身は不要。

```bash
rm -rf _to_delete
rm -rf my_learning_notes/assets/_to_delete
rm -rf research/sources/cards/inbox/_to_delete   # 既に空なら無くてよい
```

| 場所                                   | 中身                                      | なぜ消してよいか                                                                      |
| -------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------- |
| `_to_delete/cards-inbox/`              | `paper-eval-001.md` / `paper-eval-003.md` | `cards/papers/` へ昇格済み。残すと `sources:check` が duplicate card で落ちる         |
| `my_learning_notes/assets/_to_delete/` | `ch02-nested-two-layers.svg`              | 図の初版。`ch02-ai-engineering-loop.svg` と `ch02-loop-and-layers.svg` に差し替え済み |

**削除後に `npm run check:base` と `npm run sources:check` が通ることを確認してから先へ進む。**

## 1. コミット前のチェック

```bash
npm run check:base
npm run zenn:check
npm run sources:check
npm run references:check
```

**`check:base` は通る状態で引き渡している。** 2026-07-25 の時点で一度落ちていたが（`cc_prompts/2026-07-26-ch03-llm-grading-a2.md` などが未作成ファイルを参照していたため）、`scripts/check-local-references.mjs` に `planned-paths` 宣言の仕組みを足して解消済み。

既知の warn は3種類。**いずれも意図したもの。**

| warn                                                                  | 理由                                                            |
| --------------------------------------------------------------------- | --------------------------------------------------------------- |
| `00` / `01` / `02` / `03`: 内部語（`rough-draft` / `author-rewrite`） | `<!-- status: -->` コメント。公開時に外す                       |
| `01` / `02` / `05` / `08`: contains unfinished marker                 | `[TODO-VERIFY]` 等                                              |
| `registry.sources[86]`: URL duplicates `BLOG-EUGENE-EVAL-001`         | **未決**（統合するか URL にアンカーを付けるか）。著者の判断待ち |

## 2. handoff の置き場を移す

**目的**: いま「次にやること」が `CONTEXT.md` と handoff の両方にあり、どちらが正か分からない。**行き先は `CONTEXT.md` に一本化し、handoff は記録に徹する。**

### 2-1. ディレクトリを作り、README を置く

`my_learning_notes/handoffs/README.md` は Cowork が作成済み。**内容を先に読むこと**（このリポジトリでの handoff の定義そのもの）。

### 2-2. 3本を移動して改名する

```bash
git mv my_learning_notes/HANDOFF-2026-07-24.md          my_learning_notes/handoffs/2026-07-24-ch01-design.md
git mv my_learning_notes/HANDOFF-2026-07-25.md          my_learning_notes/handoffs/2026-07-25-nine-chapter-design.md
git mv my_learning_notes/HANDOFF-2026-07-25-session2.md my_learning_notes/handoffs/2026-07-25-ch01-loop.md
```

**`-session2` のような通し番号は使わない。** 同じ日に2本回ったことは中身を見れば分かる。

### 2-3. 各 handoff から「次にやること」節を落とす

| ファイル                            | 落とす節                            |
| ----------------------------------- | ----------------------------------- |
| `2026-07-24-ch01-design.md`         | `## 次にやること（推奨、上から順）` |
| `2026-07-25-nine-chapter-design.md` | `## 5. 次にやること`                |
| `2026-07-25-ch01-loop.md`           | `## 5. 次にやること`                |

**落とす前に、その節の内容が `CONTEXT.md` の「次の一手」に載っているか確認する。** 載っていない項目があれば `CONTEXT.md` へ移してから落とす。**黙って消さない。**

落とした跡には1行残す:

```markdown
> 次にやることは `CONTEXT.md` の「次の一手」を見る（2026-07-25 に一本化）。
```

### 2-4. 参照を直す（4ファイル）

- `CLAUDE.md` — `HANDOFF-2026-07-25-session2.md` の記述
- `my_learning_notes/CONTEXT.md` — 2箇所
- `my_learning_notes/GUIDE.md` — `HANDOFF-2026-07-25-session2.md` §3 への参照
- `my_learning_notes/cc_prompts/2026-07-25-wrapup-commit-and-preview.md`

`cc_prompts/2026-07-25-ch02-run-the-loop.md` の `HANDOFF-YYYY-MM-DD.md` は**書式の説明**なので、`handoffs/YYYY-MM-DD-<scope>.md` に直す。

**`npm run references:check` で参照切れが無いことを確認する。**

## 3. コミット計画

**2日分・別種の変更が混ざっているので、まとめて1本にしない。** `CONTRIBUTING.md` の変更種別（`research` / `lab` / `writing` / `tooling`）と既存の形式（Conventional Commits・日本語 subject）に合わせる。

`cc_prompts/2026-07-25-wrapup-commit-and-preview.md` の8本がまだ未実施なら、**そちらを先に済ませてから**この節に入る。以下は ch02 セッションぶん。

### (A) ツール

```
feat(tooling): check-local-references に planned-paths 宣言を追加
```

- `scripts/check-local-references.mjs`

これから作るファイルを参照する作業指示のための逃げ道。**「作業指示だから丸ごと除外」にしなかったのは、それだと typo が通ってしまうため。** 宣言し忘れた参照は今までどおり error になる。宣言したパスが実在するようになったら warn で知らせる。

### (B) 表記の統一

```
chore(notes): 「研修」を「IT研修」へ統一する
```

- 34ファイル・53箇所。既存の「社内 IT 研修」（半角スペースあり）も「社内IT研修」に寄せた

**本文・データ・カード・設計文書すべてにまたがるので、他の変更と混ぜない。**

### (C) ラベルの一本化

```
refactor(book): 証拠ラベルを [SOURCE] に一本化し [OFFICIAL] を廃止する
```

- `CLAUDE.md` / `books/langfuse-evaluation-notes-draft/00-preface.md` / `README.md`（ラベル表）
- `02-langfuse-overview.md`（14件）/ `03-tracing.md`（4件）/ `04-scores.md`（13件）

理由: 公式かどうかはラベルではなく Source ID が示す。**ラベルを分けると「公式が言っていないことに `[OFFICIAL]` が付く」誤りが起きる**（ch02 の査読で実際に3件出た）。

### (D) 資料の訂正

```
docs(research): ロードマップを7段階へ訂正し、source が軸3に対応するという誤りを直す
```

- `cards/official/lf-blog-001-evals-roadmap.md`（6段階 → **7段階**。⑦Production Monitoring。記事タイトルも実タイトルへ）
- `cards/official/lf-metrics-002-metrics-api.md`（`source` が軸3にそのまま対応する、は**誤り**）
- `research/sources/registry.json`（`LF-BLOG-001` のタイトル、`PAPER-EVAL-001` / `PAPER-EVAL-003` を `reviewed` へ）
- `books/langfuse-evaluation-notes-draft/01-why-evaluation.md`（参考資料のタイトルのみ）
- `reports/learning/2026-07-25-ch01-failure-modes.md`（内訳の自己矛盾 2+1+11=14 を訂正）

**`[MEASURED]` の裏づけは `runs/2026-07-25-spike-segment-dimensions.md`。** 公式ドキュメントの読解より、手元の実測を優先した。

### (E) 資料の追加

```
docs(research): HELM と Dynabench を原典で確認してカード化する
```

- `research/sources/cards/papers/paper-eval-001-helm.md`（新規）
- `research/sources/cards/papers/paper-eval-003-dynabench.md`（新規）
- `research/sources/INDEX.md`（再生成）
- `_to_delete/` で消した inbox の stub 2件

**どちらもアブストラクト水準の確認に留まる**（`[TODO-VERIFY]` を明記済み）。本文全体は未読。

### (F) 設計

```
docs(notes): ch02 の journey を確定し、ch06 へ著者の実体験を渡す
```

- `my_learning_notes/journeys/ch02.md`（175行。軸3の根拠訂正・5類型の表を2列に・軸1を7段階に・分量上限を撤廃）
- `my_learning_notes/journeys/ch06.md`（巻き込みの循環を切れなかった実体験）
- `my_learning_notes/CONTEXT.md` / `my_learning_notes/SEEDS.md`

### (G) 記録

```
docs(records): ch02 の逆算表・journal・機械査読を記録する
```

- `reports/learning/2026-07-25-ch02-backcast.md`（逆算表ワークシート）
- `my_learning_notes/journal/2026-07-25-ch02.md`（159行・全10問記入済み）
- `my_learning_notes/runs/2026-07-25-ch02-review-agents.md`（304行）

### (H) 図

```
docs(notes): ch02 の図を公式ループの変形に描き直す
```

- `my_learning_notes/assets/ch02-ai-engineering-loop.svg`（新規）
- `my_learning_notes/assets/ch02-loop-and-layers.svg`（新規）
- `images/ch02/ai-engineering-loop.png` / `images/ch02/loop-and-layers.png`（Zenn 用）

初版の縦積み二層図は、**ループの変形になっていないという著者の指摘で差し替えた**。

### (I) 原稿

```
writing(book): 02 を逆算表から書き直す
```

- `books/langfuse-evaluation-notes-draft/02-langfuse-overview.md`（109行 → **266行**）

### (J) handoff の整理

```
refactor(notes): handoff を handoffs/ へ移し、次にやることを CONTEXT に一本化する
```

- `my_learning_notes/handoffs/README.md`（新規）
- 3本の移動・改名、「次にやること」節の削除、参照4ファイルの修正

## 4. コミット後

```bash
npm run zenn:preview
```

**見るべき点は4つ。**

1. **`00-preface` が「はじめに」として先頭に出るか**
2. **01 の Type 別の表**。`<br>` でセル内改行を使っている。意図どおり2行で出るか
3. **02 の図2枚が出るか。** `/images/ch02/*.png` を参照している。**Zenn の画像は `/images/` 起点なので、パスが解決するかを必ず目視する**
4. **02 の表4つ**（機能の対応表・逆算表7行・鶏と卵・5類型）。逆算表は5列あるので、幅が足りずに崩れないか

崩れた箇所があれば直して、`writing(book): Zenn の表示崩れを修正` で追いコミットする。

## 5. やらないこと

- 上の10本を1本にまとめる
- `registry.sources[86]` の URL 重複を独断で解消する（**統合か区別かは著者の判断待ち**）
- `00-preface.md` の文言を書き換える（著者の言葉から下書きした状態）
- **02 の So What を確定させる**（journal §9 が疑問形のまま。`[TODO-VERIFY]` を付けてある。著者が確定させる）
- 01 の non-blocking 指摘への対応（`runs/2026-07-25-ch01-review-agents.md` B節）
- 過去の handoff の本文を書き換える（**訂正は新しい handoff に書く**。`handoffs/README.md`）

## 6. 引き渡し後に残っている宿題

- **02 の So What が未確定** `[TODO-VERIFY]`。journal §9 は「Langfuseの全体像、止まるのは人間の参照点である、みたいな？」で止まっている
- **HELM と Dynabench は本文全体が未読。** アブストラクト水準
- **`03-tracing.md` と `04-scores.md` は並行セッションが編集中だった。** ラベル変換だけは Cowork が入れてあるので、内容の整合は編集していた側で確認が要る
- `cards/inbox/` に stub が9件残っている
