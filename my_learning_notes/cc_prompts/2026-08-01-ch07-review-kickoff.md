# ch07「LLM-as-a-Judge」機械査読 — セッション開始プロンプト（2026-08-01 起草）

このプロンプトは、コンテキストをクリアした新セッションに最初に渡すもの。**07章の実測と rough-draft 化は完了済み**（2026-08-01）。このセッションの仕事は査読だけ——**本文の書き換えはしない**（author-rewrite は著者）。

## まず読む（この順で）

1. `my_learning_notes/CONTEXT.md` — 現在地（07 の行と「次の一手」3）
2. `.claude/skills/review-zenn-chapter/` — 査読の手順そのもの。これを正とする
3. `books/langfuse-evaluation-notes-draft/07-llm-as-a-judge.md` — 査読対象（rough-draft・2026-08-01 実測済み）
4. `my_learning_notes/runs/2026-08-01-ch07-judge.md` — 実測記録。本文の全数値の一次参照
5. `my_learning_notes/journeys/ch07.md` — Done 条件との突き合わせ用
6. `AUTHORING.md` §4（執筆分担）・§6.5（UI 操作の書き方・スクショ規約）

## 状況の要約（2026-08-01 時点）

- 07 本文は rough-draft。仮説5件は実測前に固定したものを残し、外れは「予想と違ったこと」に記載済み
- **§1（name か configId か）は A案に著者承認済み・judge-v001 は baseline 昇格済み**——本文がこの決定と矛盾していないかも査読対象
- 実測の生データ（判定・reason・レイテンシ）は **`reports/experiments/examples/ch07/`（9本・コミット対象）**。`generated/` 側は Git 管理外なので参照しない
- 突合の再計算: `python3 labs/grading-assistant/src/judge-agreement.py reports/experiments/examples/ch07/<r1>.json [r2 ...]`
- スクショ3枚・journal・So What は未（著者作業。査読の指摘対象外だが、欠けている旨は Done 判定に書く）

## やること

### 1. `/review-zenn-chapter`（chapter-reviewer）

skill の手順どおり。特にこの章で見てほしい観点:

- **「校正済み」の語の強さ**: κ=1.0(n=7) で「校正済み」と言い切ってよいか。本文は「決めごとへの整合」と留保しているが、見出しや導入で言い過ぎていないか
- 06→07 の接続数値: 07 の Experiment（exact 0.714）と 06 本文（0.667）は**分母が違う**（it-sql-003 裁定で 6→7 件）。06 側は R-11（6件時点の値と明記するか取り直すか）が未決のまま——07 本文がこの差を黙って跨いでいないか
- 仮説→結果の対応が1対1で追えるか（仮説2の「この1ケースでは外れ」の言い回し等）
- 読者向けラベル凡例は `00-preface.md` が正・各章で重複させない規約の遵守

### 2. evidence-auditor（数値の全数突き合わせ）

本文の `[MEASURED]` を `runs/2026-08-01-ch07-judge.md` と raw（examples/ch07/）に当てる。最低限この一覧:

| 本文の主張 | 一次参照 |
| --- | --- |
| matched 7件・7/7 一致・κ=1.000・混同行列 match5/partial2 | runs §3 / `…judge-v001-r1.json` |
| 45判定すべて同一（5 run × 9件）/ reason 同一 0/9 | runs §4 / r1〜r3・verbose・rubricrev の5本 |
| 捏造型2条件とも mismatch + critical_error=true | runs §5 / `…fabricated.json` |
| gpt-oss で 7/7→5/7・境界2件が mismatch・match なのに diff=5 が1件 | runs §6 / `…gptoss-r1.json` |
| breakdown: gemma 36/10/2・guard 6・null 1 | runs §7（Metrics API 実測） |
| judge_match_rate 0.875（7/8）・judge_error 1件（it-password-003） | runs §8 / `…v004-judged.json` |
| holdout 6/6 match・h-password-101 の critical_error=false | runs §9 / `…hold-final.json` |
| コスト 30.0秒/件・約1,800 tokens/件・gpt-oss 9.1秒/件・冗長化で 232→469秒 | runs §1-7・§4 / 各 raw の latency/usage |
| UI: ウィザード step 2 で LLM connection（function calling）を要求 | runs §10（2026-08-01・v3.224.1 実 UI） |

数値の転記ズレ・出典なしの数値・`[MEASURED]` の付け忘れ/付け過ぎを列挙する。

### 3. zenn:check

`npm run zenn:check`（内部語の検出・`published: true` は error）。

### 4. 指摘の保存

指摘は **`my_learning_notes/runs/2026-08-0X-ch07-review.md`** に保存する（severity 付き。**保存しない査読は査読として数えない**）。本文は直さない。

### 5. 終了時

`CONTEXT.md` の 07 の行を更新（rough-draft → 査読済み・author-rewrite 待ち。指摘記録へのパスを追記）。

## 留意（破らないこと）

- **本文・runs・データは書き換えない**。指摘だけを書く（誤字レベルでも指摘として書く。直すのは著者）
- journal・So What・`[OPINION]` の中身には踏み込まない（存在の有無だけ Done 判定に書く）
- 論文・記事の数値を根拠に本文の主張を「補強」しない（外挿禁止。指摘は repo 内の一次データとの整合だけ）
- Judge の版規律: 本文の gpt-oss 比較表が「並べたのは差を見せるため・集計はしていない」の建付けを守れているかは見る。ただし直すのは著者

## Done 条件

- chapter-reviewer / evidence-auditor / zenn:check の3系統の指摘が severity 付きで runs/ に保存されている
- evidence-auditor が上の表を**全行**当て、結果（一致/不一致）を明記した
- journeys/ch07.md の Done 条件 8 項目それぞれに「満たした/著者作業残り」の判定が付いている
- CONTEXT.md 更新済み

## 次への接続

査読後は著者の author-rewrite（素材: 指摘記録 + runs §12 の著者確認事項 + journal）。その次が 08 Monitoring——入口は「timestamp 検証」と「LLM connection（function calling）の登録」（`runs/2026-08-01-ch07-judge.md` §13）。
