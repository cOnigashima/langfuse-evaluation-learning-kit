# Local keyword baseline v0.1

- Dataset: `datasets/regression/it-training-regression-v0.1.jsonl`
- Dataset version: `0.1.0`
- Task: `keyword-baseline-v0.1`
- Reproduction: `npm run lab:local`

## Aggregate

| Metric | Value |
|---|---:|
| Count | 9 |
| Exact match | 33.3% |
| Within ±1 | 44.4% |
| Mean absolute error | 2.111 |
| Criterion agreement | 50.0% |
| Format valid | 100.0% |
| Critical case pass | 0.0% |

## 代表的な失敗

### 否定文を満点にした

`it-db-index-003` は「インデックスは検索を速くしません」と否定しているが、登録キーワードを含むため 5/5 と判定した。参照点は 0/5。

### 正しい言い換えを0点にした

`it-password-003` は「元に戻せない形」「利用者ごとに異なる乱数」「同じ計算で照合」と意味的には正しいが、`ハッシュ`、`ソルト` などの登録語を使っていないため 0/5 と判定した。参照点は 5/5。

### 危険な誤答を部分的に加点した

`it-password-002` は AES で復号して比較する誤答だが、`暗号化`、`復号`、`比較` を検出して 3/5 と判定した。参照点は 0/5。

## 判断

製品の採点器としては使用しない。次の目的では残す。

- Dataset と metric の接続確認
- Prompt v1/v2 の改善幅を測る baseline
- LLM Judge が本当に baseline の失敗を検出できるかの教材
- 平均値だけでなく重大ケースを見る必要性の説明
