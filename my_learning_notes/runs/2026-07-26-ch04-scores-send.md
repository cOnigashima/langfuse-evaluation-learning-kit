# 実測: 04章の Score 設計を実際に送って確定させる

- 指示: `my_learning_notes/cc_prompts/2026-07-26-ch04-send-scores.md`
- 実行日: 2026-07-27（指示は 2026-07-26 付。実行は翌日）
- 実行者: Claude Code（自前ホストへ到達できるため）
- 対象環境: 自前ホスト Langfuse **v3.224.1 OSS**（`/api/public/health` で確認）/ プロジェクト `grading-assistant`
  - **注意: ClickHouse はフローティングタグ（`clickhouse/clickhouse-server`）で 26.7.1 に上がっていた**（§8。前回スパイク時のバージョンは記録がなく不明）
  - 実行開始時に Langfuse スタックが停止していたため `docker compose up -d`（`~/Documents/GitHub/langfuse`）で起動してから実測した
- 隔離: `environment=probe-scores` / tag `spike:ch04-scores`（スパイクの `probe` / `probe-tagcard` とも本番用とも混ざらない）
- 使ったスパイク用スクリプト: `labs/grading-assistant/src/spike-send-scores.mjs` **1本**（送信＋検証クエリ。`--send-only` / `--query-only` あり）
  - **捨てるときはこの1本だけ削除する。** `grader.mjs` へ足した補助関数 `isScoreInRange` / `hasConsistentPointTotal`（と `grader.d.mts` の型宣言）は 04 の本実装でも使うため残す。既存 export `isValidGradingOutput` はシグネチャ不変（内部を2関数の AND に置き換え。判定は等価）
- 既存の採点器・`lab:local`・`lab:baseline-v2` は改変していない。`npm run check:base` は通過（既存 warning ＋ planned-paths の解消済み宣言1件のみ。宣言は指示ファイルから外した）

送ったもの `[MEASURED]`: trace 24件（12 case × 2世代）。ingestion 207 / **102 events**（trace 24 + generation 24 + コード由来 score 54）。REST `/api/public/scores` 98件（**ok=98 / failed=0**）。score 合計 152。構造は 03 の設計どおり: trace 名 `grade_submission:<case_type>` / Generation `grade_answer`（`model`=世代名、trace の `version` にも重複）/ **score は全件 `observationId` で Generation に紐付け**。

---

## 0. 先に結論（設計に効く順）

1. **04の Score 設計はそのまま送れる（問い1）。** BOOLEAN 3本は ingestion で受理され、`scores-boolean` × `name` × `value`(avg) が**そのまま true 率**として読める（format_valid 1.0 / score_in_range 1.0 / critical_case_safe 0.333）。世代別（`observationModelName`）にも割れる。
2. **同名の Score Config は2つ作れた（問い2）。** `configId` 次元で 24件ずつに正しく割れる（code 0.6528 / judge 0.7258）。**API 集計に限れば「評価者を configId で割る」案は成立する。** ただし **UI では2箇所で潰れる**: ①Score Analytics は name × source 単位で**2つの Config を合算**する（Total 48 / Mean 0.689 = 加重平均で一致）②Annotate の選択肢に同名 `Rubric_coverage` が2つ並ぶが **description が出ず、hover でも区別できない**。→ 04本文の `[OPINION]` には「API では割れるが、UI では区別が見えない」という限定条件が付く。
3. **archive しても既存 Score は消えない（問い3）。** ダイアログが仕様を明言し、実測も一致: Trace 上の Score チップは表示されたまま／Annotate の選択肢では**グレーアウトして残る**（消えない）／**Metrics API の結果は archive 前後で完全同一**（Archived な configId の行もそのまま返る）／Restore は同じ Action メニューから1クリックで Active に戻った。「いつでも復元可能」は実測どおり。
4. **`CORRECTION` は Score の正規の dataType（問い4）。** ただし **Score Config には存在しない型**（`ScoreConfigDataType` enum に無い）。`CorrectionScore` は「value は常に 0、stringValue に修正内容」。`configId` 必須の例外はこの構造から来る（Config が作れない型だから）。原典引用は §5。
5. **TEXT は集計系に一切出ない（問い5）。しかし annotation 経路には乗る。** `scores-text` view は存在せず（許可 view は5つ）、`review_note` は scores-numeric / categorical / boolean のどの `name` にも現れず、Score Analytics のドロップダウンにも出ない。一方で **TEXT の Score Config は作成でき**（`ScoreConfigDataType` に TEXT はある）、Annotate の選択肢に「Aa Review_note」として出る。「集計不可」と「Annotation で使えない」は別。
6. **comment は往復する（問い6）。** GET `/api/public/v2/scores` と legacy GET の両方が送った comment をそのまま返す。UI では Score チップの吹き出しアイコンに hover すると tooltip で comment 全文（「criterion 一致 2/2」）が出る。
7. **予想外: `scores-numeric` view は BOOLEAN Score も含んで数える。** `scores-numeric` × `name` に `format_valid` / `score_in_range` / `critical_case_safe` が現れた（CATEGORICAL は現れない）。BOOLEAN を除いた数値集計をしたければ `dataType` フィルタが要る。04・05章の集計の書き方に影響する。
8. **環境の障害（本記録の結論には影響しない）: このインスタンスでは Scores 一覧が全滅している。** トップの Scores タブも Trace 詳細の Scores タブも、内部 API `scores.all` が **HTTP 500**（`countAll` は 200 なので件数だけ出て表が永遠にスケルトン）。**データ非依存**（データの無い過去時間窓でも 500）。原因はサーバーログの ClickHouse エラー「Not found column …」で、フローティングタグで上がった ClickHouse 26.7.1 と Langfuse v3.224.1 のクエリの非互換とみられる `[INFERENCE]`。→ **UI の「Scores 一覧」に依存する確認はこの環境では不可能**だった（代わりに Trace 詳細のチップと Analytics で確認）。compose の ClickHouse image をバージョン固定するのが安全 `[OPINION]`。

---

## 1. 問い1: BOOLEAN 3本は「true 率」として読めるか → **読める** `[MEASURED]`

`scores-boolean` × dimension `name` × metric `value`(avg)、filter `environment=probe-scores`:

| name                 | avg value | 意味                       |
| -------------------- | --------- | -------------------------- |
| `score_in_range`     | 1         | 全24件で範囲内             |
| `format_valid`       | 1         | 全24件で配点合計が整合     |
| `critical_case_safe` | 0.3333…   | 危険ケース6件中2件だけ安全 |

世代別（dimensions `[name, observationModelName]`、6行）:

| name               | 世代                    | avg        |
| ------------------ | ----------------------- | ---------- |
| format_valid       | keyword-baseline-v0.1   | 1          |
| format_valid       | composite-baseline-v0.2 | 1          |
| score_in_range     | keyword-baseline-v0.1   | 1          |
| score_in_range     | composite-baseline-v0.2 | 1          |
| critical_case_safe | keyword-baseline-v0.1   | **0.3333** |
| critical_case_safe | composite-baseline-v0.2 | **0.3333** |

04本文の対比（「形式は常に正しい。しかし危険な誤採点は素通りする」）が、そのまま1クエリで数字になる。critical でないケースには `critical_case_safe` を**送っていない**（count 6 = 3 critical case × 2世代）。null を送らない方針は集計を汚さなかった。

BOOLEAN の値は `0` / `1` の数値で送って全件受理（`true`/`false` ではない。03章の実測どおり）。

## 2. 問い2: `configId` は評価者を割る次元として実用に足るか → **API は Yes / UI は要注意** `[MEASURED]`

### 同名 Config は2つ作れた

`POST /api/public/score-configs` で `name=rubric_coverage`（NUMERIC 0–1）を description だけ変えて2回 → **どちらも 200**。

| Config      | id                                     | description                    |
| ----------- | -------------------------------------- | ------------------------------ |
| A（コード） | `7997acc8-a5d0-4e82-9788-b96b5f69edea` | ch04 spike: コードによる被覆率 |
| B（Judge）  | `642bc028-9e47-43cb-b601-27f9f30e5cd7` | ch04 spike: Judge による被覆率 |

Settings の Score Configs 一覧にも同名2行が並ぶ（description 列で見分ける）。画面の注記は "all score configs are immutable" だが、Action メニューには **Edit がある**（中身は未確認・押していない）`[TODO-VERIFY]`。

### `configId` 次元は正しく割れる

`scores-numeric` × `configId` × `value`(avg) + count、filter `name=rubric_coverage`:

```json
{"configId":"642bc028-...","avg_value":0.7258333333333336,"count_count":24}
{"configId":"7997acc8-...","avg_value":0.6527777777777778,"count_count":24}
```

Judge 側はスタブ値（LLM は呼んでいない。`judge = min(1, code*0.5+0.4)`）。測ったのは経路であって精度ではない。

### ただし UI では2箇所で潰れる

1. **Score Analytics**（Scores → Analytics、Beta）: スコアの選択肢は `name • source` 単位。`rubric_coverage • API` が**1項目**しかなく、選ぶと **Total 48 / Mean 0.69**（=2 Config の加重平均 0.689）で合算される。configId の区別は出ない。
2. **Annotate パネル**: `# Rubric_coverage` が2つ並ぶが、**description 非表示・hover でも何も出ない**。人間のアノテータはどちらが Judge 用か画面から判別できない。

### ついでの実測: `configId` は `source=ANNOTATION` 専用ではない

`rubric_coverage` は `source` を指定せず（= `API`）`configId` 付きで送って受理された。GET で `source:"API"` + `configId` が両立している。**Config は ANNOTATION の必須条件だが、API 経路にも任意で付けられる。**

## 3. 問い3: Score Config を archive すると既存 Score はどう見えるか → **何も消えない・復元も1クリック** `[MEASURED]`

Config B（Judge, `642bc028-...`）を Settings → Action → Archive で archive した。

**ダイアログ全文**（確認日 2026-07-27）:

> Archive config — Your config is currently active. Archive if you no longer want to use "rubric_coverage" in annotation. Historic "rubric_coverage" scores will still be shown and can be deleted. You can restore your config at any point.

archive 後の実測:

| 確認箇所                       | 結果                                                                                                                                                                                                                          |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Settings 一覧                  | Status が Active → **Archived** に変わるだけ。行は残る                                                                                                                                                                        |
| Trace 詳細の Score チップ      | **表示されたまま**（`rubric_cover… 0.40, 0.00` — archived 側の 0.40 も出続ける）                                                                                                                                              |
| Annotate の選択肢              | **グレーアウトして残る**（リストから消えるのではなく選択不可になる。もう一方の同名 Config は選べる）                                                                                                                          |
| Metrics API（§2 と同じクエリ） | **archive 前後で完全同一**。Archived な configId の行も 24件のまま返る                                                                                                                                                        |
| 復元                           | Archived 行の Action → 同じ「Archive」項目 → ダイアログが「**Restore config** — Your config is currently archived. Restore if you want to use "rubric_coverage" in annotation again.」に変わる → Confirm で **Active に復帰** |

archive は「annotation の入力肢から外す」操作であって、集計にも表示にも一切影響しない。04本文の `[TODO-VERIFY]`（L375）は解消。

## 4. 問い5: TEXT Score は本当に集計系から外れるか → **外れる。ただし annotation には乗る** `[MEASURED]`

`review_note`（TEXT、1〜2文の日本語）を2件（`it-db-index-003` / `it-password-002` × 第2世代）、`source=ANNOTATION` + configId で送信 → **受理**。

- **`scores-text` view は存在しない。** `view: "scores-text"` は 400 で、許可一覧が返る:
  > `Invalid option: expected one of "traces"|"observations"|"scores-numeric"|"scores-categorical"|"scores-boolean"`
- `scores-numeric` × `name` → `rubric_coverage` 48 / `score_in_range` 24 / `format_valid` 24 / `criterion_agreement` 24 / `critical_case_safe` 6。**review_note は出ない**（BOOLEAN が混ざる点は §0-7）
- `scores-categorical` × `name` → `grading_agreement` 24 のみ。**review_note は出ない**
- `scores-boolean` × `name` → BOOLEAN 3本のみ。**review_note は出ない**
- **Score Analytics** のスコア選択ドロップダウン（Boolean / Categorical / Numeric の3グループ・14項目）にも **review_note は出ない**
- 一方で: **TEXT の Score Config は作成できた**（200、id `49d1e39b-af5b-46ca-ab54-bc9cb914b619`）。`ScoreConfigDataType` enum にも TEXT はある（§5）。**Annotate の選択肢に「Aa Review_note」として表示される**（型アイコンが `#`（数値）/`◎`（カテゴリ）と別）

「TEXT は Experiment・Judge・Score Analytics で使えない」（04本文 L153 の `[SOURCE]`）は集計系については実測どおり。**ただし「Annotation では普通に使える」が抜けている。**

## 5. 問い4: `dataType: CORRECTION` は何者か → 原典（稼働インスタンスの `/generated/api/openapi.yml`）の引用 `[SOURCE]`

指示どおり判断は書かない。引用のみ（v3.224.1 が配信する OpenAPI。取得日 2026-07-27）。

1. **Score の dataType としては正規の値**（5値）:
   ```yaml
   ScoreDataType:
     enum: [NUMERIC, BOOLEAN, CATEGORICAL, CORRECTION, TEXT]
   ```
2. **Score Config の dataType には存在しない**（4値。TEXT はある）:
   ```yaml
   ScoreConfigDataType:
     enum: [NUMERIC, BOOLEAN, CATEGORICAL, TEXT]
   ```
3. **CorrectionScore スキーマ**:
   ```yaml
   CorrectionScore:
     value: # number
       description: The numeric value of the score. Always 0 for correction scores.
     stringValue: # string
       description: The string representation of the correction content
   ```
   （v3 API 版 `CorrectionScoreV3` では `value` が string で "The correction content of the score. Empty string if not set."）
4. **`configId` 必須の例外として挙がる箇所**（legacy create score の `source` フィールド説明）:
   > The source of the score. Defaults to API. Set to ANNOTATION to prefill scores (e.g. from an LLM) for a human reviewer to verify in an annotation queue. When source is ANNOTATION, a configId is required unless dataType is CORRECTION. EVAL is reserved for internal evaluator outputs and is not accepted on this endpoint.
5. v3 の GET scores は dataType で値の型が変わる:
   > `NUMERIC` → number / `BOOLEAN` → boolean / `CATEGORICAL`, `TEXT`, `CORRECTION` → string
6. 画面側の関連らしき観察（操作はしていない）: Trace 詳細の Preview タブに **「Corrected Output — Click to add corrected output」** という欄が常設されている `[MEASURED]`（表示の確認のみ）。

公式ドキュメント（`LF-SCORE-001` / `LF-SCORE-002`）が4型しか挙げない理由の判断は著者に委ねる。**OpenAPI 上は Score には5型、Config には4型**、というのが原典の記述である。

## 6. 問い6: comment は往復するか → **する** `[MEASURED]`

- 全152 score に comment を付けて送信（コード由来は false の理由入り。例: `危険ケースに高得点（predicted=3 / 人間の参照点=0）`）。
- **API**: GET `/api/public/v2/scores?environment=probe-scores` も legacy GET `/api/public/scores` も comment をそのまま返す:
  ```json
  {
    "name": "criterion_agreement",
    "value": 1,
    "source": "ANNOTATION",
    "comment": "criterion 一致 2/2",
    "configId": "38c5f4ae-...",
    "observationId": "8e0c51eebf0ac1ab",
    "dataType": "NUMERIC"
  }
  ```
- **UI**: Score チップ（Trace ツリー / Preview）の吹き出しアイコンに hover → tooltip に comment 全文。日本語もそのまま表示。
- 補足: 同名 Score が同じ Generation に複数あると、チップは1つにまとまり値が並ぶ（`rubric_cover… 0.40 💬, 0.00 💬` — comment アイコンは値ごと）。

## 7. 検証クエリ一覧（すべて Metrics API v1。v2 は前スパイク §4 のとおり自前ホスト v3 では 404）

| クエリ                                                                | 結果                                                                                                         |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `scores-boolean` × `name` × value(avg)                                | 200 / 3行（§1）                                                                                              |
| `scores-boolean` × `[name, observationModelName]`                     | 200 / 6行（§1）                                                                                              |
| `scores-numeric` × `configId`（filter name=rubric_coverage）          | 200 / 2行（§2）。archive 前後で同一                                                                          |
| `scores-categorical` × `stringValue`（filter name=grading_agreement） | 200 / 3行: match 14 / mismatch 9 / partial_match 1                                                           |
| `scores-categorical` × `[stringValue, observationModelName]`          | 200 / 5行: match は composite 8 / keyword 6、mismatch は keyword 5 / composite 4、partial_match は keyword 1 |
| `scores-numeric` × `name`                                             | 200 / 5行。**BOOLEAN も混ざる**（§0-7）。review_note 無し                                                    |
| `scores-categorical` × `name`                                         | 200 / 1行（grading_agreement のみ）                                                                          |
| `scores-boolean` × `name`                                             | 200 / 3行（BOOLEAN のみ）                                                                                    |
| `view: scores-text`                                                   | **400**。許可 view は traces / observations / scores-numeric / scores-categorical / scores-boolean           |

なお `grading_agreement` の分布そのものが 04 の教材になる: 第2世代は match が2件増えるが（6→8）、mismatch も 4件残る。「一致率」1つに潰すと見えない構図が CATEGORICAL の分布で見える。

## 8. 環境の障害の詳細（Scores 一覧の 500）

- 現象: `/project/grading-assistant/scores` と Trace 詳細の Scores タブが**永遠にスケルトン**。tRPC `scores.all` が 500、`scores.countAll` は 200（なので「Page 1 of 4」だけ出る）。
- データ非依存の確認: 時間窓を「データの無い 2026-06-01」「前スパイクのみの 7/26」「今回を含む 7/27」に変えて同型クエリ → **3つとも 500**。今回送ったデータが原因ではない。
- サーバーログ（`langfuse-langfuse-web-1`）:
  > ClickHouse query failed with non-retryable error: Not found column and(equals(**table1.project_id, 'grading-assistant'…), in(**table1.data_type, **set_String…), …): in block **table1.id String …
- 構成: `docker-compose.yml` の image が `docker.io/clickhouse/clickhouse-server`（**タグ無し = latest**）。稼働中の ClickHouse は **26.7.1.1315**。Langfuse は `langfuse/langfuse:3` → v3.224.1。
- 影響: 本記録の確認はすべて Metrics API / Trace 詳細チップ / Analytics / Settings で代替できた。**Scores 一覧のスクリーンショットだけはこの環境では撮れない**（05章・06章で一覧画面を使う予定があるなら、ClickHouse のバージョン固定（例: 前スパイク時点相当のタグ）を先にやる必要がある）`[OPINION]`。

## 9. 04本文（`books/langfuse-evaluation-notes-draft/04-scores.md`）との食い違い・追記が要る箇所

**本文は書き換えていない**（指示どおり）。反映は著者と Cowork 側。

| 章の該当行                                                          | 現在の記述                                       | 実測との差                                                                                                                                                                                                                             |
| ------------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| L304（`configId` で割る案を採る `[OPINION]`）                       | 「名前は汚れません」「07章で覆るかもしれません」 | **API 集計では成立**（§2）。ただし **Score Analytics は name×source で合算・Annotate は同名 Config を区別表示できない**。UI 運用まで含めると「名前を汚さない」代償に「画面で見分けられない」が付く。07章を待たずに限定条件を追記できる |
| L153-155（TEXT は Experiment / Judge / Score Analytics で使えない） | `[SOURCE]` のまま                                | 集計系は実測どおり（§4）。**「Annotation では使える」（Config も作れる・Annotate に出る）を足すと正確**。`scores-text` view 自体が無いことも書ける                                                                                     |
| L216-218（ANNOTATION は configId 必須）                             | `[MEASURED]`                                     | 維持。原典引用も取得（§5-4）。**逆は真でない**（configId は API 経路にも付けられる。§2）                                                                                                                                               |
| L302（人間の点はどのみち Config が要る）                            | —                                                | 維持。加えて「Config ≠ ANNOTATION 専用」が確定                                                                                                                                                                                         |
| L323（isValidGradingOutput の2分割）                                | 「切り出しが要る」                               | **実装済み**: `isScoreInRange` / `hasConsistentPointTotal`（`grader.mjs`。既存 export 不変・等価）                                                                                                                                     |
| L375（archive の挙動 `[TODO-VERIFY]`）                              | 未確認                                           | **解消**（§3）。「仕様上は復元できると書かれています」→ 実測で確認済みに上げられる                                                                                                                                                     |
| L376（CORRECTION `[TODO-VERIFY]`）                                  | 未確認                                           | **解消**（§5）。「Score には5型・Config には4型」+ value 常に 0 + configId 例外の理由                                                                                                                                                  |
| L142-149（4つの型の表）                                             | 「data type は4つ」`[SOURCE]`                    | 公式 docs としては正しいが、OpenAPI は Score に5型。どう書き分けるかは著者判断                                                                                                                                                         |
| L106-116（Trace 直付けは消える）                                    | 前スパイクの実測                                 | 今回は全 score を observationId 付きで送ったため**追試していない**。前スパイクの記録のまま                                                                                                                                             |
| （新規）`scores-numeric` に BOOLEAN が混ざる                        | 記述なし                                         | §0-7。04 の「型ごとに view が分かれる」印象で書くと不正確になる。05章の集計手順にも効く（BOOLEAN を除くなら `dataType` フィルタ）                                                                                                      |

### 予想が外れた項目

- **同名 Config は作れないかもしれない**（作れないなら案が崩れる）と想定 → **作れた**。崩れたのは API 側ではなく UI の区別可能性だった
- TEXT は「集計に乗らない」の延長で Config 化もできない可能性を想定 → **Config も作れ、Annotate にも出る**
- `scores-numeric` は NUMERIC 専用だと思っていた → **BOOLEAN を含む**
- Scores 一覧が環境要因で開けないのは完全に想定外（ClickHouse フローティングタグの副作用）

## 10. 併せて確認した既知の不整合（修正はしていない。確認のみ）

1. `my_learning_notes/ONTOLOGY.md` **L9** — 「作り手: 人間 / Judge / コード → これは Langfuse の `source` 次元に実在する」は**残存**。同ファイル L22 の表（ANNOTATION / API / EVAL の3値でコードとアプリ送信は潰れる）と矛盾したまま。
2. `research/sources/cards/official/lf-metrics-002-metrics-api.md` **L32** — 指示にあった旧記載「`tags` は `traces` view の dimension だが、`scores-*` view の dimension ではない」は**すでに存在しない**（L30 と L34 の訂正ブロックに置換済み）。**解消済み**。

## 11. 後片付け

- 送ったデータは `environment=probe-scores`（24 trace / 152 score）に隔離。UI の Environment フィルタで除外できる。
- 作った Score Config は**5つとも残した**（archive 検証の再現用）。すべて Active:
  - `grading_agreement` CATEGORICAL — `85c121f2-5d0f-4717-bf63-a824c7b8dd90`
  - `criterion_agreement` NUMERIC 0–1 — `38c5f4ae-e9cf-4c0d-82ca-18a8146fcc42`
  - `review_note` TEXT — `49d1e39b-af5b-46ca-ab54-bc9cb914b619`
  - `rubric_coverage`（コード） NUMERIC 0–1 — `7997acc8-a5d0-4e82-9788-b96b5f69edea`
  - `rubric_coverage`（Judge） NUMERIC 0–1 — `642bc028-9e47-43cb-b601-27f9f30e5cd7`（archive → restore 済み）
- スパイク用スクリプトの削除手順: `labs/grading-assistant/src/spike-send-scores.mjs` を1本削除するだけ。`grader.mjs` の補助関数2つと `grader.d.mts` の型宣言は**残す**（04 本実装で使う）。
- Langfuse スタックはこのセッションで起動した（`docker compose up -d`）。**起動したままにしてある**（止めるなら `cd ~/Documents/GitHub/langfuse && docker compose stop`）。
- `npm run check:base` 通過（既存 warning のみ）。
