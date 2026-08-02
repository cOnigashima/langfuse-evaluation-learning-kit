# Grading Assistant Lab

架空の「社内IT研修の自由記述採点」を、ローカルで再現する最小ラボです。

このラボには3つの実行経路があります。

1. **Local baseline（第1世代）**: API キーも npm install も不要。単純なキーワード採点器を動かし、意図的な失敗を観察する
2. **Baseline v2（第2世代）**: 同じくキー不要・完全オフライン。第1世代のキーワード判定に語彙類似度を足した OR 複合で採点し、第1世代・人間と3者比較する
3. **Langfuse experiment**: `@langfuse/client` と OpenTelemetry を使い、同じローカルデータを Experiment Runner で実行する

## Local baseline（第1世代）

```bash
npm run lab:local
```

直接実行する場合:

```bash
node labs/grading-assistant/src/run-local-experiment.mjs
node labs/grading-assistant/src/run-local-experiment.mjs --no-write
node labs/grading-assistant/src/run-local-experiment.mjs \
  --dataset datasets/adjudicated/it-training-v0.1.jsonl \
  --limit 4
```

baseline は「criterion の `keywords` が1つでも含まれれば満点」という、わざと弱い実装です。そのため次を誤ります。

- キーワードを含む否定文を高得点にする
- 正しい意味を別の言葉で説明した回答を低得点にする
- 語が現れただけで、説明の関係性を理解したとみなす

この失敗はバグというより、Score、Dataset、LLM-as-a-Judge、Prompt Experiment が必要になる物語の出発点です。

結果は既定で `reports/experiments/generated/local-baseline-latest.json` と `.md` に書きます。このディレクトリは Git 管理外です。コミットしたい実験は内容を確認して `reports/experiments/examples/` へ移してください。

## Baseline v2（第2世代）

```bash
npm run lab:baseline-v2              # 第1世代 / 第2世代 / 人間 の3者比較表
npm run lab:baseline-v2 -- --detail  # criterion ごとの類似度・matched_by も出す
npm run lab:baseline-v2 -- --sweep   # 閾値の探索過程を出す
npm run lab:baseline-v2 -- --threshold 0.1
```

第2世代（`composite-baseline-v0.2`）は、第1世代のキーワード判定に語彙類似度を**足した**採点器です。

```
met = (第1世代のキーワード判定が met) OR (語彙類似度 >= 閾値)
```

類似度は criterion の `description` と受講者の回答の**文字 bi-gram コサイン類似度**です。埋め込みモデルも LLM も API キーも使いません。第1世代と同じく完全オフラインで、`npm install` も不要です。

**なぜ置き換えではなく OR なのか。** 現実のレガシー改良は、何が壊れるか分からないので古い仕組みを消せません。だから新しい判定を足すだけになります。この構造により、偽陽性が残る理由が「たまたま類似度も高かった」という偶然ではなく「古い判定を消していないから」という設計そのものになります。

第1世代（`keyword-baseline-v0.1`）は改変も再実装もしていません。`gradeWithKeywordBaseline` をそのまま呼んでいます。キーワード判定のルールが2箇所に散らばると、どちらが正なのか分からなくなるためです。

### どちらの機構が加点したかを見る

`criterion_results[].matched_by` に `"keyword"` / `"similarity"` / `"both"` / `null` が入ります。`--detail` を付けると表に出ます。同じ met でも由来が違えば別の採点であり、これが無いと「なぜその点になったか」を追えません。

### 閾値の決め方

閾値はコードに直接書かず `COMPOSITE_BASELINE_DEFAULTS`（`src/grader-composite.mjs`）へ出し、既定値は次の手順で決めています。手順は `src/lexical-threshold.mjs` に実装してあり、`--sweep` で誰でも再現できます。

1. adjudicated 12件の全 (case, criterion) ペアの類似度とキーワード判定を出す
2. 人間の met / not_met を正解とする（`partial` は二値へ落とせないため除外）
3. 閾値を 0.00〜1.00 まで 0.01 刻みで動かし、一致数が最大になる区間を探す
4. 最大区間が幅を持つ場合はその中点を採る

探索時の予測は実際の採点器と同じ OR で行います。`--sweep-mode similarity-only` にすると、キーワード判定を無視した「置き換え版」としても探索でき、両者の違いを比較できます。

つまり既定値は**手元の12件に最も当たるよう合わせた値**です。汎化性能の保証ではありません。この素性は `my_learning_notes/runs/2026-07-25-baseline-v2-or.md` に記録しています。

`--weighting tf-idf` で IDF 重み付けにも切り替えられます。既定が `tf` なのは、一致率が同じで最良区間が広い（＝閾値の選択が安定する）ためです。

## Langfuse Experiment Runner

```bash
npm install
cp .env.example .env
# キーを設定
npm run lab:langfuse
```

この例は外部 LLM を呼びません。Local baseline を task として Langfuse の Experiment Runner へ渡すため、観測・Score・Dataset の接続確認を安価に行えます。

ローカル配列を `data` に渡す場合、Langfuse 側には Trace と Score が作成されますが、Langfuse Dataset Run は作成されません。Dataset Run を比較したい段階で、ローカルの adjudicated / regression set を Langfuse Dataset へ同期し、`dataset.runExperiment(...)` へ切り替えます。

## Prompt Management（05章）

```bash
npm run lab:register-prompts -- --status                  # hosted と git の本文一致を確認
npm run lab:register-prompts                              # prompts/grading/ の各版を hosted へ登録
npm run lab:register-prompts -- --set-label production --version 4   # label の付け替え（＝ロールバック）
npm run lab:llm -- --guard --prompt-source hosted --prompt-label production   # label 経由で実行
```

正本は hosted（ADR-0007）。**UI から直接編集・作成せず、必ずこのスクリプト経由で登録する**——そうすれば新版は必ず git 側のプロンプトファイル（`prompts/grading/` の各版）とレビューを通る。`registry.json` の `langfuse_version` / `labels` は手書きせず、スクリプトが実測値で同期する。

## Dataset と Experiment（06章）

```bash
npm run datasets:check                                    # ローカル JSONL の妥当性
npm run lab:register-dataset -- --name it-training-regression-v0.1 --dataset-version 0.1.0
npm run lab:experiment -- --dataset-name it-training-regression-v0.1 --grader gen2 --run-name ch06-gen2
npm run lab:experiment -- --dataset-name it-training-regression-v0.1 --grader gen3 --guard \
  --prompt-source hosted --prompt-version 4 --run-name ch06-v004-r1
npm run lab:compare -- --prefix ch06-                     # run 級と case 単位の突合表を出す
```

- **Dataset 名に自前の dataset version を入れる**（`…-v0.1`）。Langfuse 側の版はタイムスタンプ版で「いつの状態か」しか固定できないので、「どの物差しか」は名前で守る
- **Dataset Item の id は case_id**。API が id で upsert するため再実行が冪等で、UI から `…/items/it-http-002` で引ける
- 参照点（評価の正解列）は `src/reference-points.mjs` が 04章のアノテーションと裁定から決める。**穴（割れ未裁定・未アノテート）は評価の分母から外す**
- holdout は `--reference-policy expected-only` で登録する（人間のアノテーションが無いので設計時の expected を正解にする＝regression の参照点より弱い）

## ファイル

| ファイル                         | 役割                                                                    |
| -------------------------------- | ----------------------------------------------------------------------- |
| `src/grader.mjs`                 | 第1世代: キーワード baseline                                            |
| `src/grader-composite.mjs`       | 第2世代: キーワード OR 語彙類似度                                       |
| `src/lexical-similarity.mjs`     | 文字 n-gram コサイン類似度                                              |
| `src/lexical-threshold.mjs`      | 閾値探索の手順                                                          |
| `src/metrics.mjs`                | ケース単位・集計指標                                                    |
| `src/jsonl.mjs`                  | JSONL 読み込み                                                          |
| `src/run-local-experiment.mjs`   | 依存なしの実験 CLI（第1世代）                                           |
| `src/run-baseline-v2.mjs`        | 3者比較 CLI（第1/第2世代/人間）                                         |
| `src/run-langfuse-experiment.ts` | Langfuse Experiment Runner 連携（local data・Dataset Run は作られない） |
| `src/grader-llm.mjs`             | 第3世代: LLM 採点（プロンプト組み立て・パース・業務ルール検証）         |
| `src/run-llm-experiment.mjs`     | 三世代を回す CLI（03・05章。ガード・hosted プロンプト対応）             |
| `src/register-prompts.mjs`       | プロンプトを hosted へ登録・label 付け替え（05章）                      |
| `src/reference-points.mjs`       | 評価の正解列を決める（人間の点を主・穴は分母から外す。06章）            |
| `src/register-dataset.mjs`       | JSONL を hosted Dataset へ登録（06章）                                  |
| `src/run-dataset-experiment.mjs` | hosted Dataset 上で Experiment を回す（Dataset Run が作られる。06章）   |
| `src/compare-runs.mjs`           | run の突合表を出す（06章）                                              |
| `src/run-judge.mjs`              | 06章の run 出力へ Judge を当て、判定 Score を採点 Generation に紐付ける（07章。offline / transform / B案 probe 対応） |
| `src/judge-core.mjs`             | Judge の変数組み立てと判定 JSON 取り出しの共通部（07章）                |
| `src/judge-agreement.py`         | Judge×人間の突合（混同行列・自作 κ・自作 Spearman。07章）               |
| `fixtures/ch07-fabricated-http-003.json` | 03章記録から復元した捏造採点の fixture（07章の offline 判定用）  |
| `tests/`                         | baseline と集計の固定テスト                                             |

## 次に差し替える場所

- `gradeWithKeywordBaseline` → 実際の LLM 呼び出し
- ローカル Prompt → Langfuse Prompt Management からの取得
- 単純 metric → 人間評価、Code Evaluator、LLM Judge
- ローカル JSONL → Langfuse Dataset

一度に全部を差し替えず、どの変更が品質へ影響したか分かる単位で進めます。
