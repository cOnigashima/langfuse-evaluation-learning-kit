---
title: "Traceで採点処理を観察する"
---

<!-- source_ids: LF-OBS-001, LF-OBS-002, LF-OBS-003, LF-OBS-004 -->

## 最終結果だけでは原因が分からない

採点アプリが次の結果を返したとします。

```json
{
  "score": 1,
  "maxScore": 5,
  "feedback": "説明が不足しています"
}
```

点数が不自然でも、最終 JSON だけでは原因を判断できません。

- Prompt にルーブリックを入れ忘れた
- LLM が論点を見落とした
- 正しい出力を parser が誤って変換した
- 後処理で点数を丸めた
- 別 version の Prompt が使われた

そこで一回の処理を Trace として残し、その内部を Observation に分けます。

## このケースの最初の粒度

```text
Trace: grade-free-response
├─ Span: build-prompt
├─ Generation: grade-with-llm
├─ Span: parse-structured-output
└─ Span: validate-business-rules
```

最初から細かくしすぎないのがポイントです。原因調査や評価に使わない段階まで分割すると、Trace は増えても読む負担が上がります。

## 何を記録するか

### input

- question
- answer
- rubric version
- prompt version

### output

- score
- covered points
- missing points
- feedback

### metadata

- dataset case ID
- environment
- application version
- experiment name

個人情報や社内機密を無制限に送ってよいわけではありません。本書のデータはすべて架空です。実業務ではマスキング、保存範囲、アクセス制御を先に決めます。

## ローカルで処理の形を見る

次を実行します。

```bash
npm run lab:local
```

これは Langfuse へ接続せず、`datasets/regression/it-training-regression-v0.1.jsonl` を読み、決定論的な baseline grader を実行します。まず、入力・処理・出力・集計の境界を手元で確認します。

## Langfuseへ送る準備

JS/TS の現行 SDK は OpenTelemetry ベースです。公式クイックスタートでは、次のパッケージ構成が案内されています。

```bash
npm install @langfuse/tracing @langfuse/otel @opentelemetry/sdk-node
```

短命な CLI では、終了時に OpenTelemetry SDK を shutdown し、未送信イベントを flush します。サーバーと CLI ではライフサイクルが違うため、同じ終了処理を機械的にコピーしません。

このリポジトリでは次を用意しています。

```bash
cp .env.example .env
npm install
npm run lab:langfuse
```

実行前に `labs/grading-assistant/src/run-langfuse-experiment.ts` を読み、何が外部へ送られるかを確認してください。

## わざと失敗させる

成功した Trace だけでは学びにくいため、後で次を試します。

- 不正な Dataset 行
- 空の回答
- ルーブリックの重み合計が max score と一致しない
- parser error
- API timeout

各エラーを Trace 全体へ付けるのか、特定 Observation へ付けるのかを考えます。

## 著者が判断すること

公式は Trace と Observation の仕組みを説明しますが、どの粒度が正しいかはアプリの調査目的で変わります。本書では、次の基準で始めます。

> 独立して失敗し、別の方法で改善・評価したい処理を Observation として切る。

## 次章へ

Trace が取れると、次は結果へ品質判断を付けたくなります。そこで Score を導入します。

## 参考資料

- [Observability Overview](https://langfuse.com/docs/observability/overview)
- [Get Started with Tracing](https://langfuse.com/docs/observability/get-started)
- [SDK Overview](https://langfuse.com/docs/observability/sdk/overview)
