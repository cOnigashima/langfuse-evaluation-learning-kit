# Verification status

このファイルは、スターターリポジトリ作成時点で**実際に実行したこと**と、環境上まだ実行できていないことを分けます。

- 確認日: 2026-07-24
- 確認環境: Node.js 22.16.0 / npm 10.9.2
- 対象: リポジトリ初期版 v0.1.0

## 実行済み

### 基礎検証

```bash
npm run check:base
```

確認した範囲:

- ソース台帳 58件と source card 35件の構造・参照
- Zenn 本1冊、記事1本、7章の frontmatter と構成
- Dataset候補12件、裁定済み12件、回帰9件、一次annotation 2人×8件
- Prompt 3 version と registry
- Claude Code Skill 8個、Subagent 4個、Hook 4個、Harness scenario 5個、rubric 4個
- Claude Code Hook の許可・遮断ケース6件と SessionStart context
- 文書・設定・スクリプト中の主要なローカルパス参照
- ローカル採点ラボのsmoke test

### ローカルbaseline

```bash
npm run lab:local
```

9件の回帰ケースに対する結果:

| Metric | Result |
|---|---:|
| Exact match | 33.3% |
| Within ±1 | 44.4% |
| Mean absolute error | 2.111 |
| Criterion agreement | 50.0% |
| Format valid | 100.0% |
| Critical case pass | 0.0% |

この低さは意図したものです。単純キーワード採点が、否定文のキーワード詰め込みを高得点にし、正しい言い換えを見落とす失敗を教材として固定しています。レビュー済みの例は `reports/experiments/examples/local-baseline-v0.1.md` にあります。

### Claude Code Hook

次を実行確認しました。

- 通常の `npm run check:base` は許可
- `git reset --hard` は終了コード2で遮断
- `.env` のshell読み出しは遮断
- 公開章の編集は許可
- `.env` とproject外ファイルの編集は遮断
- SessionStart hookはproject reminderを出力

## この作成環境では未実行

### npm packageを必要とする検証

依存導入を試みましたが、作成環境のpackage registryがHTTP 503を返したため完了していません。したがって、次は構造と公式例への照合までは済んでいますが、この環境での実行完了とは記録していません。

```bash
npm install
npm run typecheck
npm run test
npm run zenn:preview
```

利用者環境で依存導入後に実行してください。`package-lock.json` は、依存導入に成功した環境で生成してコミットする方針です。

### Langfuseへの外部送信

APIキーを使う処理は実行していません。

```bash
npm run lab:langfuse
```

`labs/grading-assistant/src/run-langfuse-experiment.ts` は、現行の公式JS/TS Experiment Runner例に合わせて、OpenTelemetry初期化、local data、item/run evaluator、終了時shutdownを組み立てています。実行前に、使用中のLangfuse version、SDK reference、送信対象データを再確認してください。

### UI操作

Langfuse Cloudの次の操作は、まだ測定済みレポートがありません。

- Trace / Observationの表示
- Score Config作成
- Annotation Queue
- Prompt Managementへの登録・label切替
- hosted Datasetへの同期とDataset Run比較
- Score Analytics

UIを試したら、`reports/learning/` または `reports/experiments/` に確認日、手順、スクリーンショットの扱い、予想との差を残してください。
