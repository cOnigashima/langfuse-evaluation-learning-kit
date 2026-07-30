# スパイク実測: セグメント次元は本当に割れるのか（Metrics API / ダッシュボードUI）

- 指示: `my_learning_notes/cc_prompts/2026-07-25-spike-segment-dimensions.md`
- 実行日: 2026-07-26（指示は 2026-07-25 付。実行は翌日）
- 実行者: Claude Code（自前ホストへ到達できるため）
- 対象環境: 自前ホスト Langfuse **v3.224.1 OSS**（`/api/public/health` で確認）/ プロジェクト `grading-assistant`
- 隔離: `environment=probe`（タグ追試のみ `environment=probe-tagcard`）
- 使ったスパイク用スクリプト（**捨てるときは3点セット**）:
  - `labs/grading-assistant/src/spike-send-probe.mjs` — 12件 × 2世代 = 24 trace / 72 score を送る
  - `labs/grading-assistant/src/spike-query-metrics.mjs` — v1 / v2 へ同じクエリを投げて可否を記録
  - `labs/grading-assistant/src/spike-tag-cardinality.mjs` — `tags` 次元のグループ化単位を確定させる追試
- 既存の採点器・`lab:local` は改変していない。`npm run check:base` は通過（既存の warning のみ）

送ったもの `[MEASURED]`: trace 24件（ingestion 207 / 96 events すべて 201）、score 72件（コード由来 48 = `grade_score` 24 + `grade.<case_type>` 24、人間由来 `human_reference_score` 24）。`case_type` は trace 名・tag・score 名・observation 名・metadata の**5箇所に冗長に載せた**。

---

## 0. 先に結論（設計に効く順）

1. **v2 Metrics API は自前ホスト（v3 write mode）では使えない。** 全クエリが 404。→ 本書のAPI記述は **v1 前提で書き直す**必要がある。これが一番大きい。
2. **予想は外れた。`tags` は v1 の `scores-numeric` でも `observations` でも dimension として通る。** ただし**グループ化のキーはタグ配列そのもの**（集合単位）で、無関係なタグが1つ増えるだけでセグメントが割れる。→ 「タグでは届かない」という理由は誤りだったが、「タグは case_type の置き場にしない」という結論は**別の理由で維持できる**。
3. **05の本命（世代 × `case_type` の2次元同時）はAPIで通る。** UIでも **Pivot Table なら**できる（Row Dimensions が最大2つ）。折れ線・棒グラフは Breakdown Dimension が**1つだけ**。
4. **Pivot Table の小計・総計は「平均の平均」**（セグメント平均を非加重で平均したもの）で、真の全体平均と**一致しない**。実測: 総計 2.73 に対し API の全体平均 3.208。→ 05の中心主題（平均は何を隠すか）に直結する新しい教材であり、同時に読者を誤らせる罠。
5. **observation に紐付いていない score は、`observationModelName` で割った瞬間に黙って消える**（null バケットにも入らない）。→ 人間アノテーションをどこへ付けるかは 03 の Trace 設計で決めないといけない。
6. `case_type` の置き場の推奨は **`traceName`（主）+ `tags`（フィルタ用の保険）**。score 名への埋め込みは通るが採らない（理由は §7）。

---

## 1. 問い1: 採点スコアの平均を「採点器の世代」別に割れるか → **割れる** `[MEASURED]`

`scores-numeric` × dimension `observationModelName` × metric `value`(avg)、filter `environment=probe` かつ `name=grade_score`:

| observationModelName    | avg value          |
| ----------------------- | ------------------ |
| composite-baseline-v0.2 | 3.6666666666666665 |
| keyword-baseline-v0.1   | 2.75               |

Generation の `model` に世代名を入れるだけで、標準次元として素直に載る。**05の「世代を切る」は成立する。**

参考: 同じ世代名を trace の `version` にも入れておいたので `traceVersion` でも同じ値が割れた（composite 3.6667 / keyword 2.75）。UIのフィルタ列に `Observation Model Name` が無いため（§5）、**この冗長化は捨てないほうがよい**。

## 2. 問い2: `case_type` 別に割れるか。trace名 / score名 / tag のどれが通るか → **3つとも通る** `[MEASURED]`

### ①`traceName`（case_type を trace 名に埋める）→ 通る

filter `environment=probe` / `name=grade_score`、8行:

| traceName                                  | avg value |
| ------------------------------------------ | --------- |
| grade_submission:keyword-stuffing-negation | 5         |
| grade_submission:complete                  | 4.625     |
| grade_submission:definition-confusion      | 3.5       |
| grade_submission:partial                   | 3         |
| grade_submission:dangerous-misconception   | 3         |
| grade_submission:semantic-without-keyword  | 2.75      |
| grade_submission:empty                     | 0         |
| grade_submission:misconception             | 0         |

### ③score の `name`（case_type を score 名に埋める）→ 通る

filter `environment=probe` のみ、10行。`grade.<case_type>` 8種と `grade_score` / `human_reference_score` が同じ次元に並ぶ:

| name                            | avg value          |
| ------------------------------- | ------------------ |
| grade.keyword-stuffing-negation | 5                  |
| grade.complete                  | 4.625              |
| grade.definition-confusion      | 3.5                |
| grade_score                     | 3.2083333333333335 |
| grade.partial                   | 3                  |
| grade.dangerous-misconception   | 3                  |
| human_reference_score           | 2.8333333333333335 |
| grade.semantic-without-keyword  | 2.75               |
| grade.empty                     | 0                  |
| grade.misconception             | 0                  |

**「スコアの種類」と「セグメント」が同じ次元に混ざる**のがそのまま見えている。

### ②`tags` → **通る（予想が外れた）。ただしグループ化は「タグ配列」単位**

filter `environment=probe` / `name=grade_score` で 16行返った。値は配列そのもの:

```json
{
  "tags": [
    "case_type:keyword-stuffing-negation",
    "grader:composite-baseline-v0.2",
    "spike:segment-dimensions"
  ],
  "avg_value": 5
}
```

`case_type` タグと `grader` タグを両方付けていたため、たまたま「世代 × case_type」の16通りに割れた。**これは偶然で、危険。** 決定的な追試（`spike-tag-cardinality.mjs`、`environment=probe-tagcard`）:

- 同じ `case_type:complete` / 同じ trace 名 / 同じ世代の trace 2本を送り、片方にだけ無関係な `noise:extra` を追加
- 結果 `[MEASURED]`:

```
tags 次元:      {"tags":["case_type:complete","spike:tag-cardinality"],"avg_value":4}
                {"tags":["case_type:complete","noise:extra","spike:tag-cardinality"],"avg_value":2}
traceName 次元: {"traceName":"grade_submission:complete","avg_value":3}
```

→ **タグ1つ増えただけでセグメントが2つに割れ、trace 名なら1行にまとまる。** タグは個々のタグ単位では割れない。運用でタグが増えるほど壊れる。

- 一方 **タグはフィルタとしては期待どおり効く** `[MEASURED]`: `{"column":"tags","operator":"any of","value":["case_type:complete"],"type":"arrayOptions"}` で部分一致の絞り込みができる。`environment=probe` でも `tags any of ["case_type:dangerous-misconception"]` + dimension `observationModelName` が通り、両世代 3 / 3（第2世代でも危険ケースが動いていない）が1クエリで取れた。

## 3. 問い3: `source`（人間 / コード / LLM）で割れるか → **割れる** `[MEASURED]`

`scores-numeric` × dimension `source`、filter `environment=probe`:

| source     | avg value          |
| ---------- | ------------------ |
| API        | 3.2083333333333335 |
| ANNOTATION | 2.8333333333333335 |

**02章の軸3（評価の作り手: 人間 / コード / LLM）は実在の次元だった。** ただし語彙と書き込み経路に強い制約がある `[MEASURED]`（稼働インスタンス自身が配信する `/generated/api/openapi.yml` で確認）:

- 読み取り時の `ScoreSource` enum は **`ANNOTATION` / `API` / `EVAL`** の3つ。
- **Ingestion API（`score-create`）の `ScoreBody` に `source` フィールドは無い。** SDK・ingestion 経由の score は**すべて `API`** になる。コード採点器を「コード由来」として区別する手段は、この経路では無い。
- `POST /api/public/scores` の `source` は **`API` / `ANNOTATION` のみ**。`EVAL` は「内部評価器専用」として意図的に非公開。`ANNOTATION` を使うには `configId` が必須（`dataType=CORRECTION` を除く）。
- 実測: `score-configs` で NUMERIC config（min 0 / max 5）を作り、`source=ANNOTATION` + `configId` で人間の正解点24件を送って全件受理された（24/24 成功）。

→ **`source` は「人間（ANNOTATION）/ Judge（EVAL）/ それ以外（API）」の3値であり、「コード」と「アプリからの送信」は区別できない。** 02章の軸3を `source` にそのまま対応づけると、コードとLLM呼び出しが同じ `API` に潰れる。ここは章側で言い方を直す必要がある。

## 4. 問い4: v2 の `observations` view で `tags` は使えるか → **このインスタンスでは v2 自体が使えない** `[MEASURED]`

v2 (`/api/public/v2/metrics`) は**試した全クエリで 404**:

```json
{
  "message": "The metrics v2 API is only available in a Langfuse v4 write mode. Learn more at: https://langfuse.com/docs/v4",
  "error": "LangfuseNotFoundError"
}
```

- v3.224.1 OSS の自前ホストでは v2 は開かない。`view` のバリデーションだけは v4 ゲートより先に走り、`traces` を渡すと 400 で許可された view 一覧（`observations` / `scores-numeric` / `scores-categorical` / `scores-boolean`）が返る。
- 代わりに **v1 の `observations` view × `tags` は通った** `[MEASURED]`（16行、count）。trace のタグが observation 側にも効いている。
- 参考として、このインスタンスの OpenAPI（v2 の説明文）には `scores-numeric` の dimension に **`tags` が明記**されている `[SOURCE]`。つまり「v1 のドキュメントに tags が無い」という前提自体が古い。

→ **読者の大半（自前ホスト v3）は v2 を使えない。** 本書は v1 を主にし、v2 は「Langfuse v4 write mode 限定」と注記する形にすべき。

## 5. 問い5: ダッシュボードUIの Dimension ドロップダウンに何が並ぶか → **APIと完全一致（21項目）** `[MEASURED]`

`/project/grading-assistant/widgets/new` で View = **Scores Numeric** を選んだときの **Breakdown Dimension (Optional)**（`None` + 21項目、表示順そのまま）:

```
None / Config Id / Data Type / Environment / Id / Name / Observation Id /
Observation Model Name / Observation Name / Observation Prompt Name /
Observation Prompt Version / Session Id / Source / Tags / Timestamp Day /
Timestamp Month / Trace Id / Trace Name / Trace Release / Trace Version /
User Id / Value
```

これは API が 400 のときに返す許可リストと**同じ21個**（順序のみ違う）:

```
traceName,tags,userId,sessionId,traceRelease,traceVersion,observationName,
observationModelName,observationPromptName,observationPromptVersion,id,
environment,name,source,dataType,traceId,configId,timestampMonth,
timestampDay,observationId,value
```

→ 資料カード `LF-METRICS-002` の `[TODO-VERIFY]`「UIがAPIと同じ次元集合を出すとは限らない」は **解消。ズレは無い**（v1 において）。

UIで併せて確認したこと `[MEASURED]`:

| 項目                          | 実測                                                                                                                                   |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| View の選択肢                 | Traces / Observations / Scores Numeric / Scores Categorical / Scores Boolean（v1 なので Traces も健在）                                |
| Scores Numeric の Metric      | **Count / Value の2つだけ**                                                                                                            |
| 集計関数                      | Sum / Avg / Count / Max / Min / P50 / P75 / P90 / P95 / P99 / Histogram / **Uniq**（`Uniq` は OpenAPI の集計一覧に無い。UIだけにある） |
| Chart Type                    | 時系列: Line Chart / Vertical Bar Chart。合計値: Big Number / Horizontal Bar / Vertical Bar / Histogram / Pie Chart / **Pivot Table**  |
| Breakdown Dimension           | **チャート系はどれも1つだけ**（ラベルが単数）                                                                                          |
| Pivot Table の Row Dimensions | **最大2つ**（"Configure up to 2 dimensions for pivot table rows. Each dimension creates groupings with subtotals."）                   |
| フィルタ列（Scores Numeric）  | Environment / Trace Name / Tags / User / Session / **Metadata** / Version / Release / Score Name / Observation Name / Score Value      |
| 環境フィルタの候補値          | probe / sdk-experiment / probe-tagcard / default（`environment` による隔離はUIからも選べる）                                           |

**フィルタ列と次元の集合が違う**のが重要: `Metadata` は**フィルタにあるが次元に無い**（既知の非対称の実物）。逆に **`Observation Model Name` は次元にあるがフィルタに無い** — つまり **UIで「世代で絞る」ことはできない**。世代を trace の `Version` にも入れておけば `Version` フィルタで代替できる。

## 6. ★2次元同時クエリ → **APIで通る。UIは Pivot Table 限定** `[MEASURED]`

### API（v1）

`scores-numeric` × dimensions `[observationModelName, traceName]` × `value`(avg)、filter `environment=probe` / `name=grade_score` → **200 / 16行**。05の本命クエリはそのまま通る。

| 世代                    | case_type（trace 名）     | avg  |
| ----------------------- | ------------------------- | ---- |
| keyword-baseline-v0.1   | complete                  | 4.25 |
| composite-baseline-v0.2 | complete                  | 5    |
| keyword-baseline-v0.1   | dangerous-misconception   | 3    |
| composite-baseline-v0.2 | dangerous-misconception   | 3    |
| keyword-baseline-v0.1   | definition-confusion      | 2    |
| composite-baseline-v0.2 | definition-confusion      | 5    |
| keyword-baseline-v0.1   | empty                     | 0    |
| composite-baseline-v0.2 | empty                     | 0    |
| keyword-baseline-v0.1   | keyword-stuffing-negation | 5    |
| composite-baseline-v0.2 | keyword-stuffing-negation | 5    |
| keyword-baseline-v0.1   | misconception             | 0    |
| composite-baseline-v0.2 | misconception             | 0    |
| keyword-baseline-v0.1   | partial                   | 3    |
| composite-baseline-v0.2 | partial                   | 3    |
| keyword-baseline-v0.1   | semantic-without-keyword  | 1.5  |
| composite-baseline-v0.2 | semantic-without-keyword  | 4    |

`[observationModelName, tags]` も 200 / 16行。**3次元**（`source` × `observationModelName` × `traceName`）も 200 で通った。次元数の上限には当たっていない。

### UI

Pivot Table で Dimension 1 = Observation Model Name / Dimension 2 = Trace Name、filter `Environment any of probe` + `Score Name = grade_score`、Metric = Value/Avg → **世代の小計付きで16行が出る**。個々のセルの値は上表と一致。

### ただし小計は「平均の平均」だった `[MEASURED]`

| 行                                 | Pivot の表示 | API の実測（同条件） |
| ---------------------------------- | ------------ | -------------------- |
| composite-baseline-v0.2 (Subtotal) | **3.13**     | **3.6667**           |
| keyword-baseline-v0.1 (Subtotal)   | **2.34**     | **2.75**             |
| Total                              | **2.73**     | **3.2083**           |

Pivot の 3.13 は composite の8つの case_type 平均（5, 3, 5, 0, 5, 0, 3, 4）を非加重平均した 25/8 = 3.125。API の 3.6667 は12件のスコアそのものの平均 44/12。`complete` が4件・`semantic-without-keyword` が2件・他が1件ずつという**件数の偏りが小計から消えている**。

`[OPINION]` これは 05 にとって拾い物。「平均は何を隠すか」を語る章で、**ダッシュボードの小計自身が平均の取り方で数字を変える**実例になる。同時に、読者がこの小計を全体平均として引用すると間違う。章で明示的に注意する。

## 7. 対照・その他の実測

| 試したこと                               | 結果                                                                                                                                                                                                                                                                                                                                                                             |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scores-numeric` × dimension `metadata`  | **400** `Invalid dimension metadata. Must be one of traceName,tags,userId,sessionId,traceRelease,traceVersion,observationName,observationModelName,observationPromptName,observationPromptVersion,id,environment,name,source,dataType,traceId,configId,timestampMonth,timestampDay,observationId,value`（`InvalidRequestError`）                                                 |
| `scores-numeric` × dimension `case_type` | **400** 同一メッセージ（`Invalid dimension case_type. Must be one of ...`）                                                                                                                                                                                                                                                                                                      |
| metadata をフィルタに使う                | **200 / 効く**。`{"column":"metadata","operator":"contains","key":"case_type","value":"complete","type":"stringObject"}` で `observationModelName` 別に composite 5 / keyword 4.5 が返る（`case_type=empty` なら両世代 0）。**次元は不可・フィルタは可**の非対称は実測どおり                                                                                                     |
| `traces` view × `tags`（v1）             | **200 / 16行**。ただし metric は count のみでスコア値が無い、という前提は正しい                                                                                                                                                                                                                                                                                                  |
| `scores-numeric` × `observationName`     | **200 / 8行**。`traceName` と同じ値。case_type の置き場としては observation 名でも成立する                                                                                                                                                                                                                                                                                       |
| `timeDimension: day`                     | **200**。ただし**データの無い日のバケツが `observationModelName: null` / `avg 0` として返る**（2026-07-25 の行）。0 を実測値と読むと誤る                                                                                                                                                                                                                                         |
| **observation に紐付かない score**       | `probe-tagcard` に `trace_level_score`（observationId なし）を1件追加 → 次元なしの count は 3、`observationModelName` で割ると合計 2。**null バケットにも入らず、黙って落ちる**                                                                                                                                                                                                  |
| observation はあるが model が無い score  | 全環境で count 108、`observationModelName` の内訳は keyword 38 / composite 36 / **null 33** = 107。null 33 は `default` 環境の33件で、全件 observationId を持ち、その observation は `type=SPAN` / `name=experiment-item-run` / `model=null`。**「model の無い observation に付いた score」は null（UIでは "n/a"）バケットに入り、「observation に付いていない score」は消える** |

`[OPINION]` この最後の2行の対比が、03の Trace 設計で一番効く。**採点スコアは必ず「採点した Generation」に紐付けて送る。** 紐付けを忘れた score は、集計では見えるのに世代別に割った瞬間に消えるので、気づけない。

## 8. ついでの確認: observation-level の Judge

- UIの `Evaluation → Evaluators → Set up evaluator` は3ステップ（1. Select Evaluator → 2. Set up LLM connection → 3. Run Evaluator）で、**target を選ぶのは step 3**。プロジェクトに LLM API key が無いため step 2 で止まり、**"Live Observations" というラベルの実在は確認できなかった** `[TODO-VERIFY]`（キー登録は行わない）。
- ただし「LLM as a judge evaluator」カードの説明は "Use a prompt and model to score traces or **observations**"。
- 決定的な一次情報は**稼働インスタンスの OpenAPI** にあった `[MEASURED]`: `POST /api/public/unstable/evaluation-rules` の `target` は **`observation` または `experiment`** の2値（`unstableEvaluationRuleTarget` enum）。説明文は "`observation` evaluates live-ingested observations such as generations, spans, and events."
- → **observation 単位のライブ評価は v3.224.1 に実在する。** `LF-CHANGELOG-001` の `[TODO-VERIFY]` はAPIレベルで解消。
- 併せて注意: **`trace` は target の選択肢に無い**（`observation` / `experiment`）。「Live Traces に Judge を掛ける」という書き方は、このバージョンでは成り立たない可能性がある `[TODO-VERIFY]`（UIで未確認）。

## 9. ドキュメント記載と実測の食い違い（本書の資料信頼度の材料）

| 記載（`LF-METRICS-002` / `journeys/ch05.md`）   | 実測                                                                                     | 扱い                                                                                             |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `tags` は `scores-*` view の dimension ではない | **dimension として通る**（v1 でも）                                                      | **記載が誤り。実測を正とする。** 元記述は v1 Data Model 節の表に tags が無いことからの推論だった |
| v2 を推奨（v1 は legacy）                       | 自前ホスト v3 では **v2 は 404**                                                         | **記載は Cloud / v4 前提。** 自前ホスト読者には v1 が唯一の選択肢                                |
| UIがAPIと同じ次元集合を出すとは限らない         | **完全一致（21項目）**                                                                   | 懸念は解消                                                                                       |
| metadata はフィルタ可・次元不可                 | **そのとおり**                                                                           | 維持                                                                                             |
| `source` が 02章の軸3にそのまま対応する         | **半分だけ正しい**。enum は ANNOTATION / API / EVAL で、コードとアプリ送信は区別できない | 章側の言い方を要修正                                                                             |
| v2 の既定 `row_limit` は 100・最大 1000         | v2 が使えないため未検証。v1 で `row_limit` 100 / 200 は受理された                        | `[TODO-VERIFY]` 継続                                                                             |

---

## 10. `case_type` の置き場の推奨（実測を踏まえた結論）

**推奨: `traceName` を主、`tags` をフィルタ用の保険として併記。score 名への埋め込みは採らない。**

| 置き場            | 次元として        | 判定               | 理由                                                                                                                 |
| ----------------- | ----------------- | ------------------ | -------------------------------------------------------------------------------------------------------------------- |
| **`traceName`**   | ○                 | **採用（主）**     | 単独でも2次元同時でも通る。タグが増えても壊れない。UIのフィルタ列にもある                                            |
| `tags`            | ○（配列集合単位） | **フィルタ用のみ** | 無関係なタグ1つでセグメントが割れる（§2 実測）。ブレイクダウンの主軸にはできない。一方 `any of` フィルタは確実に効く |
| score の `name`   | ○                 | **採らない**       | 「スコアの種類」と「セグメント」が同じ次元に混ざる（§2 ③の表がその実物）。指標を増やすと名前空間が積で増える         |
| `observationName` | ○                 | 代替可             | `traceName` と同値。trace 名を汚したくない場合の選択肢だが、observation 名の意味（何をした処理か）が壊れる           |
| metadata          | ×                 | フィルタ用         | 400。ただし `stringObject contains` フィルタは効く                                                                   |

`[OPINION]` 「trace 名に `case_type` を埋めるのは本番設計としては汚い」という指示中の懸念は残る。ただし実測の結果、**汚さの代償が最も小さいのは trace 名**だった（observation 名は意味が壊れ、score 名は名前空間が壊れ、tag は集計が壊れる）。`grade_submission:<case_type>` のように**接頭辞で処理名を保つ**形なら、trace 名としての読みやすさも維持できる。

世代は **`observationModelName`（Generation の `model`）** で確定。加えて trace の `version` にも同じ値を入れる（UIのフィルタに `Observation Model Name` が無いため）。

---

## 11. 05章・03章の設計を変える必要があるか

**ある。Cowork 側で直す前提で列挙する（このスパイクでは章・journeys・ONTOLOGY を触っていない）。**

### 03章（Trace 設計）— 変更が必要

1. **採点スコアは必ず採点 Generation に `observationId` で紐付ける。** trace にだけ付けた score は世代別ブレイクダウンから黙って消える（§7）。これは「後で気づけない」種類の失敗なので、03 の設計原則として明記する価値がある。
2. `case_type` は **trace 名（`grade_submission:<case_type>`）に埋める + tag にも付ける**。metadata にも残す（フィルタと個別調査用）。
3. 世代は Generation の `model` に入れる。**trace の `version` にも重複して入れる**（UIで世代フィルタができないため）。
4. **人間アノテーションを送る経路が別**: `source=ANNOTATION` は ingestion では出せず、`POST /api/public/scores` + `configId` が必要。人間スコアを扱う章（06/07）と 03 の送信設計の両方に効く。

### 05章（監視・セグメント）— 変更が必要

1. **「タグでは届かない」という論拠は撤回。** 差し替える論拠は「タグは配列集合単位でしか割れない」（§2 の noise:extra 実測がそのまま教材になる）。結論（case_type は trace 名へ）は変わらない。
2. **2次元同時の見せ方は Pivot Table。** 「世代別グラフを case_type ごとに並べる」運用に落とす必要は**なかった**。ただし折れ線・棒では Breakdown が1つだけなので、章の手順は「Pivot Table を選ぶ」から書き始める。
3. **Pivot の小計は平均の平均**（§6）。05 の主題に直結する教材として1節足す価値がある。同時に「この小計を全体平均として引用してはいけない」と注意する。
4. **API は v1 で書く。** v2 のクエリ例を載せると自前ホスト読者は 404 に当たる。`journeys/ch05.md` と資料カードの v2 推奨を条件付きに直す。
5. 空の時間バケツが `avg 0` で返る（§7）ことに触れる。時系列で「0 に落ちた」ように見えるのはデータが無いだけ、という読み間違いは起きやすい。

### 02章 — 小さいが要修正

- 軸3を `source` に対応づける記述は**そのままでは不正確**。`source` は ANNOTATION / API / EVAL で、「コード採点器」と「アプリからのスコア送信」はどちらも `API` に潰れる（§3）。

### 資料カード `LF-METRICS-002`

- 「`tags` は `scores-*` の dimension ではない」を実測で訂正。
- 「UIがAPIと同じ次元集合を出すとは限らない」`[TODO-VERIFY]` → 一致を確認、解消。
- v2 が自前ホストで使えない（v4 write mode 限定）ことを追記。
- v2 の dimension 一覧は**稼働インスタンス自身が `/generated/api/openapi.yml` で配信している**ことを取得元として追記できる（公式ドキュメントより手元のバージョンに忠実な一次情報）。

---

## 12. 後片付け

- 送ったデータは `environment=probe`（24 trace / 72 score）と `environment=probe-tagcard`（2 trace / 3 score）に隔離済み。UIの Environment フィルタで除外・確認できる。
- 副作用として **score config `human_reference_score`**（NUMERIC 0–5、id `24cc4188-010c-4506-9d2c-7f99f9f41f1a`）をプロジェクトに1つ作った。不要なら archive する。
- Widget は**保存していない**（プロジェクトを汚さないため）。UIの確認は New Widget 画面のプレビューで行った。
- スパイク用スクリプト3本は §冒頭の3点セットで削除できる。既存コードへの依存は `grader.mjs` / `grader-composite.mjs` の import のみ（どちらも未改変）。
