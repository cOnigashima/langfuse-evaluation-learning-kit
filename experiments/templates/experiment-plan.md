# Experiment Plan: <ID>

## 状態

`planned | running | completed | abandoned`

## 問題

何が分からないため、この実験が必要なのか。

## 仮説

変更 X により、指標 Y が改善する。理由は Z である。

## 独立変数

今回変更する一つの主要因。

## 固定条件

- Dataset / version / split:
- Prompt:
- Model / provider / version:
- Generation config:
- Evaluator / version:
- Runtime / SDK:

## 比較対象

| Variant | Difference |
|---|---|
| control | |
| candidate | |

## 指標

### Primary

### Guardrail

### Diagnostic

## 成功条件

結果を見る前に書く。

## 重大ケース

絶対に壊してはいけないケースと、その理由。

## 予想される失敗

## 実行方法

```bash
# reproducible command
```

## 結果の保存先

`reports/experiments/<id>.md`
