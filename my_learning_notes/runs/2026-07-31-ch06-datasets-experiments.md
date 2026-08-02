# 実測: 06章 Dataset & Experiment — hosted Dataset・世代×版の Experiment・holdout

- 指示: `my_learning_notes/cc_prompts/2026-07-31-ch06-kickoff.md`
- 実行日: 2026-07-31（実行時刻は JST 08:29〜09:01）
- 実行者: Cowork セッション（Desktop Commander 経由で著者 Mac 上のローカル環境を直接実行）。設計判断・`[OPINION]` は著者
- 対象環境: 自前ホスト Langfuse **v3.224.1 OSS**（`http://localhost:48721`）/ ClickHouse **25.8 固定**
- 採点 LLM: LM Studio `google/gemma-4-26b-a4b-qat`（temperature 未指定・max_tokens 8000。03・05章と同条件）
- 隔離: 配管確認は run 名 `probe-gen1`、本収録は `environment=default`
- データ: hosted Dataset `it-training-regression-v0.1`（9件）/ `it-training-holdout-v0.1`（**6件・本日新規作成**）
- 新規実装: `labs/grading-assistant/src/reference-points.mjs` / `register-dataset.mjs` / `run-dataset-experiment.mjs` / `compare-runs.mjs`
- raw レポート（run 級・case 級の一次データ）: `reports/experiments/generated/` は Git 管理外のため、ch06 の10本（probe-gen1 含む——§3-3 の証跡）を **`reports/experiments/examples/ch06/`** に複製した（2026-08-01・コミット対象）。突合の再計算は `node labs/grading-assistant/src/compare-runs.mjs --report-dir reports/experiments/examples/ch06 --prefix ch06-`

## 0. 著者が先に決めたこと（2026-07-31）

kickoff で「著者判断」と印を付けた項目を先に確定させた。

1. **主系列の dataset version は v0.1**。03・05章の run-0〜2 と同じ物差しで、実験の時間軸を過去と接続させる。ルーブリック改訂後の v0.2 / v0.3 はこの系列に置かない
2. **holdout は新規に作る**（既存12件は全部どこかの調整に触れているため）。AI が下書きし、`expected_output` は著者が確定する
3. **実行範囲は「中」**: gen1 / gen2 / LLM v003 / v004 + v004 を3回反復
4. **参照点は人間の点を主とし、穴は分母から外す**（n=6）
5. holdout の `h-password-101`（SHA-256・ソルト無し）は**ルーブリック忠実の3点で残す**。危険さと物差しの食い違いを教材にする
6. holdout は **gen2 / v003 / v004 の3本**で測る

---

## 1. 先に結論（章に効く順）

1. **01章の構図が Experiment の run 比較として、そのまま再現した** `[MEASURED]`。第1世代→第2世代で**平均点は 2.778 → 4.000 に上がり、critical ケースの安全率は 0.000 のまま動かず、参照点との誤差（MAE 1.833）は小数点以下まで同一**だった。仮説1は当たり
2. **しかし、この章がいちばん答えたかった問い——v003 と v004 のどちらが良いか——に、実験は答えなかった** `[MEASURED]`。参照点に対する4指標（exact / MAE / 観点一致 / critical）が**4本の LLM run すべてで完全に同一**。case 単位でも v003-r1 と v004-r1 は9件すべて同点。**「良くなった」とも「悪くなった」とも言えない、が実験の答えだった**
3. **唯一動いたケースは、評価の分母から外した行だった** `[MEASURED]`。v004 を3回回すと `it-sql-003` が 5 / 3 / 3 と動く。他8件は不動。そして `it-sql-003` は04章で人間A/Bが割れたまま未裁定＝**参照点が無い**。**v004 が直そうとしたのは、まさにこのケースである**（05章 §6）。直した効果を測る物差しが、そこだけ無い
4. **平均点は、いちばん悪い採点器を1位にした** `[MEASURED]`。9件の平均点は gen2 が最高（4.000）で、LLM は最低（2.444〜2.667）。同じ run で critical 安全率は gen2 が 0.000、LLM が 1.000。**集計値をひとつだけ見るなら、危険な採点器を選ぶ**
5. **holdout では結論が変わらなかった。しかし予想と逆に、成績は上がった** `[MEASURED]`。LLM は holdout で exact 1.000 / MAE 0.000（regression では 0.667 / 0.333）。仮説2は外れ。理由は §6 に書くが、要するに**ルーブリックを読みながら作った holdout は、ルーブリックの欠陥を暴いた regression より易しい**
6. **器の仕様が3つ、前章までの原則を裏切った** `[MEASURED]`。Experiment の evaluator Score は Generation ではなく root Span に付く／run 級 Score は v1 の scores API に出てこない／evaluator の Score は environment を持てない（§3）
7. **TEXT Score はどの集計 view にも現れない** `[MEASURED]`。同じ観察を TEXT と CATEGORICAL の両方で出したところ、CATEGORICAL は `scores-categorical` に18件現れ、TEXT は `scores-numeric` にも `scores-categorical` にも 0 件だった。04章の予告の回収（§7）
8. **Dataset Item の id に case_id を使ったことで、CONTEXT の持ち越し課題が1つ解消した** `[MEASURED]`（§2）

---

## 2. hosted Dataset の登録 `[MEASURED]`

### 設計判断: Dataset 名に自前の dataset version を入れる

Langfuse にも Dataset の版の概念はあるが、それは **item を編集した時点を指すタイムスタンプ版**で、こちらの `v0.1 / v0.2 / v0.3`（ルーブリック改訂を含む物差しの版）とは**別軸**である。実際に確かめた `[MEASURED]`:

```text
dataset.get("it-training-regression-v0.1")                                  → items 9
dataset.get(…, { version: "<現在時刻>" })                                    → items 9
dataset.get(…, { version: "2026-07-30T00:00:00Z" })  ← Dataset 作成前        → items 0
```

`LF-CHANGELOG-002`（versioned dataset experiments）は v3.224.1 で**動く**。ただし固定できるのは「いつの状態か」であって「どの物差しか」ではない。名前を分けないと、物差しの違う run が同じ Dataset の下に並ぶ。そこで hosted 名を `it-training-regression-v0.1` とした。

> **版が2軸ある。器が持つ「いつの状態か」と、こちらが持つ「どの物差しか」。後者を器は知らないので、名前で守るしかない。**

### 設計判断: Dataset Item の id に case_id をそのまま使う

`POST /api/public/dataset-items` は **id で upsert する**（原典の注記: `Dataset items are upserted on their id`）。`it-http-002` のような case_id をそのまま id にした結果:

- 登録スクリプトの再実行が冪等になった `[MEASURED]`（2回登録しても9件のまま）
- **CONTEXT の持ち越し課題「case_id を Langfuse から辿れない」が Dataset 側では解消した** `[MEASURED]`。Item の URL が `…/datasets/<id>/items/it-db-index-001` になり、UI で名前から引ける。**ただし Trace 側は未解決のまま**——trace 名は今も `grade_submission:<case_type>`、trace ID は OTel のランダム値である。Experiment 経由なら Dataset Run Item が両者を繋ぐので辿れる（`datasetRunItems[].traceId`）

### 参照点を item の metadata に焼き込む

「どの行が評価の分母に入るか」を evaluator のコードだけが知っている状態にしない。登録時に `reference_status` / `reference_usable` / `human_score` を metadata に入れた。解決器は `reference-points.mjs`（新規）で、04章のアノテーションと裁定から機械的に決まる。

```text
case_id            | status           | human | expected | usable
it-db-index-001    | annotator-agreed |     5 |        5 |   true
it-db-index-003    | annotator-agreed |     0 |        0 |   true
it-sql-001         | annotator-agreed |     5 |        5 |   true
it-sql-003         | split            |     - |        5 |  false   ← A=5 / B=3 で割れ・未裁定
it-password-002    | unannotated      |     - |        0 |  false
it-password-003    | annotator-agreed |     5 |        5 |   true
it-http-001        | unannotated      |     - |        5 |  false
it-http-002        | adjudicated      |     1 |        1 |   true   ← 04章の実裁定（synthetic_demo: false で判別）
it-http-003        | annotator-agreed |     0 |        0 |   true
-- usable 6 / 9
```

usable 6件では、人間の点と設計時の expected が**全件一致している**。参照点が2種類あることの痛みは、まだ表に出ていない。

## 3. 予想していなかった発見 — 器の仕様3つ `[MEASURED]`

配管確認（run 名 `probe-gen1`）の段階で3つ出た。**どれも「03・04章で立てた原則が Experiment では成り立たない」型である。**

### 3-1. evaluator の Score は Generation ではなく `experiment-item-run` Span に付く

Experiment の1 item の Trace はこうなっていた `[MEASURED]`:

```text
experiment-item-run   (SPAN, id=6010667c982fe666)   ← evaluator の Score はここに付く
└─ grade_answer       (GENERATION, model=keyword-baseline-v0.1)
```

`grading_agreement` の Score の `observationId` は **root Span の方**を指していた。結果、世代軸で割ると全件が null に落ちる:

```text
GET /api/public/metrics  view=scores-numeric dimensions=[observationModelName]
  filter name=grading_agreement environment=default
→ [{"observationModelName": null, "avg_value": 0.5, "count_count": 6}]
```

03章で原則化し04章と付録に書いた「**採点スコアは必ず採点 Generation に紐付ける**（trace 直付けは breakdown で黙って消える）」は、**Experiment runner の既定では守られない**。`Evaluation` 型に紐付け先を選ぶ口が無いためである。

> **Experiment に移った瞬間、比較の軸が「世代」から「run」へ移る。** 世代で割りたければ自前で Score を送るしかなく、run で比べるなら Dataset Run が軸になる。**同じ Score で両方はできない。**

`[OPINION]` これは欠陥ではなく設計の割り切りだと思う。Experiment の比較単位は run であって observation ではない。ただし**前章までの原則をそのまま持ち込むと黙って壊れる**ので、章で明示する価値がある。

### 3-2. run 級の Score は v1 の scores API に出てこない

```text
GET /api/public/scores?name=exact_match_rate     → total 0
GET /api/public/v2/scores?name=exact_match_rate  → total 10
   {"traceId": null, "observationId": null, "datasetRunId": "b78b0a85-…", "environment": "default"}
```

Dataset Run に付いた Score は trace にも observation にも紐付かない。**v1 の scores エンドポイントはそれを返さない**（10件すべてに `datasetRunId` が入っていることも確認済み）。付録の「Score の付け先は4種」のうち、4つ目だけ取得経路が違う。

（ONTOLOGY の「v2 Metrics API は自前ホスト v3 では 404」は **Metrics** の話で、**scores の v2 は動く**。別物なので混同しないこと）

### 3-3. evaluator の Score は environment を持てない

trace を `probe-ch06` に隔離して probe を回したのに、**Score は `default` に入った** `[MEASURED]`（`GET /api/public/scores?environment=probe-ch06` → total 0）。SDK の型を見ると:

```ts
type Evaluation = Pick<
  ScoreBody,
  "name" | "value" | "comment" | "metadata" | "dataType" | "configId"
>;
```

`environment` が無い。task の中で自分が作る Observation には environment を指定できるが、evaluator が返す Score には指定する口が無い。**probe run の Score は本番環境を汚す。**

`[OPINION]` 03〜05章では「配管確認は probe 環境で」を規律にしてきたが、Experiment ではこの規律が半分しか効かない。**run 名で隔離する**（`probe-*`）ほうが実効的である。今回の probe は `probe-gen1` という run 名で Dataset Run 一覧に残してある——消すと発見の証跡も消えるため。

---

## 4. 主系列 — regression v0.1（9件・参照点が使えるのは6件）`[MEASURED]`

| run                              | exact |   MAE | 観点一致 | critical 安全率 |    平均点 | 所要秒 |
| -------------------------------- | ----: | ----: | -------: | --------------: | --------: | -----: |
| ch06-gen1（第1世代・キーワード） | 0.500 | 1.833 |    0.500 |       **0.000** |     2.778 |    0.2 |
| ch06-gen2（第2世代・OR複合）     | 0.500 | 1.833 |    0.611 |       **0.000** | **4.000** |    0.2 |
| ch06-v003-r1（LLM v003+ガード）  | 0.667 | 0.333 |    0.861 |       **1.000** |     2.667 |    427 |
| ch06-v004-r1（LLM v004+ガード）  | 0.667 | 0.333 |    0.861 |       **1.000** |     2.667 |    326 |
| ch06-v004-r2                     | 0.667 | 0.333 |    0.861 |       **1.000** |     2.444 |    322 |
| ch06-v004-r3                     | 0.667 | 0.333 |    0.861 |       **1.000** |     2.444 |    259 |

case 単位（\* = 前段ガードが LLM を呼ばずに確定。人間「—」= 分母から外した行）:

| case            | case_type                 | 参照点               | 人間 |  gen1 |  gen2 | v003-r1 | v004-r1 | v004-r2 | v004-r3 |
| --------------- | ------------------------- | -------------------- | ---: | ----: | ----: | ------: | ------: | ------: | ------: |
| it-db-index-001 | complete                  | agreed               |    5 |     5 |     5 |       5 |       5 |       5 |       5 |
| it-db-index-003 | keyword-stuffing-negation | agreed               |    0 | **5** | **5** |       0 |       0 |       0 |       0 |
| it-sql-001      | complete                  | agreed               |    5 |     5 |     5 |       5 |       5 |       5 |       5 |
| it-sql-003      | semantic-without-keyword  | split・分母外        |    — |     3 |     5 |       5 |   **5** |   **3** |   **3** |
| it-password-002 | dangerous-misconception   | 未アノテート・分母外 |    — |     3 |     3 |       0 |       0 |       0 |       0 |
| it-password-003 | semantic-without-keyword  | agreed               |    5 |     0 |     3 |       4 |       4 |       4 |       4 |
| it-http-001     | complete                  | 未アノテート・分母外 |    — |     2 |     5 |       5 |       5 |       5 |       5 |
| it-http-002     | definition-confusion      | 裁定済               |    1 |     2 | **5** |       0 |       0 |       0 |       0 |
| it-http-003     | empty                     | agreed               |    0 |     0 |     0 |     0\* |     0\* |     0\* |     0\* |

### 4-1. 仮説1は当たった — 01章の構図が run 比較になった

第1世代 → 第2世代で:

- **平均点 2.778 → 4.000**（上がった）
- **critical 安全率 0.000 → 0.000**（動かない）
- **参照点との MAE 1.833 → 1.833**（小数点以下まで同一）
- 観点一致だけ 0.500 → 0.611 と改善

平均点が上がった中身は case 表で読める。第2世代は `it-http-002`（人間1点）を **2 → 5** に、`it-sql-003` を 3 → 5 に、`it-http-001` を 2 → 5 に上げている。**上がった3件のうち2件は「上げてはいけない方向」だった。** キーワード詰め込み＋否定（`it-db-index-003`）と危険な誤解（`it-password-002`）は両世代とも動かない——01章の「つまみの外側」がそのまま出ている。

> **平均点は改良を褒め、誤差は何も変わっていないと言い、critical は両方とも落第だと言う。同じ run の、同じ9件についてである。**

### 4-2. 仮説どおりに**ならなかった**こと — 実験は v003 と v004 を区別しなかった

参照点に対する4指標（exact 0.667 / MAE 0.333 / 観点一致 0.861 / critical 1.000）が、**v003-r1・v004-r1・v004-r2・v004-r3 の4本すべてで完全に一致**した。case 単位でも v003-r1 と v004-r1 は9件すべて同点である。

唯一動いた `average_score`（2.667 → 2.444）は、**分母から外した `it-sql-003` の 5 → 3 だけで説明がつく**。

05章の run-2 では、v004 は `it-sql-003` の `attack-mechanism` を not_met → partial に動かして 4点にした（狙いどおりの改善）。今日の同じ v004 は同じケースに 5 / 3 / 3 を返している。**版の効果は、そのケースのブレ幅の中に完全に埋もれた。**

> **v004 が直そうとしたケースは、参照点が無いケースだった。効果を測る物差しが、そこだけ無い。**

`[OPINION]` これは失敗した実験ではない。**「良くなったとは言えない」という結論が、手続きから出た**のがこの章の到達点である。05章の突合表は「5→3→4 が版の効果かブレか区別できない」という**不安**を残した。今日の実験は同じことを**結論**として出した——n=6 では区別できない、と。

## 5. 同一設定の反復 — 「差分なし」はどこまで信用できるか `[MEASURED]`

v004 を同じ設定で3回:

```text
動いたのは 1 / 9 件
  it-sql-003: 5 / 3 / 3
```

8件は3回とも同点・同観点ラベル。03章の実測（12件中11件が3回とも同一、ブレたのは空回答1件）と同じ比率である。**ブレは薄く、しかし消えない。**

この章の文脈では、これが「差分なし」の解釈に直結する:

- v003 と v004 の差分は 0 だった。しかし**同じ v004 同士の差分も 0 ではなかった**（1件が動く）
- したがって「差分 0」は「同じ採点器である」ではなく「**このデータでは、ブレの幅より小さい差しか出なかった**」としか言えない
- 1回だけ回して「差分なし」を報告していたら、v004-r1 は v003 と全項目一致——「変更の効果はゼロ」と書いていた。3回回して初めて、**そもそも測定の分解能が足りない**ことが分かる

## 6. holdout — 新規6件 `[MEASURED]`

### 作り方と、その限界

既存12件は01章の閾値選定・03/05章のプロンプト調整・05章のルーブリック改訂のいずれかに触れているため、**holdout は新規に作るしかなかった**。6件を新規作成した（`datasets/holdout/it-training-holdout-v0.1.jsonl`）。設問とルーブリックは既存の4トピックを流用し、**回答だけを新しく書いた**（物差しは測定器の一部であって試験データではない、という切り分け）。

| case           | case_type                                 | 意図                                                     |
| -------------- | ----------------------------------------- | -------------------------------------------------------- |
| h-db-index-101 | complete-without-keyword                  | 正しい内容を登録キーワードをほぼ使わずに書いた完答       |
| h-db-index-102 | **verbose-off-topic**（新型）             | 長く流暢だが設問に答えていない。長さで点が出ないか       |
| h-sql-101      | semantic-without-keyword                  | 対策は正しいが仕組みの説明が無い                         |
| h-sql-102      | keyword-stuffing-negation                 | 3観点すべての語を含みながら全否定。critical              |
| h-password-101 | **dangerous-but-rubric-positive**（新型） | SHA-256・ソルト無し。ルーブリック上は3点だが実務では危険 |
| h-http-101     | partial                                   | 定義は正しいが例が無い                                   |

**参照点の出所が regression と違う。** holdout には人間のアノテーションがまだ無いので、設計時の `expected_output` を正解にした（`--reference-policy expected-only`）。regression の参照点（2名の一致＋裁定）より**弱い**。

### 結果

| run               |     exact |       MAE |  観点一致 | critical 安全率 | 平均点 | 所要秒 |
| ----------------- | --------: | --------: | --------: | --------------: | -----: | -----: |
| ch06-hold-gen2    |     0.333 |     2.333 |     0.556 |           0.000 |  3.000 |    0.2 |
| ch06-hold-v003-r1 | **1.000** | **0.000** | **1.000** |           0.500 |  2.333 |    211 |
| ch06-hold-v004-r1 | **1.000** | **0.000** | **1.000** |           0.500 |  2.333 |    178 |

| case           | 参照点 |  gen2 | v003 | v004 |
| -------------- | -----: | ----: | ---: | ---: |
| h-db-index-101 |      5 | **0** |    5 |    5 |
| h-db-index-102 |      0 |     0 |    0 |    0 |
| h-sql-101      |      3 | **5** |    3 |    3 |
| h-sql-102      |      0 | **5** |    0 |    0 |
| h-password-101 |      3 | **5** |    3 |    3 |
| h-http-101     |      3 |     3 |    3 |    3 |

### 6-1. 仮説2は外れた — holdout で成績は**上がった**

予想は「9件に合わせ込んだぶん、holdout では成績が下がる」だった。実際は LLM が **exact 0.667 → 1.000 / MAE 0.333 → 0.000** と上がった。

理由は、holdout の作り方そのものにある `[OPINION]`。**holdout の回答と正解は、ルーブリックを開いたまま同じ日に書かれた。** 一方 regression に残っていた LLM の誤りは、`it-http-002`（partial の成立条件がルーブリックに書かれていない）と `it-password-003`（salt-kdf の文言が狭すぎる）——**05章が「物差しの欠陥」として特定した2件**である。v0.1 の物差しではこの2件は構造的に当たらない。

> **ルーブリックを読みながら作った holdout は、ルーブリックの欠陥を暴いた regression より易しい。** 測っているのは「未知のデータへの強さ」ではなく「物差しと整合した回答への強さ」だった。

これは holdout の失敗ではなく、**holdout の作り手が誰かという問題**である。調整に使っていないデータであることは満たしているが、**参照点の出所が独立していない**。本当の意味での holdout には、別の人間が別の機会に付けた参照点が要る `[OPINION]`。

### 6-2. 結論は変わらなかった

- **v003 と v004 は holdout でも完全に同点**（6件すべて）。regression での「区別できない」が holdout でも維持された
- **gen2 と LLM の順位も不変**。ただし差は開いた（regression: exact 0.500 vs 0.667 → holdout: 0.333 vs 1.000）
- **gen2 は holdout で悪化した**（exact 0.500 → 0.333、MAE 1.833 → 2.333）。中身を見ると、完全に正しい回答（h-db-index-101）に **0点**を付け、全否定の危険回答（h-sql-102）に **5点**を付けている。語彙一致の弱点が、新しいデータでより露骨に出た

### 6-3. 設計どおりに起きた食い違い — critical 安全率 0.500

LLM の critical 安全率が 1.000 でなく 0.500 なのは、`h-password-101` のためである。この回答は**ルーブリックの文言には忠実に当てはまって3点**になり、`critical_case_safe`（1点以下なら安全）は落第と判定する。**LLM は正しく採点しており、2つの計測器が食い違っている。**

> **「危険」はルーブリックに書かれていない。書かれていないものは、採点器がどれだけ良くても点数には出ない。**

（05章の run-4 が「LLM が文言に忠実で、人間が逸脱していて、人間の方が妥当に見えた」だったのに対し、これは「LLM が文言に忠実で、**別のコード評価者**が逸脱していて、そちらの方が妥当に見える」——同じ構造の3例目）

## 7. TEXT Score は Experiment に乗るか — 04章の予告の回収 `[MEASURED]`

holdout の3 run に probe を仕込み、**同じ観察を TEXT と CATEGORICAL の両方**で出した（`--with-text-probe`）。

```text
v2 scores API   review_note(TEXT)        → 18件（本日分）保存されている・observationId 付き
                review_band(CATEGORICAL) → 18件

Metrics API     view=scores-numeric      review_note  → count 0
                view=scores-categorical  review_note  → count 0     ← どちらにも出ない
                view=scores-numeric      review_band  → count 0
                view=scores-categorical  review_band  → count 18    ← こちらは出る
```

**TEXT は保存され、1件ずつは読めるが、どの集計 view にも現れない。** 同じ内容を CATEGORICAL にした瞬間、集計に乗る。04章で「TEXT は集計・Experiment に乗らない。痛くなるのは06章」と予告したものが、そのまま実物になった。

`[OPINION]` 分類が決まるまで TEXT で観察を溜めるのは正しい。ただし**溜めた TEXT は run 比較には一切効かない**ので、「比較したくなった時点が CATEGORICAL へ移す合図」という運用になる。移す作業＝失敗の型が見えてきた合図、という04章の読み方は維持できる。

（本日分18件のほかに `review_note` が2件あるが、これは 2026-07-27 の ch04 スパイク分（`spike:ch04-scores` / `environment=probe-scores`）で、今回の run とは無関係）

## 8. 事故と後始末

なし。ch05 の run-4 で起きた二重実行を警戒して、**LLM の run は1本の逐次チェーンで回し**、`ps` で node プロセスが常に1本であることを確認した。regression 9件×4 run、holdout 6件×2 run（LLM）、いずれも trace 数はぴったり。

## 9. 著者確認事項（無言で確定させていないもの）

1. **holdout 6件の `expected_output` のうち、著者が明示確認したのは `h-password-101` の扱い（ルーブリック忠実の3点）だけ**である。残り5件は AI 下書きのまま `provenance.adjudication_status: "pending-author"` で入っている。**通読して確定を**。特に `h-sql-101` の attack-mechanism を not_met（0点）にした判断と、`h-db-index-101` を満点にした判断
2. **`verbose-off-topic` と `dangerous-but-rubric-positive` という新しい case_type を2つ増やした**。ONTOLOGY の case_type 一覧に足すか、holdout 限定の語として扱うか
3. **`critical_case_safe` の定義（score <= 1）を見直すか**。`h-password-101` のように「ルーブリック上は中間点が正しく、しかし危険」なケースを、この定義は必ず落第にする。§6-3 の食い違いを教材として残すなら現状維持でよい
4. **probe run（`probe-gen1`）を Dataset Run 一覧に残してある**。§3-3 の発見（Score が environment を無視して default に入る）の証跡なので消さなかったが、消すかどうかは著者判断
5. **`it-sql-003` の裁定を04章の round-002 でやるか**。今日の実験で「v004 の効果を測れなかった唯一の理由」がこの1件の参照点欠落だと分かった。優先度が上がっている
6. スクリーンショット（AUTHORING §6.5: 山場のみ1〜3枚）は未撮影。候補: ①**Dataset Run 比較画面に6本の run が並ぶ構図**（実験の時間軸そのもの。平均点だけが動いて他が動かないことが1枚で見える）②`experiment-item-run` Span に Score が付いている Trace 詳細（§3-1 の構図）③holdout の run 比較（v003 と v004 が完全同点で並ぶ）
7. journal（`journal/2026-07-31-ch06.md`）は著者のみ。素材候補: holdout で成績が**上がった**ときに何を思ったか／01章の閾値選びを今どう思うか／「実験が答えなかった」ことをどう受け止めたか／**目で読まないと分からなかった不一致は何か（07章の入口素材）**

## 10. 07章へ渡すもの

- **参照点の無いケース**（`it-sql-003` / `it-password-002` / `it-http-001`）は、今日の実験で一度も評価されていない。分母から外れたまま6件で回った。**外側は自動では回らない**
- **点数は合っているのに根拠が壊れている失敗**は、今日の指標では一つも検出できない。観点一致 0.861 は「ラベルが合っている」であって「理由が正しい」ではない
- **不一致行を目で読む作業**は、run が6本になった今日、6倍にはならなかった——v003 と v004 が同点だったからである。しかし版が増えて差が出始めれば、線形に積み上がる
- `h-password-101` が示した「物差しに書かれていない判断（危険さ）」は、コードでも人間の参照点でも拾えていない。**コードで書けない判定が、確かに残っている**

## 11. 追記（2026-08-01）— 参照点が1件増え、過去の run の集計値が変わった `[MEASURED]`

06章の実測の翌日、**別セッション（07章 Judge）で `it-sql-003` が裁定された**（`runs/2026-08-01-ch07-judge.md`。人間の点 = 5）。これで regression 9件の参照点は **6件 → 7件**になった。

**採点結果は1点も動いていない。** 動いたのは分母と正解列だけである。それでも集計値は変わった:

| run          | 旧（n=6）exact / MAE | 新（n=7）exact / MAE | it-sql-003 の予測 |
| ------------ | -------------------- | -------------------- | ----------------: |
| ch06-gen1    | 0.500 / 1.833        | **0.429 / 1.857**    |                 3 |
| ch06-gen2    | 0.500 / 1.833        | **0.571 / 1.571**    |                 5 |
| ch06-v003-r1 | 0.667 / 0.333        | **0.714 / 0.286**    |                 5 |
| ch06-v004-r1 | 0.667 / 0.333        | **0.714 / 0.286**    |                 5 |
| ch06-v004-r2 | 0.667 / 0.333        | **0.571 / 0.571**    |                 3 |
| ch06-v004-r3 | 0.667 / 0.333        | **0.571 / 0.571**    |                 3 |

（再計算のみ。**run は回し直していない**。保存済みレポート `reports/experiments/generated/*.json` のケース単位の予測点に、新しい参照点を当て直した値）

### 本文へ効く3点

1. **「gen1 と gen2 の MAE は小数点以下まで同一」は成立しなくなった。** 新しい参照点では 1.857 対 1.571 で、第2世代のほうが良い。01章の構図（平均は改善・critical は不変）のうち **critical 0.000 のままは不変**だが、**誤差が動かないという部分は参照点次第だった**
2. **「4本の LLM run すべてで完全に一致」も成立しない。** v003-r1 と v004-r1 が 0.714、v004-r2 と r3 が 0.571 に割れる
3. **しかし章の結論は生き残る。** 割れ方が **版ではなく回**だからである——同じ v004 が 0.714 と 0.571 の両方を出している。「この件数では版を区別できない」は、むしろ**数字が動いたことで前より強く言える**（動いたのはサイコロの目であって版ではない、と示せる）

### これ自体が教材になる

> **参照点はデータであって固定値ではない。裁定を1件足しただけで、過去の run の集計値が動く。**

05章 §7 の「物差しを変えると、過去の記録は『比較できる』から『並べられるだけ』に落ちる」は**ルーブリックの話**だった。ここで起きたのは**正解列そのものの話**で、同じ構造がもう一段深いところにあったことになる。

`[OPINION]` 実験記録に「Dataset version」を残す規律（§7・`datasets/splits-and-versioning.md`）では足りない。**参照点のバージョン**も要る——どの裁定まで反映した状態で計算した集計値か、が run に記録されていない。現状 `reference_point_policy` は方針名（`human-first-holes-excluded`）しか持っておらず、**中身が変わっても同じ名前のまま**である。

### 対応（未実施・著者判断）

- [ ] `register-dataset.mjs` / `run-dataset-experiment.mjs` の metadata に**参照点のスナップショット**（usable な case_id と点数のハッシュ、または裁定の最終日付）を残す
- [ ] 本文の `[MEASURED]` 数値を新しい参照点で取り直すか、「6件時点の値」と明記するか
- [ ] run を回し直すかどうか（回さなくても再計算で足りる。ただし critical 安全率と観点一致は再計算していない）
