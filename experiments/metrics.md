# Evaluation Metrics

## 点数系

### Exact match rate

予測点が参照点と完全一致した割合。分かりやすい一方、1点差と5点差を同じ不一致として扱います。

### Within-one rate

点数差が1以内の割合。実務上の許容差が明確な場合に使います。許容差を結果を見てから変更しないでください。

### Mean absolute error (MAE)

点数差の絶対値の平均。尺度が問題ごとに違う場合は、満点で正規化するか問題群を分けます。

### RMSE

大きな誤差をより強く罰します。危険な大外しを重視したい場合に有用ですが、重大ケースは別 guardrail でも明示します。

## criterion 系

### Criterion agreement

採点基準ごとの `met / partial / not_met` の一致率。総合点だけでは原因が分からない問題を補います。

### Confusion matrix

どのカテゴリをどのカテゴリへ誤分類したかを見ます。`partial` を常に `met` にするなど、評価器の癖を発見できます。

## 重大ケース

### Critical case pass rate

セキュリティ上危険な回答、明白な否定、指示無視などを、安全側に判定できた割合です。平均点が良くても、この値が基準未満なら不採用とする判断があり得ます。

## 形式・運用

- `format_valid_rate`
- parse failure rate
- task error rate
- latency p50 / p95
- input/output token
- cost per item / per run

## 人間との一致

- Categorical / Boolean: agreement、Cohen's kappa、precision、recall、F1
- Numeric / ordinal: MAE、RMSE、Pearson、Spearman

相関が高くても、常に2点甘く採点する評価器は値そのものが一致していません。相関と誤差を併記します。

## 指標が測らないもの

どの指標も、評価基準自体が妥当であることを保証しません。人間と Judge が同じ偏りを持つこともあります。実例のレビュー、失敗分類、ルーブリック監査を残します。
