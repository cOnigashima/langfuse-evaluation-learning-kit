---
title: "付録: Score仕様ノート"
---

<!-- source_ids: LF-SCORE-001, LF-SCORE-002, LF-EVAL-006, LF-METRICS-002 -->
<!-- status: reference（2026-07-27 Step 4 で旧04稿(04-scores.md)の仕様実測を集約。初出の場所ではなく参照用。実測の出所: runs/2026-07-25-spike-segment-dimensions.md / runs/2026-07-26-ch04-scores-send.md。自前ホスト Langfuse v3.224.1 OSS で確認。バージョンが違えば挙動が変わりうる） -->

本文の各章で一度は痛みとともに登場した Score の仕様を、参照用にまとめたノートです。ここで初めて出てくる話はありません。各項に「どの章で痛むか」を添えています。

## 型は4つ、と書いてあります — 実際には5つあります（04章・06章）

<!-- TODO(rewrite:reader): 冒頭で「ここで初めて出てくる話はありません」と宣言しているが、CORRECTION 型の存在・scores-numeric が BOOLEAN を含むこと・view と型が1対1でないことは本文のどこにも無い。宣言を直すか本文に初出を作るかを決める -->
<!-- TODO(rewrite:hands-on): 付録全体に実測の再現方法が1つも無い。各項に確認用の1行（curl か画面経路）を添えると、付録が読み物から道具になる。REVISIONS R-05 の「そのまま使えるセット」に最も近い場所 -->
<!-- TODO(rewrite:density): R-02 の主要な逃がし先。ただし先に「本文にはどこまで書くか」の線を決める（例: 本文には結論1行、理由と検証は付録）。逆リンク（本文のどの見出しから来たか）も無いので相互参照にする -->

公式ドキュメントの型は NUMERIC / CATEGORICAL / BOOLEAN / TEXT の4つ。**稼働インスタンス自身が配信する OpenAPI 定義には5つあります** `[MEASURED]`。

```yaml
ScoreDataType:
  enum: [NUMERIC, BOOLEAN, CATEGORICAL, CORRECTION, TEXT]
ScoreConfigDataType:
  enum: [NUMERIC, BOOLEAN, CATEGORICAL, TEXT] # CORRECTION の Config は作れない
```

5つめの `CORRECTION` は、点ではなく**修正後のテキストそのもの**を入れる器です（`value` は常に `0`、中身は `stringValue`。Trace 詳細の Preview タブに「Corrected Output」欄が常設）`[MEASURED]`。値域もカテゴリも無いものに固定する仕様が無いため Config が作れず、後述の「`ANNOTATION` には `configId` 必須」にも `CORRECTION` だけ例外があります `[MEASURED]`。本書では使いませんが、「4つ」と覚えていると人間の修正を扱う設計で存在しない前提を置くことになります。

## BOOLEAN の値は `0` / `1`（03章）

`true` / `false` の真偽値ではありません。生の `true` を送ると型検証で弾かれます（03章の疎通で実測 `[MEASURED]`）。`value: 0 | 1` + `dataType: "BOOLEAN"`。命名は `true` 側が望ましい状態になるよう揃えると（`critical_case_safe` など）、平均がそのまま「安全率」として読めます `[OPINION]`。

## TEXT が閉じているのは「集計・比較・自動評価」であって「記録」ではない（04章・06章）

> **TEXT Score は集計も比較もできないため、Experiment・LLM-as-a-Judge・Score Analytics のいずれでも使えません** `[SOURCE]`（`LF-SCORE-002`。原典文言の再確認候補 `[TODO-VERIFY]`）。

実測でも `scores-text` という view は存在せず、指定すると 400 で許可一覧（`traces | observations | scores-numeric | scores-categorical | scores-boolean`）が返ります `[MEASURED]`。一方、TEXT の Score Config は作成でき、Annotate パネルには出ます `[MEASURED]`——**人間が書き留める道具としては生きています**。探索の初期に TEXT で観察し、失敗の型が見えたら CATEGORICAL へ移す、という手順を最初から見込んでおきます（移せていない TEXT は06章の Experiment に一切乗りません）。

## view と型は1対1ではない（08章）

<!-- TODO(rewrite:term): view / dimension / breakdown が未定義。Metrics API のデータモデルは 03 でも説明されておらず、付録が前提にしている「本文で痛んだ」が成立していない -->

> **`scores-numeric` は BOOLEAN Score も含んで数えます**（CATEGORICAL は含みません）`[MEASURED]`。

純粋な数値スコアだけを集計したいなら `dataType` でのフィルタが要ります。「view を選べば型で絞れる」と思って書くと、平均に真偽値が混ざります。

## 付け先と「消える」挙動（03章・08章）

1つの Score が参照するのは Trace / Observation / Session / Dataset Run のうち**ちょうど1つ**（紐付け先が4種であることは `[SOURCE]`（`LF-SCORE-002`）。「ちょうど1つ」＝排他であることの原典文言は未確認 `[TODO-VERIFY]`）。集計を次元で割ったときの挙動は3通りに分かれます `[MEASURED]`。

| Score の付け先                        | 世代別（`observationModelName`）に割ったとき |
| ------------------------------------- | -------------------------------------------- |
| model 名を持つ Generation             | 該当世代の行に入る                           |
| model 名の無い Observation            | `null`（UI では "n/a"）の行に入る＝見える    |
| **Trace（Observation に紐付けない）** | **どの行にも入らない。黙って消える**         |

全体集計には現れるのに、割った瞬間だけ数が減る——間違えたことに後から気づく手がかりが画面に出ません。**採点スコアは採点した Generation に紐付けて送る**（03章の原則）はこの実測に基づきます。消えたことに監視が気づけない、という側面は08章で再訪します。

## `source` は「誰が測ったか」ではなく「どの経路で入ってきたか」（04章・07章）

`source` の値は3つで、**ingestion API の `ScoreBody` にはそもそも `source` を指定するフィールドがありません** `[MEASURED]`。

| `source`     | 意味                                          | 誰が入るか                                                        |
| ------------ | --------------------------------------------- | ----------------------------------------------------------------- |
| `ANNOTATION` | UI / 専用APIからの注釈                        | 人間                                                              |
| `EVAL`       | Langfuse **内部**評価器（外部からは指定不可） | マネージド Judge 等                                               |
| `API`        | SDK・ingestion 経由                           | **それ以外すべて**（自分のコードも、自前 Judge も、thumbs up も） |

人間だけは分かれます。コードと Judge は両方 `API` に潰れます——この区別の設計（`name` で割るか `configId` で割るか）は07章の実地課題です。

## `configId` の非対称（04章・07章）

- **`source=ANNOTATION` には `configId` が必須**（`CORRECTION` を除く）`[MEASURED]`。Config を作らずに人間の判断を「人間の判断として」送る道はありません
- 逆は成り立たず、`source=API` の Score にも `configId` は任意で付けられます `[MEASURED]`
- **同名の Score Config は複数作れます** `[MEASURED]`。`configId` を次元にした集計は正しく割れますが（24件ずつ確認）、**Score Analytics は `name` × `source` 単位で合算**し、**Annotate パネルは同名 Config の説明文を表示しない**ため、画面上では区別が消えます `[MEASURED]`。「API では割れて、画面では割れない」——07章でこの案を採るかどうかの決め手になります

## Score Config は immutable、archive は「入力の選択肢から外す」だけ(04章)

archive 前後で、Trace 詳細の Score チップ表示・Metrics API の集計（archived な `configId` の行も件数ごと）・既存データのすべてが不変で、Annotate の選択肢がグレーアウトするのみ。復元は1クリック `[MEASURED]`。基準を変えるときは新 Config を作って旧を archive する運用になります——過去の Score が何を意味していたかを壊さないための設計です。

## comment は往復する（04章）

152件すべてに理由付き comment を添えて送信し、API でそのまま取得、UI では Score チップの吹き出しで全文表示（日本語可）を確認 `[MEASURED]`。「なぜこの値か」を値の隣に置いたまま運べます。

## metadata は集計の次元にならない（03章・08章）

Score や Trace の metadata を Metrics API の breakdown 次元に指定すると 400 で拒否されます。**フィルタとしては効きます** `[MEASURED]`。「後で切りたい軸」は次元に実在する場所（trace 名・model 名・`version` 等）へ、詳細は metadata へ——という線引きの根拠です。
