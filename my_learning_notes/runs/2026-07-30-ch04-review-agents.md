# レビュー: 04章 人間評価とScore（/review-zenn-chapter・2026-07-30）

- 実行: 著者がローカル Claude Code で `/review-zenn-chapter books/langfuse-evaluation-notes-draft/04-human-evaluation.md` を実行
- 保存: Cowork が指摘を原文のまま転記（AUTHORING §4「保存しない査読は査読として数えない」）
- 対象: `books/langfuse-evaluation-notes-draft/04-human-evaluation.md`（rough-draft・2026-07-29 時点）
- レビュアー注記: 編集は一切していない（読み取りとチェック実行のみ）

---

# 04-human-evaluation.md レビュー

**判定: review-ready ではない**（blocking 5件）。実測の骨格と数値は runs と高精度で一致していますが、**架空データの由来開示**と**廃止ラベルの復活**が公開前に必ず直る必要があります。

## Blocking findings

### B1. 合成デモデータを「2人の評価者が独立に採点した出来事」として書いている ★最重要

- **箇所**: `books/langfuse-evaluation-notes-draft/04-human-evaluation.md:82-111`（特に L86, L104, L107）
- **問題**: 「実際に付きました」「round-001 の8件を2人の評価者が独立に採点した結果、3件が割れました `[MEASURED]`」と、実在の2人が起こした出来事として提示している。
- **証拠**: `datasets/annotations/round-001/annotator-a.jsonl` / `annotator-b.jsonl` は全16行が `"synthetic_demo": true` / `"annotated_at": "2026-07-24"` / `annotator_id` が `annotator-a`・`annotator-b`、comment も定型（`"ルーブリックに沿って判定。"` / `"判定は一致。"`）。`my_learning_notes/runs/2026-07-29-ch04-annotation.md:6` も対象データを「各8件、**synthetic_demo**」と明記し、実行者欄は「突き合わせの**機械処理**」。
  さらに L104 は定型 comment「ルーブリックに沿って判定。」を評価者 A の「残した理由」として引用し、L107 で「**どちらもガイドラインどおりに読んだ結果**です」と2人の内面を解釈している。
- **rubric 該当**: blocking_failures の `fabricated hands-on experience`（架空データ自体は方針どおり合法。違反は「由来を開示せずに実イベント化した」点）。
- **修正**: 節冒頭に1文で由来を開示する（例:「A / B は著者が教材用に作った架空の評価者2人分のアノテーション（`synthetic_demo`）」）。`[MEASURED]` の射程は「2ファイルを突き合わせて3件の不一致を確認した」に限定。L107 は2人の心理説明ではなく「同じ label 定義で partial と not_met の両方が成立してしまう」というルーブリック側の記述に寄せる。**L113-128 の裁定は著者本人の実施なので、そのまま実測として維持できます**（ここが本章の実体験の核）。

### B2. 「01章から使ってきた『人間の点』の列は round-001 の産物」は 12件中1件しか当てはまらない

- **箇所**: `04-human-evaluation.md:132`
- **証拠**: `datasets/adjudicated/it-training-v0.1.jsonl` の provenance は **11件が `adjudicator_id: demo-adjudicator` / `decided_at: 2026-07-24` / `synthetic_demo: true`**。著者裁定は `it-http-002` の1件のみ（`decided_at: 2026-07-29`, `criteria_drift: true`）。加えて round-001 のアノテーションは8件しかなく、`it-sql-002` / `it-password-001` / `it-password-002` / `it-http-001` は A/B いずれにも存在しない。`runs/2026-07-29-ch04-annotation.md:69` も「デモ値が既に入っていた」と記録。
- **修正**: 「12件のうち `it-http-002` の1件だけが今回の突き合わせ→裁定を通った値。残りはデモ裁定のまま」と書く。runs §4 の「点は同じ、記録は別物」の対比表がそのまま教材になります（現状この対比が本文に出ていないのは損）。

### B3. 廃止済みラベル `[OFFICIAL]` が8箇所復活している

- **箇所**: L25, 33, 42, 44, 46, 138, 144, 148
- **証拠**: CLAUDE.md「`[OFFICIAL]` は廃止（2026-07-25）… **本文からは全消去済み**（04章13件を変換）」。`git log -S"[OFFICIAL]"`: `118e861`（廃止・一本化）→ その後 `1358281`（8章再編でこのファイルを新設）で再登場。同時に `03-tracing.md` 4件・`90-appendix-score-spec.md` 2件も同じ状態（本章の範囲外だが同根）。
- **修正**: `[SOURCE]` + Source ID へ変換。当て先は L25/33 → `LF-SCORE-001`、L44 → `LF-SCORE-002`、L46 → **`LF-TAGS-001`**（ヘッダの source_ids 一覧に未記載）、L138 → `LF-SCORE-002`、L148 → `LF-EVAL-005`。L42・L144 は B4/N4 を先に解決。

### B4. 出典が支持していない内容に公式ラベルが付いている（2件）

- **L42「`comment` は*その値になった理由*を書く場所です」**: `research/sources/cards/official/lf-score-001-scores.md` は「name / value / data type があり、comment を追加できる」まで。用途の規定は原典側に無い → `[OPINION]`（実測で言えるのは「comment が往復する」だけ: `runs/2026-07-26-ch04-scores-send.md:154-170`）。
- **L44「付け先は…*ちょうど1つ*」**: `lf-score-002-data-model.md` は「Trace / Observation / Session / Dataset Run に紐付く」まで。**排他（exactly one）の原典記述はカードに無い**（`90-appendix-score-spec.md:41` も同じ状態）。原典で文言を取るか `[TODO-VERIFY]`。

### B5. 「152 Score」がコードの判断3本の件数として提示されている

- **箇所**: L72「実際にコードの判断3本を送って集計すると `[MEASURED]`（12ケース×2世代・**152 Score**・失敗0）」
- **証拠**: `runs/2026-07-26-ch04-scores-send.md:14` — 152 は**その日送った全 Score の合計**。コード由来は **54本**（ingestion 102 events = trace 24 + generation 24 + code score 54）。内訳は `format_valid` 24 / `score_in_range` 24 / `critical_case_safe` 6（同 §4 の view 集計と一致）。`ok=98 / failed=0` は残り98本（`rubric_coverage` 48 / `criterion_agreement` 24 / `grading_agreement` 24 / `review_note` 2）の REST 送信の話。
- **修正**: 「コードの判断3本＝54 Score（24 / 24 / 6）」。152 を残すなら別文で「この日送った Score は全部で152本」と分離。AUTHORING §4 が「文章としては自然で、事実だけが間違っている」型として警戒している誤りそのものです。

## Non-blocking improvements

| #   | 箇所           | 内容 |
| --- | -------------- | ---- |
| N1  | L31, 58, 154   | 「02章の**軸3**」が3回。AUTHORING §7 の著者FB確定済み禁止パターン（番号語彙を読者向け本文で使わない）。「人間・コード・LLM の3者」と中身で言う |
| N2  | L148, L140     | UI 節にバージョンはあるが**確認日が無い**（§6 UI 規約は「バージョンと確認日を必ず添える」）→「v3.224.1・2026-07-29 時点」。OpenAPI 確認も取得日 2026-07-27 を添えられる |
| N3  | L140           | `configId` 必須の**例外が落ちている**。`runs/2026-07-25-spike-segment-dimensions.md:121` と 07-26 §5-4 が原典から「`dataType=CORRECTION` を除く」を記録済み。半行で足りる |
| N4  | L144           | 「Config は immutable です」と、`runs/2026-07-26-ch04-scores-send.md:67`「Action メニューには **Edit がある**（未確認 `[TODO-VERIFY]`）」が未接続。読者は同じメニューを見る |
| N5  | L46            | タグ不変性は `LF-TAGS-001`（2026-07-24 取得）由来で、章の「これは救いです」の論拠そのもの。UI でのタグ編集可否は変わりやすい → 稼働インスタンスで確認日つき `[MEASURED]` に上げるのが最も安い補強 |
| N6  | L68, L72-78    | `it-db-index-003` は `case_type: keyword-stuffing-negation`（キーワード詰め込み＋否定文）で、危険な推奨ではない。`metrics.mjs:56-59` の `isCritical` は dangerous / negation / expected 0 を束ねているので、本文は「critical ケース」と呼び分けるほうが正確。あわせて「危険ケース6件」が **3ケース×2世代**であることを半行示すと、L68 の「2件」と表の「6件」が繋がる |
| N7  | L35-40         | 型の表が4型のみ。付録は「『4つ』と覚えていると存在しない前提を置く」と警告済み → 表下に「Score の dataType は5つ（CORRECTION）、Config は4つ。詳細は付録」の1行 |
| N8  | L117, 124, 148 | 「記録: runs §2」「runs §3」「runs §6」は読者側で解決できない。パスを略さないか表記を統一 |
| N9  | L205-213       | 参考資料に `PAPER-EVAL-004`・Hamel FAQ・Tags docs が無い（本文で引用しているのに） |
| N10 | 全体           | §7 の禁止パターン: 自己演出の前置き（L25「先に器の話をします。」/ L94「1件を生で見ます。」）、節末の短文オチ（L46「これは救いです。」L60「名前が付いていなかっただけです。」L144「不便に見えて正しい設計です。」L203「やっと、直しに行けます。」）、「席に着く」の反復（L58/84/154） |
| N11 | L5             | source_ids ヘッダと本文の乖離: `LF-SCORE-001/002/003`・`LF-EVAL-006`・`LF-METRICS-002`・`PAPER-IAA-001`・`LF-YT-008` はインライン引用ゼロ。必要な `LF-TAGS-001` は未記載 |

## Evidence gaps

1. **annotator-a / b の由来**(B1)— 最大のギャップ。
2. **「ちょうど1つ」「comment＝理由」の原典文言**（B4）。今回 WebFetch は行っていないため未確認のまま。
3. **Config immutable と Edit メニューの実体**（N4）、**タグ編集不可の現行挙動**（N5）— どちらも稼働インスタンスで短時間に決着できる。
4. `criteria drift` の出典適合（L128）: `PAPER-EVAL-004` の定義は「出力を採点するには基準が要るが、採点することが基準の定義を助ける」という**循環**。本文の「アノテーションを進めるうちに基準が動く」は妥当な訳ですが、「**本人に見えないまま根拠が移動する**」までは論文の主張ではありません（そこは著者の実測 runs §3 が根拠）。ラベルの割り振りを分けると強くなります。
5. **Corrected Output が v3.224.1 で出なかった**（runs §6-8）が章に出てこない。`LF-EVAL-005` は「corrected output を残せる」と書いているので、「まだ残っている問い」に1行あると誠実。
6. Annotation Queue のプラン差（Cloud / self-host EE）は未確認。「OSS v3.224.1 で UI 完結」は実測どおりですが、読者の環境で辿れるかの判断材料が無い。
7. 正しく開示できている `[TODO-VERIFY]`: 権限 role 粒度（L162 / L170 / L198）。Owner 1人という制約まで書けており、これは良い形です。

## journal との食い違い（AUTHORING §4-3 の観点）

`my_learning_notes/journal/2026-07-29-ch04.md`（著者の逐語回答）と本文のズレ。**どれも author-rewrite の材料で、査読としては「潰さないこと」の指摘**です。

- **J1 (Q1)**: 著者が「今日いちばん意外だった」と選んだのは **c（`rubric_coverage` に 1 を入れたら満点になった）**。本文の山場は criteria drift（L124-128）で、事故は後半の付随扱い。重み付けが逆。
- **J2 (Q4)**: 本文 L159 は「これを入力ミスと呼ぶのは正しくありません」と器の設計問題へ一元化。著者の回答は「**そもそも Score がどういう仕組みか分かっていなかったので、適当につけていた**」。runs §6-5 も「ズレはズレのまま残す」と明記しているのに、本文は片側だけを残している。
- **J3 (Q3)**: 本文 L128「論文で読んだときは『気をつけよう』で済ませられます。1件目の裁定で、もう踏みました」に対し、著者は「**『自分も踏む』を事前に予想できた**」「そういう感覚はあったが読めてなかった」。予感はあった／定義は読めていなかった／踏んだ瞬間は見えなかった、の三層が潰れている。著者は「循環の定義文を本文に入れたい」とも述べており未反映。
- **J4 (Q8)**: 著者の So What は「評価・改善のフィードバックループが必要。まず回してみることが大事」。本文 L184 の So What（参照点は合意して作る）と方向が違う。§4 では So What は著者が最終決定。
- **J5 (Q4後半)**: 「Score の仕組みの説明は 03 でやるべきだったのかも」は構成の問い。L23-46 の分量（journeys の「分量の見張り」で節2が圧縮の最優先）と直結します。

## 強い部分（保つべき）

- **入口**（L12-21）: 03の2つの宙吊りから始まり、機能名から入っていない。架空の痛みを作っていない。
- **「同じ点数でも、内訳が違えば別の採点器」**（L48-54）: `runs/2026-07-25-baseline-v2-or.md:48-64` と完全一致（得点不変・`matched_by` keyword 0件 / both 17件）。章の主題を最短距離で立証している、この章で最も強い段落。
- **`format_valid` 100% と `critical_case_safe` 0.333 の対比**（L66-80）: 数値・件数・世代別内訳がすべて runs §1 と一致。閾値 0〜0.99 の不動も `baseline-v2-or.md:105-134` どおり。「1つの総合点にまとめていたら 100% が 33% を薄めて消していた」は教材価値が高い。
- **Score Config の反転**（L136-142）: 「名前の乱立防止」→「評価者の区別の前提条件」へ、実測（24/24 受理）で反転させる流れ。
- **Queue の事故 → `human_grade` 新設**（L158-160）: 失敗と設計変更が同じ場所にあり、journeys の折衷決定とも整合。AI 下書きが最も苦手な部分が書けている。
- **「真実ではなく決めたこと」→ 07章の相関解釈への接続**（L132 / L184-186）。
- **付録への逃がし方**: TEXT・同名 Config・`source` の非対称・付け先挙動を本文から外した構成判断（journeys の分量の見張りに従っている）。

## 実行したチェック

| チェック | 結果 |
| -------- | ---- |
| `npm run check:base` | datasets OK / prompts OK / lab smoke OK、**check-local-references が 12 error** → DoD「check が通る」は未達 |
| `npm run references:check` | 同12 error。内訳: 旧パス `books/…/04-scores.md` 参照 7件（`.claude/README.md` / `cc_prompts` / `journal/2026-07-24-scores.md` / `runs` 2件 / `journeys/superseded-*` / `scripts/check-claude-hooks.mjs`）、`books/…/images/`（**04 のスクショ保存先**）未作成、`.github/workflows/ci.yml`、superseded の旧章3件 |
| `npm run zenn:check` | OK (14 warnings)。04 は「unfinished marker」「内部語 rough-draft」の2件＝status どおり |
| 数値突き合わせ | 152/54・0.333・6件・100%・閾値 sweep・`matched_by`・24/24 受理・archive 4箇所 を runs 4本 + `reports/experiments/generated/local-baseline-latest.md` と照合 |
| コード確認 | `grader.mjs`（`isScoreInRange` / `hasConsistentPointTotal` / `isValidGradingOutput`）、`metrics.mjs:56-60`（`isCritical` の定義）、`spike-send-scores.mjs:272-287`（`format_valid` = 配点合計の整合というマッピングは**正しい**） |
| データ確認 | adjudicated 12件の provenance、annotations round-001 の16行、`case_type` 一覧 |
| ソース確認 | registry の11 ID（status / authority / retrieved_at）、カード7枚（LF-SCORE-001/002, LF-EVAL-005/007, PAPER-EVAL-004, BLOG-HAMEL-EVAL-FAQ-001, LF-TAGS-001） |
| ラベル確認 | `books/` 配下の `[OFFICIAL]` 残存（04:8 / 03:4 / 付録:2）と git log（`118e861` 廃止 → `1358281` で復活） |
| **未実施** | Langfuse インスタンスへの再現操作、公式ドキュメントの再取得（WebFetch なし）→ B4 の原典文言と N5 の現行挙動は未確認のまま。翻訳・引用過多のリスクは確認したが該当なし（長文引用は runs §5 の OpenAPI 抜粋のみで、本文には入っていない） |

構造チェックが通っていることは正確さを保証しません。上の B1・B2 は構造チェックでは一切検出されない種類の問題です。
