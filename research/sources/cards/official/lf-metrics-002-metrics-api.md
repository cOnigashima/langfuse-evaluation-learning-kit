---
source_id: LF-METRICS-002
title: "Metrics API"
kind: official-docs
status: reviewed
last_verified_at: 2026-07-26
topics: [metrics, dimension, segmentation, api]
---

# 30秒要約

`GET /api/public/v2/metrics`（v1 は legacy）。**view ごとに使える dimension と metric の一覧が公式に明記されている唯一の資料**であり、本書のセグメント設計（何をどこに持たせるか）の根拠になる。**ただし v2 は自前ホスト v3 では全クエリ 404（"only available in a Langfuse v4 write mode"）** `[MEASURED]`。本書の API 記述は v1 前提で書く。

# この資料が答える問い

- 「平均スコアを case_type 別に割る」は可能か。可能なら何をどこに持たせればよいか
- タグは本当にブレイクダウン軸として使えるのか
- 世代・プロンプト版・評価者の種類を、どの標準フィールドに載せるべきか

# ★view別 dimension（v1 の Data Model 節。本書の設計根拠）`[SOURCE]`

| view | 主な dimension | metric |
|---|---|---|
| `traces` | id, name, **tags**, userId, sessionId, release, **version**, environment, observationName, scoreName | count, observationsCount, scoresCount, latency, totalTokens, totalCost |
| `observations` | id, traceId, traceName, environment, type, name, level, **version**, **providedModelName**, **promptName**, **promptVersion**, userId, sessionId, **traceRelease**, **traceVersion**, scoreName | count, latency, totalTokens, totalCost, timeToFirstToken, countScores |
| `scores-numeric` | id, **name**, environment, **source**, dataType, traceId, **traceName**, userId, sessionId, observationId, **observationName**, **observationModelName**, **observationPromptName**, **observationPromptVersion**, configId | count, **value** |
| `scores-categorical` | 上記 + **stringValue** | count のみ |
| `scores-boolean` | 上記 + **booleanValue** | count, value（avg で true 率） |

**訂正（2026-07-26 実測）**: 上表は文書の記載。**実 API（v1）の許可リストは21項目で、`scores-numeric` にも `tags` と時間次元（timestampMonth / timestampDay）が入る** `[MEASURED]`。400 エラー時の許可リストと UI のドロップダウンで確認（完全一致）。稼働インスタンス自身が配信する `/generated/api/openapi.yml` が、公式ドキュメントより手元のバージョンに忠実な一次情報。

# ★最重要の含意（2026-07-26 実測で改訂）

旧記載「`tags` は `scores-*` view の dimension ではない → タグでは届かない」は**誤りだった**。実測（`runs/2026-07-25-spike-segment-dimensions.md`）:

- `scores-numeric` × dimension `tags` は**通る** `[MEASURED]`
- ただし**グループ化のキーはタグ配列そのもの**（集合単位）。同条件の trace でも、無関係な `noise:extra` タグが1つ付いただけでセグメントが2行に割れる（trace 名なら1行のまま）`[MEASURED]`

> **結論は変わらない: 「採点スコアの平均を case_type 別に割る」の主軸にタグは使えない。**
> **ただし理由は「次元に無いから」ではなく「タグ配列の集合単位でしか割れないから」。** フィルタ（`any of`）としては確実に効く。

05章の中心教材（世代 × case_type）は**成立を実測で確認済み**: 2次元同時クエリは v1 で 200、3次元も通る。UI は Pivot Table（Row Dimensions 最大2）のみで、チャート系は Breakdown 1つ。**Pivot の小計・総計は「平均の平均」で真の全体平均と一致しない**（総計 2.73 vs API 3.208）`[MEASURED]`——教材であり罠。

## 使える置き場（実測で確定・2026-07-26）

| 本書で切りたい軸 | 載せる先 | 備考 |
|---|---|---|
| 採点器の世代（第1/第2/LLM） | **`observationModelName`** ＋ trace の `version` に重複 | 世代別平均が割れる `[MEASURED]`。**UIのフィルタ列に Observation Model Name が無い**ため、UIの絞り込みは `version` 側で行う |
| `case_type` | **`traceName`（主）** + tag（フィルタ用保険）+ metadata（個別調査用） | score の `name` も通るが不採用（スコアの種類とセグメントが同じ次元に混ざる）。`observationName` は代替可だが処理名の意味が壊れる `[MEASURED]` |
| 評価者の種類（人間 / Judge / コード） | **`source` では切れない** `[TODO-VERIFY]` 済 → **誤り。2026-07-25 訂正** | 下記参照 |
| プロンプト版 | **`observationPromptName` / `observationPromptVersion`** | Langfuse Prompt Management を使うと自動で付く |

**訂正（2026-07-25・ch02 の evidence-auditor が検出）。** `source` は軸3に一致**しない**。`docs/evaluation/scores/data-model.mdx` によれば `source` は **`API` / `EVAL` / `ANNOTATION` の3値で自動設定**される `[OFFICIAL]`。人間の注釈は `ANNOTATION` に対応するが、**コードで付けた点と LLM Judge が付けた点はどちらも `EVAL`（または `API`）に潰れる**。「誰が測ったか」を軸3の3分類で切ることはできない。

**さらに実測で確定（2026-07-25 スパイク・`runs/2026-07-25-spike-segment-dimensions.md`）**: ingestion の `ScoreBody` に `source` フィールドが無く、SDK 経由の score は**すべて `API`**。`EVAL` は内部評価器専用で外から指定できない。`ANNOTATION` は `POST /api/public/scores` + `configId` が必要（実測 24/24 成功）。**コード採点器とアプリからの送信は区別できない。**

軸3（人間 / コード / LLM）の公式の裏づけは `LF-EVAL-002` の散文——「人間・LLM Judge・プログラム・ユーザーのいずれが下した判断も、結果は Score になる」——であって、集計可能なディメンションではない。**分類の存在と、集計で切れることは別**。02章はこの区別を明示する形に書き直した（2026-07-25）。

`observationPromptName` / `observationPromptVersion` が score dimension であることは、**08章の正本問題（ADR-0007）に直接効く**。プロンプトを local のみで持つとこの次元が付かない。hosted を正本にする実利的根拠になる。

# その他の重要な主張

- `[MEASURED]` **v2 は自前ホスト v3.224.1 で全クエリ 404**（"The metrics v2 API is only available in a Langfuse v4 write mode"）。自前ホスト読者には v1 が唯一の選択肢。
- `[MEASURED]` **observation に紐付かない score は、`observationModelName` で割ると黙って消える**（null バケットにも入らない）。model の無い observation に付いた score は null（UI "n/a"）に入るのとは別挙動。→ 採点スコアは必ず採点 Generation に `observationId` で紐付ける（03章の設計原則）。
- `[SOURCE]` **v2 では `traces` view が廃止された。** `observations` view を使い、trace レベルの軸は `traceName` / `traceRelease` / `traceVersion` で取る。
- `[SOURCE]` v2 では `id` / `traceId` / `userId` / `sessionId` は**高カーディナリティのためグループ化に使えない**（フィルタには使える）。
- `[SOURCE]` v2 の既定 `row_limit` は 100、最大 1000（v2 が使えないため未検証。v1 で 100 / 200 は受理 `[MEASURED]`）。
- `[MEASURED]` **フィルタ**は metadata に対しても効く（`{"column":"metadata","operator":"contains","key":...,"type":"stringObject"}`）。dimension としては 400 で拒否。**ブレイクダウンは不可・フィルタは可**の非対称は実測どおり。
- `[MEASURED]` `timeDimension` 指定時、**データの無い日のバケツが `avg 0` で返る**。0 を実測値と読むと誤る（05章で注意）。
- `[SOURCE]` 古い SDK（`langfuse-js` < 5.0.0 等）は v2 エンドポイントで最大10分の遅延。本リポジトリは 5.6.0 のため該当しない `[MEASURED]`。

# 制約・変更されやすい点

- v1 Data Model 節の表は**実測とズレがある**（tags・時間次元）。バージョン固有の正確な一覧は、稼働インスタンスの OpenAPI か 400 エラーの許可リストで取るのが確実 `[MEASURED]`。
- ~~カスタムダッシュボードのUIが Metrics API と同じ次元集合を出すとは限らない~~ → **完全一致（21項目）を確認。解消**（2026-07-26 `[MEASURED]`）。
- v2 の `observations` view でタグが次元になるか → **v2 自体が v3 自前ホストで使えないため未検証のまま**。なお v1 の `observations` × `tags` は通る `[MEASURED]`。v4 write mode 環境で要再検証 `[TODO-VERIFY]`。

# 実践・原稿への適用

- **05章**: Widget は **Pivot Table** を選び、Row Dimensions に `observationModelName`（世代）× `traceName`（case_type）。**小計・総計は「平均の平均」なので全体平均として引用しない**（それ自体が「平均は何を隠すか」の教材）。折れ線・棒は Breakdown 1つだけ。
- **03章**: 送信時に置き場を確定させる（trace とタグは immutable・`LF-TAGS-001`）。採点スコアは採点 Generation に紐付ける。
- **02章 軸3**: 分類の裏づけは `LF-EVAL-002` の散文。`source` フィールドでは切れない（上記訂正）。**集計軸として使えるのは `traceName` / `observationModelName` / `observationPromptName` などのほう**。
- **08・09章**: プロンプト版が自動で次元になることが、hosted 正本の利点として書ける。
- **設計原則**（本書で言い切れる形）: **「後で切りたい軸」は、切りたい view の dimension に実在する場所へ置く。metadata とタグはフィルタ用**（タグの理由は「集合単位でしか割れない」に差し替え済み）。

# 原典

- URL: https://langfuse.com/docs/metrics/features/metrics-api
- 取得日: 2026-07-25（本文を直接取得して確認）/ 2026-07-26 実測照合（`runs/2026-07-25-spike-segment-dimensions.md`、自前ホスト v3.224.1）
- 関連: `LF-METRICS-001`（Custom Dashboards）/ `LF-TAGS-001` / `LF-PROMPT-002`

# 未解決の問い

- v2 の実挙動（dimension 一覧・row_limit・タグの扱い）。v4 write mode 環境が要る `[TODO-VERIFY]`
- Langfuse Cloud で同じ21次元が出るか（本カードの実測はすべて自前ホスト v3.224.1）`[TODO-VERIFY]`
- ~~`traceName` に case_type を埋める方式と score の `name` に載せる方式の優劣~~ → **決着（2026-07-26）: `traceName` 主。** score 名はスコアの種類とセグメントが混ざるため不採用（`runs/2026-07-25-spike-segment-dimensions.md` §7・§10）
