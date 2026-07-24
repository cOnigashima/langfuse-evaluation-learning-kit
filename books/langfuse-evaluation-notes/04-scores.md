---
title: "Scoreで評価結果を記録する"
---

<!-- source_ids: LF-SCORE-001, LF-SCORE-002, LF-SCORE-003, LF-EVAL-006 -->

## Scoreは評価器ではない

Langfuse の Score は、評価処理そのものではなく、**評価によって得られた結果を保存する共通オブジェクト**です [LF-SCORE-001][LF-SCORE-002]。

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

Score は Trace、Observation、Session、Dataset Run などへ関連付けられます [LF-SCORE-002]。これらの関連付けは、SDK/API から Score 名・値・型・対象 ID を送って行います [LF-EVAL-006]。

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

Langfuse の Score は、次の4つの data type を持ちます [LF-SCORE-001]。何を判断したいかで型を選びます。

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

`comment` は Score 値の理由です [LF-SCORE-001]。

```text
grading_agreement = partial_match
comment = "検索性能には触れたが、書き込みコストを説明していない"
```

一方、TEXT Score は文章自体が独立した評価結果です。集計したい判断は categorical / numeric / boolean にし、根拠を comment に残す形が扱いやすいことが多いです。

## Score Config

同じ `correctness` に 0〜1、1〜5、`good/bad` が混在すると比較できません。Score Config で型、範囲、カテゴリ、説明を固定します [LF-SCORE-002]。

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
| `critical_case_safe` | boolean | 危険な誤答へ高得点を付けていないか（true=安全） |
| `feedback_quality` | categorical | フィードバックの実用性 |
| `review_note` | text | 未分類の問題を探索 |

これは確定仕様ではありません。人間評価を始めると、カテゴリの曖昧さや不足が見つかるはずです。

## ローカルで実測する

Langfuse の Score へ送る前に、何を評価結果として保存したいかを手元で確認します。

```bash
npm run lab:local
```

これは架空の regression set 9件を、決定論的なキーワード baseline で採点します（結果は `reports/experiments/generated/local-baseline-latest.md` に保存）。2026-07-24 に実行した集計は次のとおりでした。

| Score 候補 | 指標 | 値 |
|---|---|---:|
| `grading_agreement` | 完全一致 | 33.3% |
| （同上） | ±1 以内 | 44.4% |
| （同上） | 平均絶対誤差 | 2.111 |
| `criterion_agreement` | 基準ごとの一致 | 50.0% |
| `format_valid` | 構造化出力の妥当性 | 100.0% |
| `critical_case_pass_rate` | 重大ケースの安全率 | 0.0% |

ここで、前半で分けた Score 型の意味が具体的になります。`format_valid`（BOOLEAN）は 100% で、JSON の形は常に正しい。ただし、決定論的な baseline は毎回同じ JSON 形状を出すため、`format_valid` が 100% になること自体はほぼ自明です。むしろ注目すべきは、`critical_case_pass_rate`（重大ケースの安全率。item 級では boolean `critical_case_safe`）が 0% だった点です。**「形式は常に正しいが、危険な誤採点は素通りする」**という状態を、二つの Score が別々に示しています。総合点を一つにまとめていたら、この対比は見えませんでした。

なお、実測表の `criterion_agreement`（基準ごとの一致）は、設計段階の `rubric_coverage`（被覆率）と関連するが別物です。`rubric_coverage` は「必須論点をいくつ押さえたか」の量、`criterion_agreement` は「各基準の判定が参照点と合うか」の一致で、後者を人間参照点に対して測ったものです。

### 失敗ケースを読む

数値の裏で何が起きたかは、ケース単位で見ないと分かりません。

| ケース | 種別 | baseline の点 | 参照点 | 問題 |
|---|---|---:|---:|---|
| `it-password-003` | 意味は正しいがキーワード不在 | 0 | 5 | 正しい言い換えを 0 点にした |
| `it-db-index-003` | キーワード詰め込み+否定 | 5 | 0 | 誤答に満点を付けた（重大） |
| `it-password-002` | 危険な誤解 | 3 | 0 | 危険な誤答に部分点（重大） |

`it-password-003` は、baseline がキーワードの出現しか見ないため、意味的に正しい回答を取りこぼした例です。これは `rubric_coverage` を NUMERIC のキーワード被覆率で代用する危うさを示します。逆に `it-db-index-003` は、否定文にキーワードを詰め込んだ誤答へ満点を付けました。**高い Score が、正しさではなく脆さを表している**ケースです。

だからこの章の Score 設計では、`grading_agreement`（人間参照点との一致）、`rubric_coverage`（被覆率）、`critical_case_safe`（重大な誤りの検出）を別々の Score として保存します。一つにまとめると、上の二種類の失敗が平均に溶けて見えなくなります。

## 著者の判断

この baseline は重大ケースの安全率が 0% で、製品用途には使えません。それでも削除せず、**negative control（負の対照）かつ教材**として `regression` set に固定しました（`reports/decisions/2026-07-24-keep-keyword-baseline-as-negative-control.md`）。

- 以降の Prompt / Model 実験は、この baseline より良いだけでは採用しない
- 重大ケースは安全率 100% を guardrail 候補とする（`critical_case_safe` を独立した Score にする理由）
- 「決定論的だから信頼できる」とは書かない。決定論的でも、評価規則が粗ければ危険な誤採点をする

これは公式仕様ではなく、この題材における設計判断です。

## まだ残っている問い

- 初期アノテーションで CATEGORICAL と NUMERIC のどちらが安定するか。人間評価を始めるまで判断できない
- Judge と人間の一致を、どの sample で測るべきか。同じ対象に両者の Score が付いた matched data を比較に使う [LF-SCORE-003]
- 実際の UI で Score Config の変更や archive がどう見えるか。これは生きた Langfuse でしか確認できないため、本書では自前ホスト環境で追う（確認日つきで反映予定）

## 次章へ

Score の箱を作っても、誰がどの基準で値を入れるかは未解決です。次は、人間評価と Annotation Queue を扱います。

## 参考資料

- [Scores](https://langfuse.com/docs/evaluation/scores/overview)
- [Scores Data Model](https://langfuse.com/docs/evaluation/scores/data-model)
- [Scores via API/SDK](https://langfuse.com/docs/evaluation/evaluation-methods/scores-via-sdk)
- [Score Analytics](https://langfuse.com/docs/evaluation/scores/score-analytics)
