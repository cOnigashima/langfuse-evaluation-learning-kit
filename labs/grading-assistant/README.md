# Grading Assistant Lab

架空の「社内 IT 研修の自由記述採点」を、ローカルで再現する最小ラボです。

このラボには2つの実行経路があります。

1. **Local baseline**: API キーも npm install も不要。単純なキーワード採点器を動かし、意図的な失敗を観察する
2. **Langfuse experiment**: `@langfuse/client` と OpenTelemetry を使い、同じローカルデータを Experiment Runner で実行する

## Local baseline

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

| ファイル | 役割 |
|---|---|
| `src/grader.mjs` | キーワード baseline |
| `src/metrics.mjs` | ケース単位・集計指標 |
| `src/jsonl.mjs` | JSONL 読み込み |
| `src/run-local-experiment.mjs` | 依存なしの実験 CLI |
| `src/run-langfuse-experiment.ts` | Langfuse Experiment Runner 連携 |
| `tests/` | baseline と集計の固定テスト |

## 次に差し替える場所

- `gradeWithKeywordBaseline` → 実際の LLM 呼び出し
- ローカル Prompt → Langfuse Prompt Management からの取得
- 単純 metric → 人間評価、Code Evaluator、LLM Judge
- ローカル JSONL → Langfuse Dataset

一度に全部を差し替えず、どの変更が品質へ影響したか分かる単位で進めます。
