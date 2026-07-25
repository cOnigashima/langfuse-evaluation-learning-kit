# Claude Code 作業指示: セグメント次元の検証スパイク

- 日付: 2026-07-25
- 種別: **スパイク（使い捨ての検証）**。03章の本実装ではない
- 目的: 本書の05章の教材が Langfuse で成立するかを、**目視ではなく実測**で確定させる
- 根拠: `research/sources/cards/official/lf-metrics-002-metrics-api.md` / `journeys/ch05.md` の「セグメント制約」節
- 環境: 自前ホスト `LANGFUSE_BASE_URL`（`.env`）。**Cowork のサンドボックスからは到達できないため CC が実行する**

## なぜやるか

05章の中心教材は「`case_type` でセグメントを切ると、全体は改善しているのに危険なケースだけ動いていないのが見える」こと。

これが**できないと05が崩れ、03の Trace 設計もやり直しになる**。しかも trace とタグは immutable なので、後から付け替えるには送り直しが要る。**03を書く前に潰す。**

現時点の判断はすべて Metrics API v1 のドキュメント記載に基づく `[SOURCE]` であり、**実UI・実APIでは一度も確認していない** `[TODO-VERIFY]`。

## 確定させたい問い（この5つに答えが出れば完了）

1. **`scores-numeric` view で、採点スコアの平均を「採点器の世代」別に割れるか**（dimension: `observationModelName`）← 本命
2. **同じく `case_type` 別に割れるか。** `traceName` / score の `name` / `tags` の**どれが通るか**
3. **`source`（人間 / コード / LLM）で割れるか**（02章の軸3が実データで成立するか）
4. **v2 の `observations` view で `tags` は dimension として使えるか**（v1 のドキュメントには無いが、Tags のドキュメントは「tags レベルのメトリクスを作る」と書いている）
5. **ダッシュボードUIの Dimension ドロップダウンに、実際に何が並ぶか**（API が通ってもUIで選べないなら、読者は再現できない）

## 手順

### 1. 隔離する

**`environment` を `probe` にして送る。** 本番用データと混ざらないようにし、後で消せる・除外できるようにする。

`[TODO-VERIFY]` 別プロジェクトを切れるならそのほうが安全。判断は実行者に任せる。

### 2. プローブ Trace を送る

`labs/grading-assistant/src/` にスパイク用スクリプトを1本作る（例: `spike-send-probe.mjs`）。**既存の実装は改変しない。**

12件 × 2世代 = 24 trace を送る。データは `datasets/adjudicated/it-training-v0.1.jsonl` と既存の採点器（`gradeWithKeywordBaseline` / `gradeWithCompositeBaseline`）から作る。

**候補の置き場すべてに冗長に載せる**（immutable なので一度で試し切る）:

| 項目 | 載せる先 |
|---|---|
| 採点器の世代 | Generation の **model 名**（`keyword-baseline-v0.1` / `composite-baseline-v0.2`） |
| `case_type` | ① trace 名（例: `grade_submission:keyword-stuffing-negation`）② trace の **tag**（例: `case_type:keyword-stuffing-negation`）③ Score の **name**（例: `grade.keyword-stuffing-negation`） |
| 採点スコア | NUMERIC Score。**`source` をコード由来として明示** |
| 人間の正解点 | 別の NUMERIC Score。`source` を人間由来として明示（軸3が割れるかの検証） |
| `case_type`（対照） | **metadata にも入れる**（次元にならないことの確認用） |
| 類似度・`matched_by` | metadata |

trace 名に `case_type` を埋める案は**本番設計としては汚い**。ここでは「通るかどうか」を測るためだけに入れる。結果を見て採否を決める。

### 3. Metrics API を叩いて dimension を実測する

`GET /api/public/v2/metrics`（v1 も比較のため叩く）。認証は Basic（public key : secret key）。

**各 dimension について「通る / エラー / 空が返る」を記録する。** エラーメッセージは全文残すこと（何が使えないかの一次情報になる）。

最低限このクエリを試す:

- `scores-numeric` × dimension `observationModelName` × metric `value`(avg) ← **問い1**
- `scores-numeric` × dimension `traceName` ← 問い2-①
- `scores-numeric` × dimension `name` ← 問い2-③
- `scores-numeric` × dimension `tags` ← 問い2-②（**エラーになるはず。確認が目的**）
- `scores-numeric` × dimension `source` ← 問い3
- `observations` × dimension `tags`（v2）← 問い4
- **2次元同時**: `scores-numeric` × dimensions `[observationModelName, traceName]` ← **05の本命クエリ。世代 × case_type**

`[OPINION]` 2次元同時が通るかどうかが実は一番重要。通らないなら「世代別グラフを case_type ごとに並べる」運用になり、05の見せ方が変わる。

### 4. ダッシュボードUIを確認する

Widget を1つ作り、**Dimension ドロップダウンに並ぶ項目を全部書き出す**（スクリーンショットか列挙）。API で通ってもUIに出ないなら、読者は手順を再現できない。

### 5. ついでに確認（安いので）

- **observation-level の Judge 設定**が実在するか（Evaluation → LLM-as-a-Judge → target に "Live Observations" が選べるか）`LF-CHANGELOG-001` の `[TODO-VERIFY]`
- Score の `source` の実際の値（`API` / `ANNOTATION` / `EVAL` などの語彙）

## 記録

`my_learning_notes/runs/2026-07-25-spike-segment-dimensions.md` に書く。

必須項目:

1. 上記5つの問いへの答え（`[MEASURED]`）
2. **通った dimension の一覧と、通らなかったもののエラーメッセージ全文**
3. UIのドロップダウンに並んだ項目
4. 2次元同時クエリの可否
5. **これを踏まえた `case_type` の置き場の推奨**（trace名 / score名 / tag のどれか、または「どれも不可」）
6. 05章・03章の設計を変える必要があるか。あるならどこ

## 重要な原則

- **ドキュメントの記載と実測が食い違ったら、実測を正とする。** 食い違い自体を記録する（本書の資料の信頼度を測る材料になる）
- **予想（タグは次元にならない）が外れたら、外れたまま報告する。** 外れたなら設計を戻す
- スパイクなので**きれいに作らない**。ただし**捨てるときに何を捨てるか分かる**ようにする

## やらないこと

- 03章の本実装（Trace 設計の確定はスパイクの結果を見てから）
- 既存の採点器・`lab:local` の改変
- 章原稿への反映
- 本番用データと混ざる送り方

## 完了後

- `npm run check:base` を通す
- `CONTEXT.md` の「次の一手」3番を結果に応じて更新
- **設計を変える必要があれば、変えずに Cowork へ報告**（`journeys/ch05.md` `ch03.md` と ONTOLOGY の該当箇所は Cowork が直す）
