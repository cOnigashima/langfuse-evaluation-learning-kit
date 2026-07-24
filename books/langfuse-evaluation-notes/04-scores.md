---
title: "Scoreで評価結果を記録する"
---

<!-- source_ids: LF-SCORE-001, LF-SCORE-002, LF-SCORE-003, LF-EVAL-006 -->

## Scoreは評価器ではない

Langfuse の Score は、評価処理そのものではなく、**評価によって得られた結果を保存する共通オブジェクト**です。

```text
人間レビュー ─┐
LLM Judge    ├─→ Score
コード検証   ┤
ユーザー評価 ─┘
```

例えば、自由記述採点の結果を専門家が確認し、「点数は部分的に一致した」と判断した場合、概念的には次のような Score を残します。

```json
{
  "name": "grading_agreement",
  "value": "partial_match",
  "dataType": "CATEGORICAL",
  "comment": "主要論点は一致したが、トレードオフへの部分点が不足"
}
```

## 何に付けるか

Score は Trace、Observation、Session、Dataset Run などへ関連付けられます。

採点アプリでは、最初に次を考えます。

| 対象 | Score の例 |
|---|---|
| Trace 全体 | `grading_agreement`、`overall_quality` |
| LLM Generation | `rubric_coverage`、`feedback_helpfulness` |
| parse Observation | `format_valid` |
| Session | 複数問を通した `learning_goal_achieved` |
| Dataset Run | `average_agreement`、`critical_case_pass_rate` |

総合評価を Trace に付ければ十分な場合もあります。しかし、検索、生成、parse、後処理を分離して改善したいなら、対象 Observation へ直接付けたほうが原因に近づきます。

## 4つの型

### NUMERIC

連続値や段階値です。

```text
feedback_quality = 4
rubric_coverage = 0.75
```

0.7 と 0.8 の違いをレビュアーが一貫して説明できないなら、見かけ上の精密さだけが増えます。

### CATEGORICAL

定義済みのカテゴリです。

```text
grading_agreement = match / partial_match / mismatch
```

自由記述採点の初期段階では、数値よりカテゴリのほうがルーブリックを共有しやすい場合があります。

### BOOLEAN

合格・不合格です。

```text
format_valid = true
required_fields_present = true
```

命名では、可能なら `true` が望ましい状態になるよう揃えると、集計が読みやすくなります。

### TEXT

自由記述のレビューです。

```text
review_note = "結論は正しいが、例外条件への言及がない"
```

探索初期に便利ですが、そのまま平均や一致率へ使いにくいので、失敗分類が見えてきたら CATEGORICAL へ移すことを検討します。

## commentとTEXT Score

`comment` は Score 値の理由です。

```text
grading_agreement = partial_match
comment = "検索性能には触れたが、書き込みコストを説明していない"
```

一方、TEXT Score は文章自体が独立した評価結果です。集計したい判断は categorical / numeric / boolean にし、根拠を comment に残す形が扱いやすいことが多いです。

## Score Config

同じ `correctness` に 0〜1、1〜5、`good/bad` が混在すると比較できません。Score Config で型、範囲、カテゴリ、説明を固定します。

```yaml
name: grading_agreement
dataType: CATEGORICAL
categories:
  - match
  - partial_match
  - mismatch
```

Config を作る前に、何を判断するための Score かを決めます。Score 名を増やすこと自体が評価設計ではありません。

## このケースの初期案

| Score | 型 | 目的 |
|---|---|---|
| `grading_agreement` | categorical | 人間の点数との一致 |
| `rubric_coverage` | numeric | 必須論点の被覆率 |
| `format_valid` | boolean | 構造化出力の妥当性 |
| `feedback_quality` | categorical | フィードバックの実用性 |
| `review_note` | text | 未分類の問題を探索 |

これは確定仕様ではありません。人間評価を始めると、カテゴリの曖昧さや不足が見つかるはずです。

## ローカルで見る

```bash
npm run lab:local
```

出力には、ケースごとの provisional score と、`rubricCoverage`、`formatValid` が含まれます。Langfuse の Score へ送る前に、何を評価結果として保存したいかを手元で確認します。

## 次章へ

Score の箱を作っても、誰がどの基準で値を入れるかは未解決です。次は、人間評価と Annotation Queue を扱います。

## 参考資料

- [Scores](https://langfuse.com/docs/evaluation/scores/overview)
- [Scores Data Model](https://langfuse.com/docs/evaluation/scores/data-model)
- [Scores via API/SDK](https://langfuse.com/docs/evaluation/evaluation-methods/scores-via-sdk)
- [Score Analytics](https://langfuse.com/docs/evaluation/scores/score-analytics)
