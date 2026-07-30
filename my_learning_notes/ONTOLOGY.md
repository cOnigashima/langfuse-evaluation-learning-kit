# ONTOLOGY — 用語と関係の正本

更新ルール: 各章の学習ループ フェーズ4（気づき）・8（深掘り）で、理解が変わったら**ここを書き換える**。定義を変えた場合は行末に日付を残す。

## Langfuse のコア対象

- **Trace** — 1リクエスト・1処理の全体記録。input / output / metadata / tags を持つ。採点1件 = 1 Trace。
- **Observation** — Trace 内の1ステップ。3種類: **Span**（処理区間）/ **Generation**（LLM呼び出し。token・cost が付く）/ **Event**（時点の出来事）。
- **Score** — 評価「結果」の器（評価処理そのものではない）。付く先: Trace / Observation / Session / Dataset Run。型: **Score は5型**（NUMERIC / CATEGORICAL / BOOLEAN / TEXT / **CORRECTION**）だが **Score Config は4型**（CORRECTION は Config を作れない）`[MEASURED]`（2026-07-27 OpenAPI 実測）。作り手（人間 / Judge / コード）は **`source` 次元では割れない** — `source` は経路（ANNOTATION / API / EVAL）であって評価者ではなく、コード・自前 Judge・アプリ送信はすべて `API` に落ちる `[MEASURED]`（2026-07-27。下表「評価者の種類」を正とする。2026-07-25 の「実在する」は誤り）。
  - 2026-02-13 以降、**Judge を個別 Observation に対して直接走らせられる**（それ以前は Trace 単位のみ）。本書の「採点1件＝Generation」を Judge が名指しで評価できる。`LF-CHANGELOG-001`（2026-07-25 追記）

## 集計軸の置き場（2026-07-26 スパイク実測で確定 / `runs/2026-07-25-spike-segment-dimensions.md`）

**「後で切りたい軸」は、切りたい view の dimension に実在する場所へ置く。metadata とタグはフィルタ用であって、ブレイクダウン用ではない。**

タグは dimension として通るが（2026-07-25 のドキュメント読みは誤り）、**グループ化はタグ配列の集合単位**で、無関係なタグ1つでセグメントが割れる `[MEASURED]`。metadata は次元として 400 拒否・フィルタは可 `[MEASURED]`。

| 本書で切りたい軸 | 載せる先（確定） |
|---|---|
| 採点器の世代 | `observationModelName`（Generation の model 名）＋ trace の `version` に重複（UIのフィルタ列に Observation Model Name が無いため） |
| `case_type` | `traceName`（`grade_submission:<case_type>`）主 + 保険としてタグ（フィルタ用）+ metadata（個別調査用）。score 名は不採用 |
| 評価者の種類 | `source`。ただし enum は ANNOTATION / API / EVAL の3値で、ingestion 経由はすべて `API`（コードとアプリ送信は区別不可）。ANNOTATION は `POST /api/public/scores` + `configId` 経由のみ `[MEASURED]` |
| プロンプト版 | `observationPromptName` / `observationPromptVersion` |

**採点スコアは必ず採点 Generation に `observationId` で紐付ける**——observation に紐付かない score は `observationModelName` で割ると黙って消える（null バケットにも入らない）`[MEASURED]`（2026-07-26）。

2次元同時（世代 × case_type）は API v1 で可・UI は Pivot Table のみ。**v2 Metrics API は自前ホスト v3 では 404**（v4 write mode 限定）→ 本書の API 記述は v1 で書く `[MEASURED]`（2026-07-26）。

**trace とタグは immutable**（作成後にUIで追加・編集できない `LF-TAGS-001`）。後から足せないので、迷ったら冗長に付ける。
- **Score Config** — Score の型・範囲・カテゴリを固定する定義。名前の乱立を防ぐ。
- **Session** — 複数 Trace の束（会話・一連の操作）。
- **Annotation Queue** — 人間が Trace を順に確認し Score を付けるための UI ワークフロー。
- **Dataset** — Dataset Item（input + expected）の集合。由来: 本番 Trace の選別 / 手作り / 合成。
- **Experiment（Dataset Run）** — Dataset × アプリ変種の実行。変更前後を比較する単位。
- **Prompt** — version と label（production 等）を持つ管理対象。**正本問題**（local か hosted か）は05章で ADR 化。

## 関係の要点（矢印で覚える）

```text
アプリ実行 ──(SDK)──▶ Trace ─has many─▶ Observation
評価(人間/Judge/コード) ──結果──▶ Score ──付く──▶ Trace / Observation / Dataset Run
本番 Trace ──選別──▶ Dataset Item ──束──▶ Dataset ──実行──▶ Experiment ──比較──▶ 採用判断 ──▶ 本番へ ──▶ また観測
```

## このプロジェクト固有の語

- **baseline** — キーワード一致の決定論採点器。危険回答に満点を出す「悪役」。教材として維持（ADR-0004 修正5）。
- **case_type** — complete / partial / misconception / keyword-stuffing-negation / semantic-without-keyword / definition-confusion / dangerous-misconception / empty。
- **Dataset lifecycle** — raw → candidates → annotated → adjudicated → regression / holdout。golden とは呼ばない。
- **章の状態** — idea → … → measured → rough-draft → … → published（AUTHORING.md §5）。
- **LearningJourney** — 章ごとの8フェーズ学習ループ（GUIDE.md）。
- **正本（source of truth）** — 同じものが2箇所にあるとき、どちらを本物として編集・参照するか。

## 未確定・要検証

- Langfuse JS SDK v5 の score API 実装 [TODO-VERIFY]（本リポジトリは `@langfuse/client` 5.6.0。observation-level evals の要件「JS/TS v4+ OTelベース」は満たす [MEASURED] package.json 確認）
- observation-level Judge は API レベルで実在を確認 [MEASURED]（2026-07-26 スパイク。稼働インスタンスの OpenAPI: `evaluation-rules` の target enum = `observation` | `experiment`。**`trace` は選択肢に無い**）。UIウィザードの "Live Observations" ラベルは LLM キー未登録のため未確認 [TODO-VERIFY]。「Live Traces に Judge を掛ける」という記述は本バージョンでは成り立たない可能性 [TODO-VERIFY]
- **criteria drift** — 「採点するには基準が要るが、基準は採点してみないと定まらない」という catch-22。Shankar et al. UIST 2024（`PAPER-EVAL-004`）。04章で著者自身が踏むはずの現象 [TODO-VERIFY]
- Annotation Queue → corrected output → Dataset 化の実操作 [TODO-VERIFY]
- 日本リージョンでの機能差 [TODO-VERIFY]
