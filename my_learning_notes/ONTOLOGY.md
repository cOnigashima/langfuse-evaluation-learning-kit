# ONTOLOGY — 用語と関係の正本

更新ルール: 各章の学習ループ フェーズ4（気づき）・8（深掘り）で、理解が変わったら**ここを書き換える**。定義を変えた場合は行末に日付を残す。

## Langfuse のコア対象

- **Trace** — 1リクエスト・1処理の全体記録。input / output / metadata / tags を持つ。採点1件 = 1 Trace。
- **Observation** — Trace 内の1ステップ。3種類: **Span**（処理区間）/ **Generation**（LLM呼び出し。token・cost が付く）/ **Event**（時点の出来事）。
- **Score** — 評価「結果」の器（評価処理そのものではない）。付く先: Trace / Observation / Session / Dataset Run。型: NUMERIC / CATEGORICAL / BOOLEAN / TEXT。作り手: 人間 / Judge / コード → これは Langfuse の **`source`** 次元に実在する（2026-07-25 確認 `LF-METRICS-002`）。
  - 2026-02-13 以降、**Judge を個別 Observation に対して直接走らせられる**（それ以前は Trace 単位のみ）。本書の「採点1件＝Generation」を Judge が名指しで評価できる。`LF-CHANGELOG-001`（2026-07-25 追記）

## 集計軸の置き場（2026-07-25 追加 / `LF-METRICS-002`）

**「後で切りたい軸」は、切りたい view の dimension に実在する場所へ置く。metadata とタグはフィルタ用であって、ブレイクダウン用ではない。**

`scores-numeric` view はスコア値（`value`）を持つが `tags` を dimension に持たない。逆に `traces` view は `tags` を持つがスコア値を持たない。したがって「スコアを◯◯別に割る」には、◯◯を score dimension に載せる必要がある。

| 本書で切りたい軸 | 載せる先（score dimension） |
|---|---|
| 採点器の世代 | `observationModelName`（Generation の model 名） |
| `case_type` | `traceName` または score の `name`（+ 保険としてタグ） |
| 評価者の種類（人間 / Judge / コード） | `source` |
| プロンプト版 | `observationPromptName` / `observationPromptVersion` |

**trace とタグは immutable**（作成後にUIで追加・編集できない `LF-TAGS-001`）。後から足せないので、迷ったら冗長に付ける。
- **Score Config** — Score の型・範囲・カテゴリを固定する定義。名前の乱立を防ぐ。
- **Session** — 複数 Trace の束（会話・一連の操作）。
- **Annotation Queue** — 人間が Trace を順に確認し Score を付けるための UI ワークフロー。
- **Dataset** — Dataset Item（input + expected）の集合。由来: 本番 Trace の選別 / 手作り / 合成。
- **Experiment（Dataset Run）** — Dataset × アプリ変種の実行。変更前後を比較する単位。
- **Prompt** — version と label（production 等）を持つ管理対象。**正本問題**（local か hosted か）は08章で ADR 化。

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
- observation-level Judge の実UI操作 [TODO-VERIFY]（`LF-CHANGELOG-001`）
- **criteria drift** — 「採点するには基準が要るが、基準は採点してみないと定まらない」という catch-22。Shankar et al. UIST 2024（`PAPER-EVAL-004`）。06章で著者自身が踏むはずの現象 [TODO-VERIFY]
- Annotation Queue → corrected output → Dataset 化の実操作 [TODO-VERIFY]
- 日本リージョンでの機能差 [TODO-VERIFY]
