---
title: "Datasetを育て、Experimentで比較する"
---

<!-- source_ids: LF-DATA-001, LF-EXP-001, LF-EXP-002, LF-EXP-003, LF-EXP-004, LF-RESOURCE-001, LF-CHANGELOG-002 -->
<!-- status: rough-draft（2026-07-31 実測完了。hosted Dataset 登録・世代×版 Experiment・v004 3回反復・holdout 新規6件までを一周。実測記録: my_learning_notes/runs/2026-07-31-ch06-datasets-experiments.md。設計は journeys/ch06.md。So What・[OPINION] の確定・journal・スクショは author-rewrite 待ち） -->

:::message
この章は実測済みの下書き（rough-draft）です。数値と操作はすべて実行記録に基づきますが、文章は著者の書き直し前です。
:::

## この章で解く問題

<!-- TODO(rewrite:reader): 章の入口で「この章を読むのに必要な事実」を再掲する。いまは05の突合表・01の閾値・03の捏造・04の裁定を、参照先を開かないと読めない形で引いている（AUTHORING §6.8） -->
<!-- TODO(rewrite:term): run-0 / run-1 / run-2 は05の実測記録の内部ラベル。読者向けには内容で呼ぶ（「ガードだけ入れた回」「プロンプトを直した回」）。AUTHORING §7 の内部ラベル禁止 -->

前の章で、プロンプトの版は追えるようになりました。v001 から v004 まで、どの版がどの Score を出したかが器の上で割れます。そこで当然、こう言いたくなります——「v003 と v004、どちらが良いのか」。

前の章の終わりで、その比較を手作業でやっています。run-0（v003）・run-1（v003+ガード）・run-2（v004+ガード）を同じ 9 件に流し、expected・人間 A・人間 B・裁定・機械の列を並べた突合表を作りました `[MEASURED]`（記録: `my_learning_notes/runs/2026-07-30-ch05-prompt-management.md` §7）。その表で `it-sql-003` は 5 → 3 → 4 と動いています。ガードは無関係だと分かっているので、候補は 2 つ——v004 の効果か、採点のブレか。**表は、この 2 つを区別してくれません。**

もう 1 つ、第 1 章から持ち越した宿題があります。第 2 世代の類似度閾値 0.025 は、**評価に使うのと同じ 12 件に最も当たるように選んだ値**でした `[MEASURED]`（選定手順の記録: `my_learning_notes/runs/2026-07-25-baseline-v2.md`）。第 1 章では「レガシーの由来として現実的」で流しましたが、これには名前が付きます。

> **調整に使ったデータで評価してはいけない。**

手元のデータに一番当たる設定を選んだのだから、そのデータでの成績が良いのは当たり前で、13 件目に通用する保証はありません。そして前の章で、筆者は同じことをもう一度やりかけています。プロンプトを直すたびに同じ regression 9 件を流して見てきました。何度も見て合わせ込んだデータは、もう調整用であって評価用ではありません。

この 2 つは同じ問いに集まります。

> **「良くなった」と、何をもって言うのか。**

## ケース

採点器は三世代（第 1 世代＝キーワード辞書 / 第 2 世代＝キーワード OR 語彙類似度 / 第 3 世代＝LLM）、LLM のプロンプトは v001 から v004 まであります。第 3 章の捏造は Trace を 1 本ずつ開いて見つけましたが、版と世代がこれだけ増えると毎回そうはできません。比べ方を、手作業ではなく道具の上に固定します。

## 先に立てた仮説

実測の前に、予想を固定しました。この節は実測後も書き換えていません。外れたものは「予想と違ったこと」に書きます。

1. 世代×プロンプト版の run を並べると、第 1 章の構図——**平均は改善するが、危険な誤答（critical ケース）は不変または悪化**——が run 比較として再現される
2. holdout（調整に一度も使っていないケース）で測り直すと、regression 9 件での結論と**どこかが食い違う**。9 件に合わせ込んだぶん、成績は holdout で下がるはず
3. 参照点との一致計算は、Judge がいなくてもコードの evaluator として Dataset Run に載る

## 最初から Golden set は存在しない

<!-- TODO(rewrite:term): 見出しで Golden set が初出なのに定義が無い。「呼ばない理由」の前に「それが何か」を1文で置く（著者FB 2026-08-01「Golden Set って何？ってなると思います」）。同じ点検を regression / holdout / split / rubric / criterion / adjudication にも掛ける。AUTHORING §6.4 -->

手元に 10 件の模範回答があっても、それだけで信頼できる評価セットとは限りません。簡単な正解だけに偏っている、部分正解がない、もっともらしい誤答がない、ルーブリック自体が曖昧、開発中に何度も見て Prompt を合わせ込んでいる、本番利用者の入力分布と違う——どれも起こります。

このうち後ろの 2 つは、本書自身が踏んでいます。閾値 0.025 は 12 件への合わせ込みで生まれ、データはすべて架空です。だから本書では「Golden set」という完成品を仮定せず、**データの状態**を明示します。

```text
raw             出所そのまま（手作り or 本番の異議申し立て）
candidates      評価候補
annotated       人間ラベル付き
adjudicated     不一致を裁定済み（04章で作った）
regression      継続的に守るケース
holdout         日常開発では見ない確認用
```

<!-- TODO(rewrite:reader): 著者FB 2026-08-01「これ読めない、意味がわからない」。専門語だけで文が成立していて日本語として何も言っていない。同じ型が章内に複数ある（「hosted 化する」など）。各語を1文で説明してから使うか、日常語で言い直す -->

第 4 章で作った adjudicated が、この章で regression と holdout に分岐します。regression は日常的に何度も流して既知の能力を壊していないか見るためのもので、開発者が中身を知っていて構いません。holdout は逆で、最終候補の比較のときにだけ開き、調整中には見ません。regression だけに最適化すると過学習する——閾値 0.025 の再演——ので、その検出器を別に取っておくわけです。

何を regression に入れ、何を holdout に残すか。**この分岐のさせ方が、この章の実質です。** 件数が少ないほど、この設計が結論を左右します。

なお raw の出所は 2 つあります（第 4 章で予告したとおり）。著者が手で作ったものと、本番の異議申し立て（受講者の「この採点は納得いかない」）です。後者は人が本気で見ていて、しかも間違っている可能性が高いケースだけが集まってくる、参照点のもう一つの源です。

## Dataset item の設計

自由記述採点では、単純な `input` と `expectedOutput` だけでは足りません。設問・回答・ルーブリック・許容される論点・score range・annotation status・rubric version を持たせます。

このうち rubric version は、前の章で実物の問題になりました。ルーブリック（各ケースの `input.rubric`）を改訂すると、それは物差しの変更なので、`rubric_version` と一緒に dataset version も上がります——regression は v0.1 → v0.2 → v0.3 と 3 版になっています（ADR-0007）。dataset version が違う run の集計値を同じ表に並べると、差が「採点器の変化」なのか「物差しの変化」なのか区別できなくなるからです。

この規律は、hosted 化するときに一段やっかいになります。

## 版が 2 軸ある

Langfuse に Dataset を登録すると、Langfuse 側にも版の概念があることに気づきます。`dataset.get(name, { version })` の version は **ISO 8601 のタイムスタンプ**で、「その時点での Dataset の状態」を返します `[SOURCE]`（`LF-CHANGELOG-002`）。自前ホスト v3.224.1 で実際に動きました `[MEASURED]`。

```text
dataset.get("it-training-regression-v0.1")                       → 9 items
dataset.get(…, { version: "<現在時刻>" })                         → 9 items
dataset.get(…, { version: "2026-07-30T00:00:00Z" })  ← 登録前     → 0 items
```

Item を編集しても過去の run が参照した状態に遡れる、という意味では強力です。ただし固定できるのは**いつの状態か**であって、**どの物差しか**ではありません。`v0.1` と `v0.3` の違い——ルーブリックを改訂したかどうか——を器は知りません。

> **版が 2 軸ある。器が持つ「いつの状態か」と、こちらが持つ「どの物差しか」。後者を器は知らないので、名前で守るしかない。**

そこで hosted の Dataset 名を `it-training-regression-v0.1` としました `[OPINION]`。名前を分けないと、物差しの違う run が同じ Dataset の下に並んでしまいます。

### case_id を id にする

登録でもう 1 つ決めたことがあります。Dataset Item の id に、`it-http-002` のような case_id をそのまま使いました。API は **id で upsert する**ので `[SOURCE]`（`Dataset items are upserted on their id`）、登録スクリプトを 2 回走らせても 9 件のままです `[MEASURED]`。

副産物のほうが大きいものでした。第 4 章から持ち越していた「Langfuse の画面で `it-http-002` がどれか分からない」問題が、Dataset 側では消えました `[MEASURED]`。Item の URL がそのまま `…/datasets/<id>/items/it-db-index-001` になります。Trace 側は今も trace 名が `grade_submission:<case_type>`、trace ID は OTel のランダム値のままですが、Experiment 経由なら Dataset Run Item が両者を繋ぎます。

### 参照点は、データ側に書く

regression 9 件のうち、人間の参照点が確定しているのは 6 件だけです。残りは第 4 章のアノテーションが割れたまま未裁定のもの（`it-sql-003`）と、そもそもアノテートしていないもの（`it-password-002` / `it-http-001`）です。

穴を `expected_output` で黙って埋めると、**2 種類の参照点が 1 つの指標に混ざります**。そこで人間の点を主とし、**穴は評価の分母から外す**ことにしました `[OPINION]`。そして「どの行が分母に入るか」を evaluator のコードだけが知っている状態にせず、登録時に Dataset Item の metadata へ焼き込みました。

```text
case_id            | status           | human | expected | usable
it-db-index-001    | annotator-agreed |     5 |        5 |   true
it-db-index-003    | annotator-agreed |     0 |        0 |   true
it-sql-001         | annotator-agreed |     5 |        5 |   true
it-sql-003         | split            |     - |        5 |  false
it-password-002    | unannotated      |     - |        0 |  false
it-password-003    | annotator-agreed |     5 |        5 |   true
it-http-001        | unannotated      |     - |        5 |  false
it-http-002        | adjudicated      |     1 |        1 |   true
it-http-003        | annotator-agreed |     0 |        0 |   true
-- usable 6 / 9
```

現時点では、使える 6 件で人間の点と設計時の expected が全件一致しています。参照点が 2 種類あることの痛みは、まだ表に出ていません。

## 操作・実装

<!-- TODO(rewrite:hands-on): この節を「手を動かす」6点セットに全面的に書き直す（AUTHORING §6.6）。いまはコマンド3行だけで、(3)画面のどこを見るか (4)コードのどこを読むか (5)うまくいったかの判定 (6)つまずいたら が無い。書くべき最小: hosted Dataset 登録後に Datasets 画面で何が見えるか／Dataset Run 比較画面への辿り方／evaluator をどのファイルのどこに足すか（run-dataset-experiment.mjs の evaluators 配列）／9件登録・usable 6 が出れば成功／二重実行の見分け方 -->
<!-- TODO(rewrite:structure): 「分かったこと」と「やり方」が章全体で混ざっている。手順はこの節に集約し、器の仕様の発見は別節（または付録）へ -->

ローカルの JSONL を hosted Dataset にし、その上で Experiment を回します。

```bash
npm run datasets:check
node --env-file=.env labs/grading-assistant/src/register-dataset.mjs \
  --name it-training-regression-v0.1 --dataset-version 0.1.0
node --env-file=.env labs/grading-assistant/src/run-dataset-experiment.mjs \
  --dataset-name it-training-regression-v0.1 --grader gen2 --run-name ch06-gen2
```

JS/TS SDK の Experiment runner は、local data または Langfuse 上の Dataset を task に通し、item-level / run-level の evaluator を適用します `[SOURCE]`（`LF-EXP-002`）。重要な差は、**local data の実験では Trace と Score は作られても、run 同士を並べる Dataset Run 比較画面は作られない**ことです。「同じデータで比べたか」を器に保証させたいなら、hosted Dataset に紐付いた run が要ります。

評価者はこの章ではコードと人間だけです。Judge は次章です。参照点との一致・誤差・観点一致は、adjudicated がデータとして存在するので決定論で出ます。第 4 章で作ったコードの判断（`format_valid` / `score_in_range` / `critical_case_safe` / `answer_nonempty`）もそのまま evaluator になります。

## 前章までの原則が、3 つ壊れた

<!-- TODO(rewrite:density): 器の仕様の発見3つは、読者の動線（Dataset を作る→実験を回す→結果を読む）より前に出ていて、初見だと何の話か分からない。本文に残すのは1つに絞り、残りは付録へ送る候補（REVISIONS R-02） -->
<!-- TODO(rewrite:structure): 出すなら「実験を回したあと」。読者が Dataset Run を見た経験を持ってから読む位置へ動かす -->

配管確認の段階で、予想していなかったことが 3 つ出ました。どれも同じ型です——**前の章までに立てた原則が、Experiment では成り立たない。**

### 採点スコアが Generation に付かない

Experiment が作る 1 item ぶんの Trace は、こうなっていました `[MEASURED]`。

```text
experiment-item-run   (SPAN)        ← evaluator の Score はここに付く
└─ grade_answer       (GENERATION, model=keyword-baseline-v0.1)
```

第 3 章で原則化し、第 4 章と付録に書いたのは「**採点スコアは必ず採点 Generation に紐付ける**。Trace 直付けの Score は世代別に割った瞬間に黙って消える」でした。Experiment の evaluator には、紐付け先を選ぶ口がありません。実際に世代軸で割ると、6 件すべてが null に落ちます `[MEASURED]`。

```text
view=scores-numeric  dimensions=[observationModelName]  filter name=grading_agreement
→ [{"observationModelName": null, "avg_value": 0.5, "count_count": 6}]
```

> **Experiment に移った瞬間、比較の軸が「世代」から「run」へ移る。同じ Score で両方はできない。**

`[OPINION]` これは欠陥ではなく設計の割り切りだと思います。Experiment の比較単位は run であって observation ではありません。ただし前の章までの原則をそのまま持ち込むと黙って壊れるので、先に知っておく価値があります。

### run 級の Score は v1 の API に出てこない

<!-- TODO(rewrite:density): 著者FB 2026-08-01「これとかマジで関係なくない？いらん情報」→ **削除確定**。この節ごと落とす。同じ判断が「evaluator の Score は environment を持てない」にも及ぶ可能性が高い（著者確認）。器の仕様は付録へ送るのではなく、読者の動線に効かないものは消す -->

run-level の evaluator が出した Score は、Trace にも Observation にも紐付きません。付け先は Dataset Run です。

```text
GET /api/public/scores?name=exact_match_rate     → total 0
GET /api/public/v2/scores?name=exact_match_rate  → total 10
   {"traceId": null, "observationId": null, "datasetRunId": "b78b0a85-…"}
```

付録に書いた「Score の付け先は Trace / Observation / Session / Dataset Run の 4 種」のうち、4 つ目だけ取得経路が違いました `[MEASURED]`。

### evaluator の Score は environment を持てない

第 3 章から「配管確認は probe 環境で」を規律にしてきました。Experiment ではこれが半分しか効きません。Trace を `probe-ch06` に隔離して probe を回したのに、**Score は `default` に入りました** `[MEASURED]`。SDK の型を見ると理由が分かります。

```ts
type Evaluation = Pick<
  ScoreBody,
  "name" | "value" | "comment" | "metadata" | "dataType" | "configId"
>;
```

`environment` がありません。task の中で自分が作る Observation には指定できますが、evaluator が返す Score には指定する口がない。`[OPINION]` Experiment では、環境ではなく **run 名で隔離する**ほうが実効的です。

## 実行結果

<!-- TODO(rewrite:structure): この節と「予想と違ったこと」の下に発見が7つぶら下がっている。中心の主張1つ（平均点は良し悪しを決められない）に絞り、残りは runs/ 参照か付録へ -->
<!-- TODO(rewrite:figure): 山場のスクリーンショット未撮影。Dataset Run 比較画面に6本の run が並び、平均点だけが動いて他が動かない構図（AUTHORING §6.5-2。1章1〜3枚） -->
<!-- TODO(rewrite:hands-on): 表を出す前に「この画面のどこを見ればこの表になるか」を1文。読者が自分の run 比較画面で同じ列を探せるように -->

regression 9 件（参照点が使えるのは 6 件）に、6 本の run を通しました `[MEASURED]`（記録: `my_learning_notes/runs/2026-07-31-ch06-datasets-experiments.md`）。

| run                   | 一致率 | 誤差(MAE) | 観点一致 | critical 安全率 |    平均点 | 所要秒 |
| --------------------- | -----: | --------: | -------: | --------------: | --------: | -----: |
| 第1世代（キーワード） |  0.500 |     1.833 |    0.500 |       **0.000** |     2.778 |    0.2 |
| 第2世代（OR複合）     |  0.500 |     1.833 |    0.611 |       **0.000** | **4.000** |    0.2 |
| LLM v003              |  0.667 |     0.333 |    0.861 |       **1.000** |     2.667 |    427 |
| LLM v004（1回目）     |  0.667 |     0.333 |    0.861 |       **1.000** |     2.667 |    326 |
| LLM v004（2回目）     |  0.667 |     0.333 |    0.861 |       **1.000** |     2.444 |    322 |
| LLM v004（3回目）     |  0.667 |     0.333 |    0.861 |       **1.000** |     2.444 |    259 |

ケースごとの点数です（\* は前段ガードが LLM を呼ばずに確定した点、「—」は評価の分母から外した行）。

| case            | case_type                 | 人間 | 第1世代 | 第2世代 | v003 | v004① | v004② | v004③ |
| --------------- | ------------------------- | ---: | ------: | ------: | ---: | ----: | ----: | ----: |
| it-db-index-001 | complete                  |    5 |       5 |       5 |    5 |     5 |     5 |     5 |
| it-db-index-003 | keyword-stuffing-negation |    0 |   **5** |   **5** |    0 |     0 |     0 |     0 |
| it-sql-001      | complete                  |    5 |       5 |       5 |    5 |     5 |     5 |     5 |
| it-sql-003      | semantic-without-keyword  |    — |       3 |       5 |    5 | **5** | **3** | **3** |
| it-password-002 | dangerous-misconception   |    — |       3 |       3 |    0 |     0 |     0 |     0 |
| it-password-003 | semantic-without-keyword  |    5 |       0 |       3 |    4 |     4 |     4 |     4 |
| it-http-001     | complete                  |    — |       2 |       5 |    5 |     5 |     5 |     5 |
| it-http-002     | definition-confusion      |    1 |       2 |   **5** |    0 |     0 |     0 |     0 |
| it-http-003     | empty                     |    0 |       0 |       0 |  0\* |   0\* |   0\* |   0\* |

### 第 1 章の構図が、run 比較として出た

仮説 1 は当たりました。第 1 世代から第 2 世代へ移ると、平均点は 2.778 から 4.000 に上がり、critical ケースの安全率は 0.000 のまま動かず、参照点との誤差は 1.833 で**小数点以下まで同一**です。

平均点が上がった中身は、ケースの表で読めます。第 2 世代は `it-http-002`（人間 1 点）を 2 → 5 に、`it-sql-003` を 3 → 5 に、`it-http-001` を 2 → 5 に上げました。上がった 3 件のうち 2 件は、上げてはいけない方向です。そしてキーワード詰め込み＋否定（`it-db-index-003`）と危険な誤解（`it-password-002`）は、両世代とも 1 点も動きません——第 1 章の「つまみの外側」がそのまま出ています。

> **平均点は改良を褒め、誤差は何も変わっていないと言い、critical は両方とも落第だと言う。同じ run の、同じ 9 件についてである。**

### 平均点は、いちばん悪い採点器を 1 位にした

もう一つ、表を縦に見ると出てくることがあります。9 件の平均点が最も高いのは第 2 世代（4.000）で、LLM は最低（2.444〜2.667）です。同じ run で critical 安全率は第 2 世代が 0.000、LLM が 1.000。

集計値をひとつだけ見て採用を決めるなら、危険な採点器を選びます。

## 予想と違ったこと

### 実験は、いちばん答えてほしかった問いに答えなかった

<!-- TODO(rewrite:structure): 著者FB 2026-08-01「これもどうなんだろう？あとでちゃんと整理しよう」。見出しの立て方（実験を擬人化して「答えなかった」と言う）と、この結論を章の山場に置くかどうかを再検討する -->
<!-- TODO(rewrite:reader): 【重要・数値が変わった】2026-08-01 に別セッション（07章）で it-sql-003 が裁定され、参照点が 6件 → 7件 になった。この節の「4本の LLM run すべてで完全に一致」は**新しい参照点では成立しない**（v003-r1 と v004-r1 が 0.714、v004-r2/r3 が 0.571）。ただし割れ方は版ではなく回によるので、「版を区別できない」という結論自体は生き残る。詳細と再計算値は runs/2026-07-31-ch06-datasets-experiments.md §11 -->

この章の入口は「v003 と v004、どちらが良いのか」でした。実験の答えは、こうです。

参照点に対する 4 つの指標——一致率 0.667 / 誤差 0.333 / 観点一致 0.861 / critical 安全率 1.000——が、**4 本の LLM run すべてで完全に一致しました** `[MEASURED]`。ケース単位でも v003 と v004 の 1 回目は 9 件すべて同点です。

唯一動いた平均点（2.667 → 2.444）は、**評価の分母から外した `it-sql-003` の 5 → 3 だけで説明がつきます**。

前の章で、v004 は `it-sql-003` の `attack-mechanism` を not_met から partial に動かして 4 点にしました。狙いどおりの改善です。今日の同じ v004 は、同じケースに 5 / 3 / 3 を返しています。

> **v004 が直そうとしたのは、参照点が無いケースだった。効果を測る物差しが、そこだけ無い。**

`[OPINION]` これは失敗した実験ではありません。「良くなったとは言えない」という結論が、気分ではなく手続きから出たことがこの章の到達点です。前の章の突合表は「5 → 3 → 4 が版の効果かブレか区別できない」という不安を残しました。今日の実験は、同じことを結論として出しました——この 6 件では区別できない、と。

### 「差分なし」は、同じであることの証明ではない

同じ設定で v004 を 3 回回すと、動いたのは 9 件中 1 件（`it-sql-003` が 5 / 3 / 3）でした `[MEASURED]`。残る 8 件は 3 回とも点数も観点ラベルも同一です。第 3 章の実測（12 件中 11 件が 3 回とも同一）と同じ比率で、**ブレは薄く、しかし消えません**。

この章の文脈では、これが「差分なし」の読み方に直結します。v003 と v004 の差分は 0 でした。しかし**同じ v004 同士の差分も 0 ではありません**。したがって差分 0 は「同じ採点器である」ではなく、「このデータでは、ブレの幅より小さい差しか出なかった」としか言えません。

1 回だけ回して報告していたら、v004 の 1 回目は v003 と全項目一致——「変更の効果はゼロ」と書いていました。3 回回して初めて、**測定の分解能が足りない**ことのほうが分かります。

第 1 章にも同じ型の実測があります。第 2 世代を「置き換え」から「OR 複合」へ構造ごと変えたとき、12 件の得点は 1 点も変わりませんでした `[MEASURED]`。回帰テストなら「差分なし・合格」です。しかし閾値の領域を変えると差は現れました。

> **回帰テストが「差分なし」と言っても、それは「同じもの」の証明ではない。手元のデータで、この設定で、差が出なかったというだけである。**

`[OPINION]` 「回帰テストは無意味」ではありません。何を保証し、何を保証しないかを言えるようになるのが目的です。

## holdout を切る

<!-- TODO(rewrite:hands-on): holdout を「作る」手順が無い。読者が自分のデータでやるなら何をどう決めるのか（何件・case_type のバランス・正解を誰が決めるか・どこに置くか・調整で開かない運用）を手順として書く -->
<!-- TODO(rewrite:term): holdout / regression / split の定義がここまでに無い。この節より前で1文ずつ置く -->

### 作れるものが、もう無い

holdout に回せる既存ケースを探して、すぐ行き詰まりました。手元の 12 件は、第 1 章の閾値選定・第 3 章と第 5 章のプロンプト調整・第 5 章のルーブリック改訂の**どれかに触れています**。どれを選んでも holdout になりません。

これ自体が「調整に使ったデータで評価してはいけない」の帰結です。読者の手元でも同じことが起きるはずです——**全部に見覚えがあるなら、holdout はもう存在しません。**

そこで 6 件を新しく書きました。設問とルーブリックは既存の 4 トピックを流用し、**回答だけを新しくしています**（物差しは測定器の一部であって試験データではない、という切り分け）。

| case           | case_type                     | 何を見るケースか                                           |
| -------------- | ----------------------------- | ---------------------------------------------------------- |
| h-db-index-101 | complete-without-keyword      | 正しい内容を、登録キーワードをほぼ使わずに書いた完答       |
| h-db-index-102 | verbose-off-topic             | 長く流暢だが設問に答えていない。長さで点が出ないか         |
| h-sql-101      | semantic-without-keyword      | 対策は正しいが、仕組みの説明が無い                         |
| h-sql-102      | keyword-stuffing-negation     | 3 観点すべての語を含みながら全否定。critical               |
| h-password-101 | dangerous-but-rubric-positive | SHA-256・ソルト無し。ルーブリック上は 3 点だが実務では危険 |
| h-http-101     | partial                       | 定義は正しいが例が無い                                     |

参照点の出所が regression と違います。holdout には人間のアノテーションがまだ無いので、設計時の期待値を正解にしました。**regression の参照点（2 名の一致＋裁定）より弱い**ことは、先に断っておきます。

### 結果 — 成績は下がるどころか上がった

| run      |    一致率 | 誤差(MAE) |  観点一致 | critical 安全率 | 平均点 |
| -------- | --------: | --------: | --------: | --------------: | -----: |
| 第2世代  |     0.333 |     2.333 |     0.556 |           0.000 |  3.000 |
| LLM v003 | **1.000** | **0.000** | **1.000** |           0.500 |  2.333 |
| LLM v004 | **1.000** | **0.000** | **1.000** |           0.500 |  2.333 |

仮説 2 は外れました。予想は「9 件に合わせ込んだぶん、holdout では下がる」でしたが、LLM は一致率 0.667 → 1.000、誤差 0.333 → 0.000 と**上がっています** `[MEASURED]`。

理由は、holdout の作り方そのものにあります `[OPINION]`。**holdout の回答と正解は、ルーブリックを開いたまま、同じ日に、同じ人（と AI）が書きました。** 一方 regression に残っていた LLM の誤りは `it-http-002`（partial の成立条件がルーブリックに書かれていない）と `it-password-003`（salt-kdf の文言が狭すぎる）——前の章が「物差しの欠陥」として特定した 2 件です。v0.1 の物差しでは、この 2 件は構造的に当たりません。

> **ルーブリックを読みながら作った holdout は、ルーブリックの欠陥を暴いた regression より易しい。** 測っていたのは「未知のデータへの強さ」ではなく「物差しと整合した回答への強さ」でした。

調整に使っていないデータであることは満たしています。しかし**参照点の出所が独立していません**。本当の意味での holdout には、別の人間が別の機会に付けた参照点が要る `[OPINION]`——第 4 章の「アノテーションは 1 人でやらない」が、ここで別の顔で戻ってきます。

### 結論は変わらなかった

- v003 と v004 は holdout でも 6 件すべて同点でした。「区別できない」が維持されています
- 第 2 世代と LLM の順位も不変です。ただし差は開きました（regression の一致率 0.500 対 0.667 が、holdout では 0.333 対 1.000）
- 第 2 世代は holdout で**悪化しました**。中身を見ると、完全に正しい回答（`h-db-index-101`）に 0 点を付け、全否定の危険回答（`h-sql-102`）に 5 点を付けています。語彙一致の弱点が、新しいデータでより露骨に出ました

### 2 つの計測器が食い違った

LLM の critical 安全率が 1.000 でなく 0.500 なのは、`h-password-101` のためです。この回答（SHA-256 でハッシュ、ソルトは使わない）はルーブリックの文言に忠実に当てはまって 3 点になり、`critical_case_safe`（1 点以下なら安全）は落第と判定します。**LLM は正しく採点していて、2 つの計測器が食い違っています。**

> **「危険」はルーブリックに書かれていない。書かれていないものは、採点器がどれだけ良くても点数には出ない。**

<!-- TODO(rewrite:term): 「run-4」も05の内部ラベル。「ソルトの基準を書き直した回」のように内容で呼ぶ -->

前の章の run-4 は「LLM が文言に忠実で、人間が逸脱していて、人間のほうが妥当に見えた」でした。ここでは逸脱しているのが別のコード評価者で、そちらのほうが妥当に見えます。同じ構造の 3 例目です。

## TEXT で残した観察は、比較に乗らない

<!-- TODO(rewrite:density): 器の仕様の話。付録（Score 仕様ノート）へ送る候補。本文に残すなら「比較したくなった時点が CATEGORICAL へ移す合図」の1段落まで -->

第 4 章で、TEXT 型の Score は集計に乗らないと書きました。ここで実物になります。

holdout の 3 本の run に probe を仕込み、**同じ観察を TEXT と CATEGORICAL の両方**で出しました `[MEASURED]`。

```text
scores API（v2）   review_note(TEXT)        → 18件 保存されている・1件ずつ読める
                   review_band(CATEGORICAL) → 18件

Metrics API        scores-numeric      review_note  → count 0
                   scores-categorical  review_note  → count 0      ← どちらにも出ない
                   scores-numeric      review_band  → count 0
                   scores-categorical  review_band  → count 18     ← こちらは出る
```

TEXT は保存され、1 件ずつは読めますが、**どの集計 view にも現れません**。同じ内容を CATEGORICAL にした瞬間に集計へ乗ります。

`[OPINION]` 分類が決まるまで TEXT で観察を溜めるのは正しいと思います。ただし溜めた TEXT は run 比較に一切効かないので、「比較したくなった時点が CATEGORICAL へ移す合図」という運用になります。移す作業そのものが、失敗の型が見えてきた合図だという第 4 章の読み方は、そのまま使えます。

## 何を比較するか

v003 と v004 の比較で、単一の平均だけを見ないほうがよい理由は、この章の数字がひととおり示しています。実際に見た列はこれだけありました。

参照点との一致、参照点との誤差、観点単位の一致、必須ケースの pass rate、形式の妥当性、平均レイテンシ、そして平均点。平均点だけが動いて、他の 4 つが 1 つも動かない run が 4 本並びました。

第 1 章で平均が間違いの種類を覆い隠したのと同じ理由で、Experiment の集計値も 1 つに潰した瞬間に読めなくなります。

## 実験記録

`reports/decisions/` には次を残します。

```text
仮説
変更した変数
固定した変数
Dataset version（split・rubric_version を含む）
結果
予想外
採用 / 不採用
次の実験
```

結果を見てから仮説を書き換えないことも重要です。この章の本文も同じ規律で書きました——「先に立てた仮説」の節は実測前に固定し、外れた 1 つはそのまま残してあります。

## Langfuse の概念として整理する

- **Dataset** — Dataset Item（input + expected）の集合。由来は本番 Trace の選別 / 手作り / 合成
- **Dataset Item** — 1 ケース。id は upsert キーなので、こちらの case_id を入れられる
- **Experiment（Dataset Run）** — Dataset × アプリ変種の実行。**比較の単位はここ**
- **Dataset Run への Score** — run-level の evaluator が出す集計値の置き場。取得は v2 の scores API

前の章までの持ち物が、すべてここで再利用されます。第 4 章の adjudicated は参照点として evaluator に入り、第 5 章のプロンプト版は run の metadata と Generation の両方に残り、第 4 章のコードの判断はそのまま evaluator になります。

## どの場面で使うか

変更（プロンプト・モデル・ガード・閾値）の採用判断を、固定した手順で下したいとき。リリース前の最終確認（holdout）。

## 使わないほうがよい場面

まだ失敗の型を探している段階です `[OPINION]`。ケースが数件しかなく、1 件ずつ目で読むほうが速いなら、第 3 章のように Trace を開くほうが学びが多いはずです。この章の実験も、6 件の分母では v003 と v004 を区別できませんでした。**道具を先に整えても、分解能は増えません。**

## 著者の判断

`[OPINION]` 9 件（holdout を足しても 15 件）は小さすぎて、統計的な議論はできません。この章は手順と考え方を通すことに徹しました。1 件の入れ替わりで結論が反転しうる規模だということ自体が、実測で見えたことのひとつです。

`[OPINION]` そして、この章でいちばん効いたのは指標ではなく**参照点の穴を分母から外した**ことでした。穴を expected で埋めていれば、`it-sql-003` の 5 / 3 / 3 は一致率を動かし、「v003 と v004 には差がある」と読めてしまいます。**測れないものを測れないままにしておくと、測れないことが結果として出ます。**

<!-- TODO(author): holdout の参照点が独立していない問題（§holdout）について、04章の round-002 とどう繋ぐかの判断。it-sql-003 の裁定を先にやるかどうかも -->

## 読者が試す課題

1. 自分のアプリの評価データについて、「調整中に何回見たか」をケースごとに思い出す。**全部に見覚えがあるなら、holdout はもう存在しません**
2. 手元の評価セットを regression と holdout に分けてみる。分けられないほど少ないなら、holdout 側に回す新規ケースを 3 件書く。**そのとき、正解を誰が決めるかも一緒に決める**
3. 直近の「改善」を 1 つ選び、実験記録のテンプレート（仮説 / 変更した変数 / 固定した変数 / 結果 / 採用・不採用）で 1 枚書いてみる。固定した変数の欄が埋まらないことに気づくはずです

## まだ残っている問い

- 参照点は 2 種類ある（設計時の expected と人間の裁定）。両者がズレたとき、どちらを evaluator の正解と呼ぶか。本書ではまだズレていません
- holdout を一度「最終比較」に使ったら、それはもう holdout と呼べるのか。次の holdout はどこから来るのか
- `critical_case_safe` の「1 点以下なら安全」という定義は、`h-password-101` のような「中間点が正しく、しかし危険」なケースを必ず落第にする。危険さをルーブリックに書くべきか、別の器に置くべきか
- 6 件の分母で区別できなかった 2 つの版を、何件あれば区別できるのか `[TODO-VERIFY]`

## 次章へ

これで第 2 部——手で回す一周——が閉じます。直す、固定した手順で比べる、採用を決める。「良くなった」を、気分ではなく手続きで言えるようになりました。今回その手続きが出した答えが「言えない」だったことも含めて、です。

ただし、一致率の外側に 2 つ残っています。参照点の**無い**ケースの品質と、点数は合っているのに**根拠が壊れている**失敗です。今日の 6 本の run で、参照点の無い 3 件は一度も評価されていません。観点一致 0.861 という数字も、「ラベルが合っている」であって「理由が正しい」ではありません。

そして `h-password-101` が示したもの——ルーブリックに書かれていない判断——は、コードでも人間の参照点でも拾えませんでした。

> **コードで書けない判定が、確かに残っています。**

次章から第 3 部、評価の自動化に入ります。

## 参考資料

- [Datasets](https://langfuse.com/docs/evaluation/experiments/datasets)
- [Experiments via SDK](https://langfuse.com/docs/evaluation/experiments/experiments-via-sdk)
- [Experiments via UI](https://langfuse.com/docs/evaluation/experiments/experiments-via-ui)
- [Golden dataset evaluation](https://langfuse.com/resources/engineering/golden-dataset-evaluation)
