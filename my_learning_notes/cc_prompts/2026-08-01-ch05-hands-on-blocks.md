# ch05「やってみる」ブロック下ごしらえ案（2026-08-01・Cowork 起草・著者採否待ち）

- 目的: FB-2「初見読者が触りながら進める導線が無い」への対処。本文の各操作節に貼る短いブロックの案
- 原則: 1ブロック = 実行コマンド + 見る実装ファイル + UI で何が現れるか、の3行構成。長い説明は書かない（FB-3）
- フラグは `register-prompts.mjs` / `run-llm-experiment.mjs` の実装から確認済み（2026-08-01）。ただし**著者が一度実機で流してから本文に確定**すること（このリポジトリの原則: 実測前に確定しない）。dataset の既定値だけ未確認——regression 9件を明示指定する形で書いた

---

## Block 1 — 「前段ガード（run-1）」節の末尾（画像 guard-empty-answer.png の直前）

```
:::message
**やってみる**
npm run lab:llm -- --environment default --label ch05-run-1 --guard --dataset datasets/regression/it-training-regression-v0.1.jsonl
ガードの実装: labs/grading-assistant/src/run-llm-experiment.mjs（guard-answer-nonempty Span を作っている箇所）
Langfuse で見る: Tracing → grade_submission:empty の Trace → grade_answer に grade_score: 0 と answer_nonempty: False が並ぶ（下図）
:::
```

## Block 2 — 「登録と label」節の冒頭（「v001〜v003 を Langfuse へ登録しました」の直後）

```
:::message
**やってみる**（登録は run のたびではなく、版を増やしたときに1回）
node --env-file=.env labs/grading-assistant/src/register-prompts.mjs        # v001〜v003 を hosted へ（冪等・本文突き合わせ付き）
node --env-file=.env labs/grading-assistant/src/register-prompts.mjs --status   # いま何版がどの label を持つか
実装: labs/grading-assistant/src/register-prompts.mjs
Langfuse で見る: 左メニュー Prompts → it-training-grader → version 一覧と label
:::
```

## Block 3 — 「label 経由の実行時取得」段落の直後（画像 prompt-version-trace.png の直前）

```
:::message
**やってみる**
node --env-file=.env labs/grading-assistant/src/register-prompts.mjs --set-label production --version 4
npm run lab:llm -- --environment default --label ch05-run-2 --guard --prompt-source hosted --prompt-label production --dataset datasets/regression/it-training-regression-v0.1.jsonl
Langfuse で見る: Tracing → 任意の Trace → grade_answer に「Prompt: it-training-grader - v4」バッジ（下図）
:::
```

## Block 4 — 「ロールバック」節

```
:::message
**やってみる**（コードにもコマンドにも触れない。動くのは label だけ）
node --env-file=.env labs/grading-assistant/src/register-prompts.mjs --set-label production --version 3   # 切り戻し
node --env-file=.env labs/grading-assistant/src/register-prompts.mjs --set-label production --version 4   # 復帰
Langfuse で見る: Prompts → it-training-grader → production label の位置が動く
:::
```

## Block 5 — 「版ごとのスコアが割れる」節

```
:::message
**やってみる**
UI: Dashboards → 新しい Widget → Pivot Table → メトリクス scores(numeric)・grade_score、次元に observationPromptName × observationPromptVersion
（API 派なら: labs/grading-assistant/src/spike-query-metrics.mjs が Metrics API の叩き方の実例）
見えるもの: v4 の行と null の行が並ぶ。null = hosted 化の前に送った score。この次元は過去に遡って生えない
:::
```

---

## 付随提案（採否は著者）

1. **npm script 昇格**: package.json に追加すると Block 2〜4 が短くなる
   ```json
   "lab:register-prompts": "node --env-file=.env labs/grading-assistant/src/register-prompts.mjs"
   ```
2. **labs/grading-assistant/README.md に「Prompt 管理」節**を追加（Block 2〜4 と同内容の3行）
3. 著者がこの5ブロックを実機で一度流すこと自体が「触りながら進める」の検証になる。流したときの実感が journal Q4/Q5 の本物の答えになる（現状の journal は「手を動かしてないのでわからない」を正直に記録済み）

---

# 確定版 v2（2026-08-01・Step 1〜5 の実機確認を反映。著者判断「全フラグ明示」に基づく）

上の v1 は起草時の案として凍結。本文に載せるのはこちらを土台にする。変更の根拠は `runs/2026-08-01-ch05-author-fb-hands-on.md` Step 1〜5。

**v1 からの変更点**: ①既定値が `prompt=v002`・`generations=gen1,gen2,gen3` と判明（Step 4）→ **全ブロックで `--generations gen3` とプロンプト指定を明示** ②`--label` は「自分の run を Tags で引くためのハンドル」として意味づけて残す（Step 3 の取り違えの教訓。読者向けには内部ラベル `ch05-run-N` ではなく自分で決める名前）③登録系は npm script `lab:register-prompts` へ（package.json 登録済み）④Pivot の経路と設定を実物に修正（Step 5）

## Block 1' — 前段ガード（要・最終実機1回）

```
:::message
**やってみる**
npm run lab:llm -- --generations gen3 --prompt prompts/grading/v003.md --guard --label my-guard-run --dataset datasets/regression/it-training-regression-v0.1.jsonl
ガードの実装: labs/grading-assistant/src/run-llm-experiment.mjs（guard-answer-nonempty Span を作っている箇所）
Langfuse で見る: Tracing → フィルタ Tags = run:my-guard-run → grade_submission:empty の Trace → grade_answer に grade_score: 0 と answer_nonempty: False が並ぶ
:::
```

- **注**: この組み合わせ（gen3 のみ + v003）は 2026-08-01 時点でまだ一字一句どおりには流していない（Step 4 は既定値のまま実行）。本文確定前に1回だけ流すこと（約5分）。`--generations gen3` と `--prompt` のフラグ自体は実在・動作確認済み

## Block 2' — 登録と --status（実機確認済・Step 1）

```
:::message
**やってみる**（登録は run のたびではなく、版を増やしたときに1回）
npm run lab:register-prompts             # ローカル vNNN.md を hosted へ（冪等・本文突き合わせ付き）
npm run lab:register-prompts -- --status # いま何版がどの label を持つか
実装: labs/grading-assistant/src/register-prompts.mjs
Langfuse で見る: 左メニュー Prompts → it-training-grader → version 一覧と label
:::
```

## Block 3' — hosted run（実機確認済・Step 3。コマンドは全フラグ版に修正）

```
:::message
**やってみる**
npm run lab:llm -- --generations gen3 --guard --prompt-source hosted --prompt-label production --label my-hosted-run --dataset datasets/regression/it-training-regression-v0.1.jsonl
Langfuse で見る: Tracing → フィルタ Tags = run:my-hosted-run → 任意の Trace → grade_answer に「Prompt: it-training-grader - v4」バッジ
:::
```

- **Tags フィルタは飾りではない**（本文で1文説明する）: Trace 名は case_type で付き、case_id は metadata にしか無いため、**自分の run は Tags でしか確実に引けない**（著者が実際に過去の smoke と取り違えた——Step 3）

## Block 4' — ロールバック（実機確認済・Step 2。79ms）

```
:::message
**やってみる**（コードにもコマンドにも触れない。動くのは label だけ）
npm run lab:register-prompts -- --set-label production --version 3   # 切り戻し
npm run lab:register-prompts -- --set-label production --version 4   # 復帰
Langfuse で見る: Prompts → it-training-grader → version 一覧で production が #3 に移り、latest は #4 のまま分かれる（スクショ prompts-rollback-production-v3.png）
:::
```

- UI 併記（コマンド主・UI 従、著者FB）: 見る場所は上記のとおり実機確認済み。**UI から label を付け替える操作**は未確認——本文で「UI からもできる」と書くなら要確認、書かないなら ADR-0007（登録スクリプト経由のみ）とむしろ整合

## Block 5' — 版別 breakdown の Pivot（実機確認済・Step 5。経路・設定を実物に修正）

```
:::message
**やってみる**（v3.224.1・2026-08-01 時点）
UI: Dashboards → New Widget → Custom Chart → Chart Type: Pivot Table
設定: View = Scores Numeric / Metric = Value・Avg（既定は Sum なので変える）/ Filters に Score Name = grade_score / 次元 observationPromptName × observationPromptVersion
（API 派なら: labs/grading-assistant/src/spike-query-metrics.mjs が Metrics API の叩き方の実例）
見えるもの: v4 の行と n/a の行が並ぶ。n/a = hosted 化の前に送った score。この次元は過去に遡って生えない
:::
```

- 読者がつまずく既定値2つを本文で先回りする: ①集計の既定が Sum ②grade_score は Metric ではなく Filters で絞る
- **この画面は版同士の比較ではない**（並ぶのは v4 と n/a だけ）。見せてよい主張は「hosted 化した分だけが版の次元に乗る」まで（レビュー B-4 と同じ線）
- Dashboards の本格的な扱いは 08章（Monitoring）。ここでは1画面だけ
