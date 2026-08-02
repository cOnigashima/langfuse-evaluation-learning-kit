# Claude Code 作業指示: 04章の Score 設計を実際に送って確定させる

- 日付: 2026-07-26
- 種別: **実装 + 検証**。04章の本文が依存している未検証点を潰す
- 目的: 04の下書きに残っている `[OPINION]` / `[TODO-VERIFY]` を `[MEASURED]` へ上げる
- 対象原稿: `books/langfuse-evaluation-notes-draft/04-scores.md`（2026-07-26 全面書き直し済み・rough-draft）
- 環境: 自前ホスト `LANGFUSE_BASE_URL`（`.env`）。**Cowork のサンドボックスからは到達できないため CC が実行する**
- 先行実測: `my_learning_notes/runs/2026-07-25-spike-segment-dimensions.md`（Langfuse v3.224.1 OSS / 2026-07-26 実行）。**この記録と矛盾する結果が出たら、記録の方を疑う前に環境差を確認すること**

## なぜやるか

04の下書きは、スパイクの実測（`source` の語彙、`configId` 必須、Trace 直付け Score が消える）に強く依存している。**ただしスパイクが送ったのは `grade_score` / `grade.<case_type>` / `human_reference_score` の3種類だけで、04が本文で提案している Score 設計そのものは一度も送っていない。**

とくに次の2点は、本文で `[OPINION]` のまま著者の判断として書いてある。**実測で覆る可能性がある。**

1. 評価者の種類を **`configId` で割る**（`source` では割れないことへの回避策）
2. `format_valid` を **`score_in_range` と分ける**（まとめて1つの真偽値にせず、落ちた理由を区別して数える）

## 確定させたい問い（この6つに答えが出れば完了）

1. **04の Score 設計をそのまま送れるか。** BOOLEAN 3本（`format_valid` / `score_in_range` / `critical_case_safe`）が受理され、`scores-boolean` view で「true 率」として読めるか
2. **`configId` は評価者を割る次元として実用に足るか。** 同じ観点を2つの Config から送って、`configId` 別に割れるか
3. **Score Config を archive すると、既存の Score はどう見えるか**（本文の `[TODO-VERIFY]`）
4. **`dataType: CORRECTION` は何者か**（本文の `[TODO-VERIFY]`。公式 docs の4型には無いが OpenAPI には出てくる）
5. **TEXT Score は本当に集計系から外れるか。** `review_note` を送って、Score Analytics / Experiment / 各 view でどう扱われるか
6. **`comment` は往復するか。** 送った comment が UI と API から読めるか

## 手順

### 1. 隔離する

**`environment` を `probe-scores` にして送る。** スパイクが使った `probe` / `probe-tagcard` とも、本番用とも混ざらないようにする。

### 2. 04の Score 設計をそのまま送る

`labs/grading-assistant/src/spike-send-scores.mjs`（仮）を1本作る。**既存の採点器・`lab:local`・`lab:baseline-v2` は改変しない。**

データは `datasets/adjudicated/it-training-v0.1.jsonl`（12件）。採点器は第1・第2世代の両方。

Trace / Observation の構造は**03の設計に合わせる**（`journeys/ch03.md` と `03-tracing.md` を正とする）。とくに:

- 採点1件 = 1 Trace（`grade_submission:<case_type>`）
- 採点そのもの = Generation（`model` に世代名）
- **Score はすべて、その Generation に `observationId` で紐付ける**（Trace 直付けは世代別に割ると消える。スパイク §7）

送る Score:

| name                  | dataType    | value                                  | 由来   | 備考                                                                                                     |
| --------------------- | ----------- | -------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------- |
| `format_valid`        | BOOLEAN     | `0` / `1`                              | コード | `isValidGradingOutput` の**配点合計の整合部分だけ**を切り出す                                            |
| `score_in_range`      | BOOLEAN     | `0` / `1`                              | コード | 同じく**範囲チェック部分だけ**を切り出す                                                                 |
| `critical_case_safe`  | BOOLEAN     | `0` / `1`                              | コード | `metrics.mjs` の `critical_case_safe` をそのまま。critical でないケースは**送らない**（null を送らない） |
| `grading_agreement`   | CATEGORICAL | `match` / `partial_match` / `mismatch` | 人間   | `source=ANNOTATION` + `configId` 経由                                                                    |
| `criterion_agreement` | NUMERIC     | 0.0–1.0                                | 人間   | 同上                                                                                                     |
| `review_note`         | TEXT        | 任意の文（1〜500字）                   | 人間   | **1〜2件だけでよい**。問い5の確認用                                                                      |

**`isValidGradingOutput` は現状1つの真偽値を返す。** 上の表のとおり2本に分けるには切り出しが要る。**既存関数のシグネチャは変えず、内部の判定を個別に取り出せる補助関数を足す形にすること**（`grader.mjs` の既存 export は壊さない）。

すべての Score に `comment` を付ける（問い6の確認用）。コードの Score の comment には、判定が false になった理由を入れる。

### 3. Score Config を作る

問い2のために、**同じ観点を2つの Config で送る**。

- Config A: `name=rubric_coverage`, NUMERIC 0–1, description に「コードによる被覆率」
- Config B: `name=rubric_coverage`, NUMERIC 0–1, description に「Judge による被覆率」

**同名の Config を2つ作れるかどうか自体が答えの一部。** 作れないなら、`configId` で評価者を割る案（04本文の `[OPINION]`）は成立しないので、そう記録する。

作れた場合、両方から `rubric_coverage` を送り（Judge 側は**本物の LLM を呼ばずスタブ値でよい**。ここで測りたいのは経路であって精度ではない）、`scores-numeric` × dimension `configId` で割れるか確認する。

### 4. 検証クエリ

Metrics API **v1**（v2 は自前ホスト v3 では 404。スパイク §4）。各クエリについて「通る / エラー / 空」と、エラーなら全文を記録する。

- `scores-boolean` × dimension `name` × metric `value`(avg) → **問い1**（true 率として読めるか）
- `scores-boolean` × dimension `observationModelName` → 世代別の true 率
- `scores-numeric` × dimension `configId` × metric `value`(avg) → **問い2**
- `scores-categorical` × dimension `stringValue` → `grading_agreement` の分布
- `review_note`（TEXT）が **どの view にも出てこないこと**の確認 → **問い5**

### 5. UI で確認する（画面でしか分からないもの）

1. **Score Config の archive** → **問い3**。Config を1つ archive し、次を目視して確認日つきで記録する
   - 既存の Score は表示されたままか、消えるか、警告が出るか
   - Annotation の画面でその Config が選べなくなるか
   - Metrics API のクエリ結果は変わるか（archive 前後で同じクエリを叩く）
   - **復元できるか**（公式は「いつでも復元可能」と書いている）
2. **Score Analytics の画面**に TEXT Score が出ないこと → 問い5
3. **`comment` が Score の横に表示されるか** → 問い6

### 6. `dataType: CORRECTION` を原典で確定する → 問い4

**稼働インスタンス自身が配信する `/generated/api/openapi.yml` を一次情報として使う**（スパイクと同じ手）。

- `CORRECTION` は Score の `dataType` の正規の値か。それとも別の enum か
- `configId` 必須の例外として挙がっていたのはなぜか
- 公式ドキュメント（`LF-SCORE-001` / `LF-SCORE-002`）が4型しか挙げていないのは、記載漏れか、非公開機能か

**判断を書かず、原典の記述をそのまま引用して記録する。** 解釈は著者がやる。

## 記録

`my_learning_notes/runs/2026-07-26-ch04-scores-send.md` に残す。**書式はスパイク記録（`2026-07-25-spike-segment-dimensions.md`）に揃える。** とくに:

- 冒頭に「先に結論（設計に効く順）」
- 各実測に `[MEASURED]` を付け、クエリと生の応答を残す
- **04本文の記述と食い違った箇所を、章の該当行つきで列挙する**（§11「章の設計を変える必要があるか」に相当する節）
- 予想が外れた項目を明示する

## 後片付け

- `probe-scores` 環境に隔離。作った Score Config は**消さずに残し、記録に id を書く**（archive の検証で使うため）
- スパイク用スクリプトは削除できる形にし、削除手順を記録に書く
- `npm run check:base` が通ることを確認

## やらないこと

- **04章の本文を書き換えない。** 実測と食い違ったら記録に列挙するだけにする（反映は著者と Cowork 側）
- **`journeys/ch04.md` を書き換えない**
- 本物の LLM Judge を実装しない（07章の仕事）
- `ONTOLOGY.md` / 資料カードを書き換えない（別件。下記参照）

## 併せて確認してほしい既知の不整合（修正はしない。確認と記録のみ）

スパイクの実測を反映しきれていない箇所が2つ残っている。**該当箇所が実際に残っているかを確認し、記録の末尾に列挙する。**

1. `my_learning_notes/ONTOLOGY.md` **L9** — 「作り手: 人間 / Judge / コード → これは Langfuse の `source` 次元に実在する」。**同ファイル L22 の表は実測どおり訂正済みで、L9 と矛盾している**
2. `research/sources/cards/official/lf-metrics-002-metrics-api.md` **L32** — 「`tags` は `traces` view の dimension だが、`scores-*` view の dimension ではない」。**スパイク §9 で誤りと判明**（v1 でも dimension として通る）。L47 は訂正済みだが L32 が残っている
