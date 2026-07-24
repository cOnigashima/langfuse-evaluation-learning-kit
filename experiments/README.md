# Experiments

このディレクトリは、実験の**事前定義**を保存します。実行結果と意思決定は `reports/` へ分けます。

```text
仮説・比較対象・成功条件
        ↓ experiments/definitions/
実行
        ↓ labs/ または Langfuse
測定結果
        ↓ reports/experiments/
採用・不採用・次の一手
        ↓ reports/decisions/
```

## 実験前に固定するもの

- 変更したい要因
- dataset ID / version / split
- prompt ID / version
- task / model / provider / generation config
- evaluator ID / version
- 主指標と guardrail 指標
- 重大ケースの合格条件
- コスト・レイテンシ上限
- 停止条件

結果を見てから成功条件を変えると、都合のよい指標だけを選びやすくなります。探索実験なら、その事実を明示します。

## 1回に変えるもの

原則として一つの主要因だけを変えます。

```text
Prompt v1 + Model A
Prompt v2 + Model A
```

を先に比較し、その後でモデル比較をします。Prompt、モデル、temperature、retriever を同時に変えると、改善理由を分離できません。

## 指標の優先順位

自由記述採点では、平均値だけでなく次を組み合わせます。

1. **Critical guardrail**: 危険な誤答を高得点にしない
2. **Item-level quality**: 点数誤差、criterion 一致
3. **Format / reliability**: JSON 妥当率、エラー率
4. **Operational**: コスト、レイテンシ、出力長
5. **Human usefulness**: フィードバックの有用性

## ローカルと Langfuse の違い

- ローカル JSONL を Experiment Runner へ直接渡す: Trace と Score は作られるが、Langfuse Dataset Run は作られない
- Langfuse Dataset から `runExperiment` する: Dataset Run が作られ、UI で比較できる

まずローカルでデータと指標を固め、比較運用が必要になった段階で Langfuse Dataset へ同期します。
