# Grading Assistant Lab

架空の「社内 IT 研修の自由記述採点」を、ローカルで再現する最小ラボです。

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

## ファイル

| ファイル                         | 役割                              |
| -------------------------------- | --------------------------------- |
| `src/grader.mjs`                 | 第1世代: キーワード baseline      |
| `src/grader-composite.mjs`       | 第2世代: キーワード OR 語彙類似度 |
| `src/lexical-similarity.mjs`     | 文字 n-gram コサイン類似度        |
| `src/lexical-threshold.mjs`      | 閾値探索の手順                    |
| `src/metrics.mjs`                | ケース単位・集計指標              |
| `src/jsonl.mjs`                  | JSONL 読み込み                    |
| `src/run-local-experiment.mjs`   | 依存なしの実験 CLI（第1世代）     |
| `src/run-baseline-v2.mjs`        | 3者比較 CLI（第1/第2世代/人間）   |
| `src/run-langfuse-experiment.ts` | Langfuse Experiment Runner 連携   |
| `tests/`                         | baseline と集計の固定テスト       |

## 次に差し替える場所

- `gradeWithKeywordBaseline` → 実際の LLM 呼び出し
- ローカル Prompt → Langfuse Prompt Management からの取得
- 単純 metric → 人間評価、Code Evaluator、LLM Judge
- ローカル JSONL → Langfuse Dataset

一度に全部を差し替えず、どの変更が品質へ影響したか分かる単位で進めます。
