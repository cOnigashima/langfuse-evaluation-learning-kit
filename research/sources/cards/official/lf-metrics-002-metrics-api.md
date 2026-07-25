---
source_id: LF-METRICS-002
title: "Metrics API"
kind: official-docs
status: reviewed
last_verified_at: 2026-07-25
topics: [metrics, dimension, segmentation, api]
---

# 30秒要約

`GET /api/public/v2/metrics`（v1 は legacy）。**view ごとに使える dimension と metric の一覧が公式に明記されている唯一の資料**であり、本書のセグメント設計（何をどこに持たせるか）の根拠になる。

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

# ★最重要の含意（本書の設計を変えた）

**`tags` は `traces` view の dimension だが、`scores-*` view の dimension ではない。**

そして `traces` view の metric に**スコア値は無い**（count 系と latency/cost のみ）。

> つまり「**採点スコアの平均を case_type 別に割る**」を1クエリでやるには、
> **case_type を score dimension に載る場所へ置く必要がある。タグでは届かない。**

これは 05章の中心教材（セグメントを切ると危険なケースだけ動いていないのが見える）に直撃する。

## 使える置き場（score dimension として実在するもの）

| 本書で切りたい軸 | 載せる先 | 備考 |
|---|---|---|
| 採点器の世代（第1/第2/LLM） | **`observationModelName`** | 採点器はまさに「モデル」。意味的にも正しい |
| `case_type` | **`traceName`** または score の **`name`** または `observationName` | どれも score dimension として実在 |
| 評価者の種類（人間 / Judge / コード） | **`source`** | 02章の軸3にそのまま対応する |
| プロンプト版 | **`observationPromptName` / `observationPromptVersion`** | Langfuse Prompt Management を使うと自動で付く |

`source` が軸3に一致するのは重要。ONTOLOGY の「Score の作り手: 人間 / Judge / コード」が、そのまま公式のディメンションになっている。

`observationPromptName` / `observationPromptVersion` が score dimension であることは、**08章の正本問題（ADR-0007）に直接効く**。プロンプトを local のみで持つとこの次元が付かない。hosted を正本にする実利的根拠になる。

# その他の重要な主張

- `[SOURCE]` **v2 では `traces` view が廃止された。** `observations` view を使い、trace レベルの軸は `traceName` / `traceRelease` / `traceVersion` で取る。
- `[SOURCE]` v2 では `id` / `traceId` / `userId` / `sessionId` は**高カーディナリティのためグループ化に使えない**（フィルタには使える）。
- `[SOURCE]` v2 の既定 `row_limit` は 100、最大 1000。
- `[SOURCE]` **フィルタ**は metadata に対しても効く（`{"column":"metadata","operator":"contains","key":...,"type":"stringObject"}`）。ブレイクダウンは不可でもフィルタは可能、という非対称がある。
- `[SOURCE]` 古い SDK（`langfuse-js` < 5.0.0 等）は v2 エンドポイントで最大10分の遅延。本リポジトリは 5.6.0 のため該当しない `[MEASURED]`。

# 制約・変更されやすい点

- 上表は **v1 の Data Model 節**の記載。v2 の完全な dimension 一覧は API リファレンス側にあり、本カードでは未確認 `[TODO-VERIFY]`。
- **カスタムダッシュボードのUIが Metrics API と同じ次元集合を出すとは限らない** `[TODO-VERIFY]`。03章の疎通時に目視すること。
- タグの扱いは変化中。`LF-TAGS-001` は「observation のタグから tags レベルのメトリクスを作る」と述べており、v2 の observations view でタグが次元になる可能性がある `[TODO-VERIFY]`。

# 実践・原稿への適用

- **05章**: Widget の Data Source に `scores-numeric` を選び、dimension に `observationModelName`（世代）、さらに `traceName`（case_type）で割る。
- **02章 軸3**: 「評価者は人間 / コード / LLM」が `source` という実在のフィールドとして裏づけられる。地図が机上の分類でなくなる。
- **08・09章**: プロンプト版が自動で次元になることが、hosted 正本の利点として書ける。
- **設計原則**（本書で言い切れる形）: **「後で切りたい軸」は、切りたい view の dimension に実在する場所へ置く。metadata とタグはフィルタ用。**

# 原典

- URL: https://langfuse.com/docs/metrics/features/metrics-api
- 取得日: 2026-07-25（本文を直接取得して確認）
- 関連: `LF-METRICS-001`（Custom Dashboards）/ `LF-TAGS-001` / `LF-PROMPT-002`

# 未解決の問い

- v2 `observations` view の正確な dimension 一覧（タグは入るのか）`[TODO-VERIFY]`
- ダッシュボードUIで `scores-numeric` を選んだとき、実際に選べる dimension `[TODO-VERIFY]`
- `traceName` に case_type を埋める方式は、trace 名が汚れる。score の `name` に載せる方式との優劣 `[OPINION]` 要検討
