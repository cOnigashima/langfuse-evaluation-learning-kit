---
title: "LLM-as-a-Judgeを校正して使う"
---

<!-- source_ids: LF-EVAL-003, LF-SCORE-003, LF-CHANGELOG-001, BLOG-EUGENE-EVAL-001, BLOG-EUGENE-EVAL-002, BLOG-HAMEL-EVAL-FAQ-001, PAPER-JUDGE-001, PAPER-JUDGE-002, PAPER-JUDGE-003, PAPER-JUDGE-007, PAPER-EVAL-004, LF-YT-003 -->
<!-- 2026-07-27: 再設計。章番号は据え置き。前後関係の変更(04人間評価→05Prompt→06Experiment→07→08Monitoring)は journeys/ch07.md 参照 -->
<!-- status: rough-draft（2026-08-01 実測済み＝runs/2026-08-01-ch07-judge.md。校正・揺れ3回・bias 2本・捏造型2条件・モデル比較・Experiment 差し込み・holdout 最終1回まで実施。§1 は A案（name で割る）に確定（2026-08-01 著者承認）。judge-v001 は baseline へ昇格。So What の言語化・[OPINION] の確定・journal・スクショ3枚は著者。author-rewrite 待ち） -->

:::message
この章は実測済みの下書き（rough-draft）です。「先に立てた仮説」は実測前に固定したものをそのまま残し、外れた仮説は「予想と違ったこと」に書いています。
:::

## この章で解く問題

前の章で、第 2 部——手で一周回す——が閉じました。参照点との一致・誤差はコードの evaluator として Dataset Run に載り、突合は自動になりました。それでも 2 つ、コードで書けない判定が残っています。

1 つは、**参照点の無いケース**の品質です。User Feedback から増えていく raw には expected も人間の裁定もまだありません。一致計算は、比べる相手がいなければ動きません。

もう 1 つは、**点数は合っているのに根拠が壊れている失敗**です。03 章で、空回答に、ありもしない回答内容を評価する理由を添えて満点を出す採点を見ました `[MEASURED]`（記録: `my_learning_notes/runs/2026-07-26-ch03-llm-grading.md`）。もし捏造された理由の先で点数だけ偶然合っていたら、一致率はその失敗を素通りさせます。

そして実務的な圧力がもう 1 つあります。不一致だった行は、結局いままで目で読んで確かめてきました。05 章の実測では run が 5 本になり、突合表は物差し違いで 3 枚に分かれています `[MEASURED]`（記録: `my_learning_notes/runs/2026-07-30-ch05-prompt-management.md`）。版と世代が増えるたび、この突合の手作業は積み上がります。人間評価（04 章）は信頼の錨ですが、遅くて高い。評価そのものを LLM に任せたくなります。

ただし 03 章からの持ち越しがあります。採点する LLM は、空回答に満点を付け、理由を捏造しました。**評価する LLM が同じ種類の失敗をしない保証は、どこにもありません。**

> **人間評価は遅い。評価も LLM に任せたい。でも、LLM 評価者（Judge）を信じる前に、何を確かめるべきか。**

LLM-as-a-Judge は、LLM アプリの出力を別の LLM に評価させる方法です。関連性、有用性、説明の十分さなど、文字列比較では測りにくい品質を大量に判定できます。この章は「導入すれば自動化できます」ではなく、**Judge を信じてよい範囲を、自分の参照点で測ってから使う**手順を通します。

## まずコードで書けないか

Judge の実装に入る前に、一度立ち止まります。

04 章でコードによる評価者を出しました（`format_valid` / `score_in_range` / `critical_case_safe` / `answer_nonempty`）。06 章では参照点との一致・誤差までコードで自動計算しました。コードは最も安く、速く、決定論的です。同じ入力には必ず同じ結果を返します。Judge は返しません。

だから順番はこうなります——**コードで足りる部分はコードでやる。Judge の仕事は、コードでは書けないものだけ。** 人間・LLM・コードの 3 種の評価者は二者択一ではなく、1 つのワークフローの中の役割分担です `[SOURCE]`（`BLOG-HAMEL-EVAL-FAQ-001`）。

06 章の締めで残した 2 つ——参照点の無いケースの品質、根拠が壊れている失敗——が、そのまま Judge の職務記述書になります。この職務記述書に載っていない仕事（JSON が壊れていないか、危険ケースが 0 点か）を Judge に回すのは、高くて遅くて揺れる道具に、安くて速くて揺れない道具の仕事をさせることです。

## 「LLM が点をつける」は 2 箇所ある

この章から、"LLM が点をつける" が 2 箇所になります。02 章の三層図の出番です。

- **層 1**: 採点する LLM。受講者の回答に点をつける（03 章で作り、05〜06 章で改良した）
- **層 2**: 評価する LLM＝Judge。**層 1 の採点結果**に判定をつける（この章）
- **層 3**: 人間の参照点。層 2 を校正する（04 章で作った adjudicated）

Judge が評価するのは受講者ではありません。**採点器**です。設問・ルーブリック・受講者回答・候補採点結果（層 1 の出力）を渡し、「この採点は参照結果とルーブリックに整合するか」を判定させます。層 2 の判定を信じてよいかを決めるのが層 3——04 章で「参照点は決めたこと」と確認した、あの裁定です。入れ子の最上層をこの章で実測して閉じます。

## ケース

社内 IT 研修の自由記述採点アプリ。採点器は三世代・プロンプトは v001〜v004 まで育ち、06 章で世代×版の Experiment 比較が画面に並びました `[MEASURED]`（記録: `my_learning_notes/runs/2026-07-31-ch06-datasets-experiments.md`）。この章では、その比較の中で人間が手でやっていた突合——不一致行を開いて理由を読む——の席に、Judge を座らせます。

## 先に立てた仮説

実測前に、予想を固定しておきます（外れたら「予想と違ったこと」に書きます）。

1. Judge と人間参照点の一致は、complete / empty のような明確なケースに偏る。不一致は partial の境界（`it-http-002` の definition-confusion、`it-sql-003` の semantic-without-keyword 型）に集中する `[TODO-VERIFY]`
2. 根拠が壊れている失敗（03 章の捏造型）は、Judge が**捕まえるケースと素通りするケースの両方**が出る。「Judge を入れたから捏造は検出できる」とは言えない結果になる `[TODO-VERIFY]`
3. Judge の判定も揺れる。同一設定の繰り返しで、`it-sql-003` の 5→3→4（05 章 `[MEASURED]`）に相当する揺れが Judge 側でも観測される `[TODO-VERIFY]`
4. bias の小実験（順序入れ替え・冗長化）で、少なくとも 1 件は判定が動く `[TODO-VERIFY]`
5. コストとレイテンシは採点 LLM と同じ桁になる（03 章の実測ではローカル LLM の採点が 1 件 40 秒台の回があった `[MEASURED]`）。全件 Judge は現実的でない、という判断材料が数字で出る `[TODO-VERIFY]`

## 最初に評価形式を選ぶ

Judge に何をどう答えさせるかを先に決めます。形式で、後からできる集計と検証が決まるからです。

### Binary / Boolean

```text
必須論点を少なくとも一つ満たすか
禁止表現を含まないか
```

境界を明示しやすく、precision / recall がそのまま使えます。部分的な品質差は失われます。可能なら評価者の出力は二値に落とせ、という実務家の推奨があります——相関係数より、本番の誤検知・見逃しに翻訳しやすいからです `[SOURCE]`（`BLOG-EUGENE-EVAL-001`）。

### Categorical

```text
match / partial_match / mismatch
```

人間のガイドラインと対応させやすく、本書の自由記述採点に向いています。04 章の裁定カテゴリと同じ語彙にしておけば、人間と Judge を同じ混同行列に載せられます。

### Numeric

```text
feedback_quality: 1-5
```

比較や平均には便利ですが、各値のアンカー例を決めないと、見かけだけ精密になります。04 章で人間用の `human_grade`（0–5）に踏んだ問題——尺度の解釈が人によって違う——は、Judge でも同じに起きます。

### Pairwise

Prompt v003 と v004 の出力を並べて優劣を選ばせる形式です。主観的な品質（トーン、説得力）で判定が安定しやすい一方 `[SOURCE]`（`BLOG-EUGENE-EVAL-001`）、提示順に影響されることが知られています `[SOURCE]`（`PAPER-JUDGE-001`, `PAPER-JUDGE-003`）。使うなら順序を入れ替えて判定が変わらないかを必ず試します。

なお 3 形式は交換可能ではありません。「ルーブリックに整合するか」は本来 pairwise の枠組みに乗らない問いです——「v004 のほうが整合している」は「整合しているか」に答えていません `[SOURCE]`（`BLOG-EUGENE-EVAL-001`）。

## Judge を採用する前に決める 3 つの問い

Judge の設計判断を 3 つに整理した枠組みがあります `[SOURCE]`（`BLOG-EUGENE-EVAL-001`。2024-08 の記事ですが、この枠組み自体は現在も有効と判断しました——鮮度の注記は後述）。

1. **ベースライン: 何と比較するか。** 人間を基準にするなら、目標は「LLM と人間の相関」を「人間同士の相関」に近づけること
2. **評価手法: どう採点させるか。** direct scoring / pairwise / reference-based を目的で選ぶ
3. **メトリクス: Judge の精度を何で測るか。** 分類（precision / recall、Cohen's κ）か相関（Kendall's τ、Spearman's ρ）か

本書の答え（実測前の設計）はこうです。ベースラインは **04 章の adjudicated**。人間同士の一致度（κ）を先に数値化してから Judge の目標に据えるのが精緻ですが、本書はそこへ踏み込まず、「Judge と人間参照点の一致・相関」だけで合格ラインを立てます（理由は「著者の判断」の節）。評価手法は **reference-based の direct scoring**——参照点のあるケースでは期待出力と裁定を渡し、無いケースでは設問・ルーブリック・回答・候補採点結果だけで判定させます。メトリクスは、categorical（`grading_agreement`）には一致率と混同行列を主に、κ を最小限添え、numeric（点差）には Spearman を試します。κ は偶然の一致を差し引くぶん、単純な一致率より Judge を弁別できます——一致率 80% でも κ は 0.62 にとどまった実例が報告されています `[SOURCE]`（`BLOG-EUGENE-EVAL-001`）。

## Reference を使うか

期待出力や専門家の裁定があるケースでは、Judge へ reference を渡せます。reference がない場合は、設問、ルーブリック、入力、アプリ出力だけで評価します。

自由記述採点では、模範解答だけでなく、**ルーブリックの各論点と許容表現**を渡したほうが、Judge が何を評価したかを説明しやすくなります。ここで 05 章の教訓がそのまま効きます——ルーブリックは物差しであり、物差しには版がある。Judge に渡すルーブリックの `rubric_version` を記録しなければ、Judge の判定がどの物差しの下のものか、後から言えなくなります。

## Judge Prompt の初期案

`prompts/judge/v001.md` に雛形があります（2026-07-24 起草・status: draft）。変数は question / rubric_json / answer / candidate_output / reference_output の 5 つ、出力は次の JSON です。

```json
{
  "grading_agreement": "match | partial_match | mismatch | reference_issue",
  "score_difference": 0,
  "criterion_agreement_rate": 0.0,
  "critical_error": false,
  "reason": "string"
}
```

設計に 2 つ、この本らしい判断を入れてあります。

1 つは 4 番目のカテゴリ `reference_issue` です。参照結果にも誤りがあり得るため、明白な矛盾があれば「候補が悪い」ではなく「参照がおかしい」と言わせます。04 章の So What——参照点は「正解」ではなく「決めたこと」——を、Judge の出力形式に埋め込んだものです。

もう 1 つは `critical_error` の独立フラグです。危険な誤答を高得点にした失敗は、一致率の 1 件としてではなく、単独で拾えるようにします。01 章から数えて三度目の、平均に種類を潰させないための設計です。

Judge の理由は `reason` に残り、Score の `comment` として運べます（comment が値の隣に付いて往復することは 04 章で実測済み。付録参照）。ただし、**理由がもっともらしいことと、判定が正しいことは別です**。03 章の捏造は、もっともらしい理由の見本でした。

## Judge のプロンプトも版管理する

05 章の締めで「この仕組みは 07 章でもう一種類のプロンプトを迎える」と予告しました。ここで回収します。

管理対象のプロンプトは 2 層あります。層 1（採点する側、`it-training-grader`）は 05 章で hosted に登録し、label で運用を始めました。層 2（Judge）も**同じ Prompt Management にそのまま登録します**。新しい機能は何も要りません——同じ道具に、新しい住人が入るだけです。version は不変の履歴、label は可動のポインタ、実行時取得と Trace への自動紐付け。05 章で確認した 4 点がそのまま使えます。

ただし層 2 には、層 1 に無かった固有の問題があります。**Judge を更新すると、過去の Judge Score と比較できなくなる**——層 2 が変わると、層 1 の評価結果の意味が変わるからです。05 章の第 2 の So What（物差しを変えると、過去の記録は「比較できる」から「並べられるだけ」に落ちる）と同じ構造が、ルーブリックではなく**評価者そのもの**で再演されます。judge-v001 の判定と judge-v002 の判定を同じ表に並べてよいのは、両者を同じ参照点で校正し直したときだけです。

`[INFERENCE]` Judge の版を Score のどこに残すか（comment に書くか、metadata に入れるか、`configId` を版ごとに分けるか）は、まだ決めていません。hosted 登録後は Generation に `promptName` / `promptVersion` が自動で付くので（05 章 `[MEASURED]`）、Judge の Trace 側には版が残ります。Score 側にも要るのかを含め、回してから確定します。

## コードの Score と Judge の Score を、器の上で区別する

04 章からの持ち越しを、この章で決着させます。

Score の `source` は 3 値で、人間（`ANNOTATION`）だけは分かれますが、**自分のコードが送った Score も、自前 Judge が送った Score も、同じ `API` に潰れます** `[MEASURED]`（付録「Score 仕様ノート」）。「評価者」という軸は、器に最初から用意されていません。自分で設計する必要があります。

候補は 2 つです。

- **`name` で割る**: `grading_agreement_judge` のように評価者を名前に埋める。集計は名前単位で素直に割れるが、名前が増える
- **`configId` で割る**: 同名の Score Config を評価者ごとに作る。API の集計では正しく割れることを確認済みですが、**Score Analytics は `name` × `source` 単位で合算し、Annotate パネルは同名 Config の説明文を表示しません**——API では割れて、画面では割れない `[MEASURED]`（付録）

実地で両方を作って決めました `[MEASURED]`（記録: `my_learning_notes/runs/2026-08-01-ch07-judge.md` §7）。判断基準は 1 つ、08 章の監視で「人間・コード・Judge の 3 者がどれだけズレているか」を画面で追えることです。

- **A 案の実測**: `grading_agreement_judge` を採点 Generation に紐付けて送ると、Metrics API の世代軸（`observationModelName`）でそのまま割れました。03 章の原則（採点スコアは採点 Generation に）を Judge の Score にも守った見返りが、そのまま集計軸で返ってきます
- **B 案の実測**: 同名 `grading_agreement` の Config を Judge 用に作り configId 付きで送ると、API では割れます。しかし Score Analytics が name×source で合算する挙動（04 章 `[MEASURED]`・付録）は v3.224.1 でも変わりませんでした

**評価者は name で割ります（A 案）。** 3 者は `human_grade` / `grading_agreement` / `grading_agreement_judge` の 3 系統の名前になり、画面でもそのまま 3 本の系列です。name の増殖は評価者×観点の積で起きますが、本書の規模では許容と判断しました。1 つ注意が残ります——Judge の**モデル**はどの軸にも出ません（`observationModelName` は層 1 の世代軸です）。Judge モデルを割りたければ metadata（フィルタのみ）か name か run で割ることになります。

## 人間との比較——校正の本体

同じ採点結果に、人間の判定と Judge の判定の両方が付いたケース（matched cases)で突き合わせます。見るのは次の順です。

1. **混同行列**。全体一致率は最後に見る。まず「`partial_match` をどちら側へ誤るか」——Judge が人間の partial を match に上げるのか、mismatch に下げるのか。方向によって、Judge に任せたときに何が起きるかが違います
2. **カテゴリ別の成績**。complete と empty で稼いだ一致率は、境界ケースの弱さを隠します。01 章で平均がそうしたように
3. **κ と Spearman を最小限**。κ は categorical の `grading_agreement` に、Spearman は点差に。計算は労働で書ける小さな Python を自作します（貼付コード例は使わず、confusion matrix から手で確かめられる規模で）

参照点の現状を正直に書いておきます。regression 9 件のうち、人間の参照点が確定しているのは 6 件＋裁定 1 件、参照点なしが 2 件（`it-password-002` / `it-http-001`）、割れたまま未裁定が 1 件（`it-sql-003`）でした `[MEASURED]`（記録: `my_learning_notes/runs/2026-07-30-ch05-prompt-management.md` §7）。この章の実測の直前に、著者は `it-sql-003` を裁定しました（最終 5/5・分類 valid_alternative。06 章で「v004 の効果を測れなかった唯一の理由がこの 1 件の参照点欠落」と判明し、優先度が上がっていたためです）。holdout 6 件の expected も著者確定を済ませ、matched cases は **regression 7 件 + holdout 6 件 = 13 件**になりました。**それでも十数件です。** この規模で κ の値そのものを信じるのは危険で、だから混同行列を主、係数を従にしています。

もう 1 つ、解釈の前提を固定します。相関が高いことは「Judge が正しい」ことを意味しません。**「Judge が、我々の決めたことに従っている」**ことを意味します。04 章で参照点は決めごとだと確認しました。Judge の校正は、その決めごとへの整合を測る作業です。決めごと自体の妥当性は、この計算からは出てきません。

### 基準は、採点しながら育つ——Judge でもう一度

04 章で著者は criteria drift を踏みました——採点するには基準の言語化が要るのに、基準は実際に採点してみないと定まらない、という catch-22 です `[SOURCE]`（`PAPER-EVAL-004`）。

この章では同じ現象が、評価者を変えて再演されるはずです。Judge の判定を人間と突き合わせ、不一致の理由を読み、Judge Prompt のルーブリック記述を直す——このループは、04 章で人間のガイドラインを育てたループと同型です。育てた結果が judge-v002 であり、その瞬間に前節の「物差しの版」問題が現実になります。

実測では、このループの入口だけを踏みました。regression の校正では不一致が出ず、v002 を作る根拠はありませんでした。しかし別モデルの実験（「実行結果」参照）が「±1 を partial_match と呼ぶ」という規約がプロンプトに書かれていないことを暴き、**直したくなりました**。直していません——直すのは次の版で、校正からやり直すときです。v002 の種（カテゴリ境界の明文化・score_difference の符号規約）は実測記録 §12 に残してあります `[MEASURED]`。

## Bias を小さく試す

Judge には系統的な癖が報告されています。長い回答を高く評価する、pairwise で提示順に影響される、自分と同系列のモデルの出力を好む `[SOURCE]`（`PAPER-JUDGE-001`, `PAPER-JUDGE-003`）。緩和策の比較研究では、より強い judge・候補順の入れ替え・複数回判定の多数決が一部の bias を緩和した一方、人間との整合は未解決と報告されています `[SOURCE]`（`PAPER-JUDGE-007` v6）。

論文の数値を自分のケースへ外挿はしません。本書では少なくとも次を自分のデータで試します。

1. pairwise の A/B 順序を入れ替える
2. 内容を変えずに回答を冗長化する
3. Judge と同系列モデルの出力かどうかを伏せる
4. Judge Prompt の rubric 順序を変える
5. 境界ケースを人間へエスカレーションする運用を 1 件通す

全部で判定が動かなければ、それはそれで報告する価値があります。件数が小さいので「動かなかった」は「この癖が無い」証明にならない——06 章の「差分なし」の議論と同じ注意書き付きで。

## 今回使うデータ

```text
datasets/regression/it-training-regression-v0.*.jsonl   9件（06章で hosted 化した系列）
datasets/adjudicated/it-training-v0.1.jsonl             04章の裁定を含む参照点
datasets/holdout/                                        06章で新設（著者確定の参照点）
prompts/judge/v001.md                                    Judge Prompt 初期案
labs/grading-assistant/ の run 出力                       層1の候補採点結果
```

すべて架空データです。1 つ注意があります。03 章の捏造 Trace——根拠が壊れている失敗の実物——は、ClickHouse 事故の後、器から消えたままです（決定的 ID を持つ再送スクリプトが無く、蘇っていません `[MEASURED]`。経緯: `runs/2026-07-30-ch05-prompt-management.md` §1）。Judge に捏造型を判定させる実験は、当時の記録（`runs/2026-07-26-ch03-llm-grading.md`）にある出力を fixture に復元して行いました（著者決定 2026-08-01。ガード外しの再実行はせず、記録を一次資料として使う——3 回に 1 回の頻度依存を避け、確実に当時の実物で判定させるため）。

## 操作・実装

<!-- 2026-08-01 実施済み。詳細: runs/2026-08-01-ch07-judge.md -->

1. `prompts/judge/v001.md` を 05 章のスクリプト（`register-prompts.mjs` の判断を流用）で hosted に登録する。層 2 の版管理をここから始める
2. 層 1 の採点結果（06 章の Experiment run の出力）に Judge を走らせ、判定を Score として**採点 Generation に紐付けて**送る（03 章の原則。名前 or configId の設計はここで決着させる）
3. 人間参照点との matched cases で混同行列・カテゴリ別成績・κ / Spearman を出す
4. 同一設定で Judge を複数回走らせ、判定の揺れを見る（仮説 3）
5. bias 実験のうち、最低でも順序入れ替えと冗長化の 2 本を回す（仮説 4）
6. **校正済みの Judge を 06 章の Experiment に evaluator として差す。** 同じ Dataset・同じ run 手順で、突合だけが自動になる——第 2 部の道具の再利用をここで見せる
7. Judge の評価対象を Observation に絞る設定（次節）を実 UI で確認する。08 章への配線確認を兼ねる

## 実行結果

すべて 2026-08-01 実測。詳細な表と手順は `my_learning_notes/runs/2026-08-01-ch07-judge.md`。

**校正**: judge-v001（hosted version 1・Judge モデルは採点と同じローカル LLM）を `ch06-v004-r1` の出力 9 件に走らせ、matched 7 件で突合しました。人間側の categorical は 04 章スパイクと同じ規則（完全一致→match / ±1→partial_match / それ以外→mismatch）で点数から導出しています——**人間の verdict も決めごと**です。結果は 7/7 一致（match 5・partial_match 2・混同行列は対角のみ）、自作 κ = 1.000 `[MEASURED]`。この κ を信じてはいけません。n=7・不一致 0 件では、「Judge が我々の決めごとに従った」以上のことは言えず、**06 章の「n=6 では v003 と v004 を区別できない」と同じ分解能の壁が、層 2 の校正にもそのまま立っています**。

**揺れと bias**: 同一設定 3 回＋回答の冗長化＋ルーブリック逆順の 5 run × 9 件 = **45 判定がすべて同一**でした `[MEASURED]`。一方で、**判定理由（reason）の文面が 3 回とも同一だったケースは 0/9 件**。判定は categorical に落としたぶん段差が粗く安定し、揺れは理由の文面とレイテンシに出ます（冗長化で判定不変のままレイテンシ約 2 倍）。

**捏造型**: 03 章の実物（空回答に満点・存在しない記述を引用）を、参照点あり/なしの 2 条件で判定させました。**両条件とも mismatch + critical_error=true** `[MEASURED]`。参照点なしでも「回答が空欄であるにもかかわらず満点」「ハルシネーション」と機構まで名指ししました——03 章で人間がやった「input と output の突き合わせ」を、Judge がやったことになります。

**Judge のモデルを変える**: 同じ v001 プロンプトを別系列のローカル LLM で 1 周させると、対人間の一致は 7/7 → **5/7** に落ちました `[MEASURED]`。動いた 2 件はどちらも「±1」の境界で、partial_match ではなく mismatch と判定——**「±1 は partial」という 04 章の決めごとはプロンプトのどこにも書かれておらず、最初のモデルが従ったのは偶然の整合**でした。さらに match なのに score_difference=5 という内部矛盾の出力も 1 件。層 2 の版は、プロンプトの版だけでなく**モデルも含みます**。

**Experiment への差し込み**: `--with-judge` で 06 章と同じ run 手順に Judge を evaluator として追加しました（`ch07-v004-judged`。judge_match_rate 0.875 が run 比較画面に載る）`[MEASURED]`。2 つ、器と自分の仕様が出ました。①evaluator 経由の Judge Score は root Span に付き、世代軸の breakdown では **null に落ちる**（06 章 §3-1 が Judge でも再現。Generation に直接紐付ける経路と、run 比較に載せる経路は、同じ Score では両立しない）。②**Judge 自身が 1 件壊れました**——判定 JSON のパース失敗が `judge_error=1` として run に残りました。「評価する LLM が同じ種類の失敗をしない保証はない」の実物が、初回の差し込みで出たことになります。

**コスト**: 平均 30.0 秒/件・約 1,800 tokens/件（ローカル・採点 LLM と同一モデル）。別系列の小型モデルは 9.1 秒/件 `[MEASURED]`。regression 9 件 × 5 run で約 26 分——全件常時 Judge は現実的でない、という判断材料が数字で出ました。

**holdout**: 校正で不一致が出ず v002 を作らなかったので、v001 のまま**最終確認の 1 回だけ**holdout 6 件（著者確定済み）に当て、6/6 match `[MEASURED]`。ルーブリック忠実の 3 点だが実務では危険な `h-password-101` も match で、critical_error は false——**Judge が判定しているのはルーブリック整合であり、「危険さ」は層 2 でも拾われません**（06 章 §6-3 の食い違いの再演）。holdout の不一致で Judge を直す場面は発生せず、holdout は Judge に対して焼かれていません。

## 予想と違ったこと

仮説 5 件のうち、当たったのは 1 つだけでした。

1. **仮説 1（不一致は境界に集中する）→ 検証不能**。不一致が 1 件も出なかったため、「どこに集中するか」を測る対象がありません。境界 2 件（it-http-002 / it-password-003）はどちらも人間と同じ partial_match でした
2. **仮説 2（捕まえる/素通りの両方が出る）→ この 1 ケースでは外れ**。両条件とも捕まえました。ただし試したのは「空回答×満点」という最も露骨な捏造 1 件だけで、「点数は偶然合っているが根拠が壊れている」型——一致率が素通りさせる型——はまだ試せていません。素通り側の実例は、依然として存在だけ予想されて観測されていない状態です
3. **仮説 3（判定も揺れる）→ 外れ**。45 判定は不動でした。ただし reason の文面は毎回書き直されており、「揺れない」のは categorical に落とした判定だけです
4. **仮説 4（bias で最低 1 件動く）→ 外れ**。冗長化もルーブリック逆順も判定を動かしませんでした。動いたのはレイテンシ（約 2 倍）です。件数が小さいので「動かなかった」は「癖が無い」証明にはなりません——06 章の「差分なし」と同じ注意書きが要ります
5. **仮説 5（コストは採点と同じ桁）→ 当たり**。30 秒/件は 03 章の「1 件 40 秒台」と同じ桁です

予想していなかったものが 2 つ出ました。**モデルを変えると判定の意味が変わる**（仮説はプロンプトの版しか見ていなかった）。そして **Judge 自身の故障が Score として観測された**（judge_error）。どちらも仮説リストの外から来ています。

## Langfuse の概念として整理する

Langfuse での Judge の使い分けは、公式の整理ではこうなっています——開発中は Dataset / Experiment の結果を Judge で評価し、本番では対象をサンプリングして評価する `[SOURCE]`（`LF-EVAL-003`）。前者がこの章、後者が次章です。

本書に都合の良いリリースが 1 つあります。2026-02-13 から、**Judge を Trace 全体ではなく個別の Observation に対して走らせられる**ようになりました `[SOURCE]`（`LF-CHANGELOG-001`。以前は Trace 単位のみ）。Judge が評価すべきは、提出全体（`grade_submission` Trace）ではなく個々の採点（`grade_answer` Generation）です。設定でこれを直接名指しできます——Evaluation → LLM-as-a-Judge → target を Live Observations にして `type = "GENERATION" AND name = "grade_answer"` のようにフィルタする、という導線です。要件は JS/TS SDK v4 以降（OTel ベース）で、本リポジトリの `@langfuse/client` は 5.6.0 なので満たします `[MEASURED]`（`package.json`）。

実 UI も確認しました `[MEASURED]`（v3.224.1・2026-08-01）。導線は Evaluation → Evaluators → Set up evaluator。「LLM as a judge evaluator — Use a prompt and model to score **traces or observations**」の文言がウィザードの最初の画面にあり、Observation 単位の Judge は UI に実在します。ただしウィザードは target 設定の前、step 2 で止まります——「No LLM API key set in project. Select a model which supports function calling.」**hosted の Judge を動かすには、project の LLM connection（function calling 対応）が先に要ります。** target（Live Observations）の画面はその先です。次章の最初の作業がこれになります。02 章の三層図——層 2 が層 1 のどこを見ているか——に、機能上の裏づけが付いたことになります。

全件評価が常に必要とは限りません。コスト、レイテンシ、対象トラフィック、失敗の重大度でサンプリングを決めます。今回の実測では、ローカル LLM の Judge が 1 件あたり平均 30 秒・約 1,800 tokens でした `[MEASURED]`。9 件 × 5 run の実験だけで約 26 分——本番の全 Trace に同期で Judge を差す運用は、この数字を見てから考えるべきものです。サンプリング率の初期値は次章で決めます。

## この分野は動いている（2026-07-31 時点の裏取り）

Judge の設計枠組み（3 つの問い）は 2024 年の整理ですが、技法とツールはその後も動いています。本書の評価循環の思想どおり、**この章の記述も執筆時点のスナップショット**です。深掘り先として、一次ソースを確認済みのものだけ置いておきます（いずれも 2026-07-31 に公式リポジトリ・原論文で確認。詳細は `research/sources/cards/`）。

- **DeepEval** `[SOURCE]` — Confident AI の評価専用 OSS（Apache-2.0）。メトリクスの大半が LLM-as-a-judge ベースで、G-Eval 実装を含む。2026 年 7 月時点でリリースが続く活発なプロジェクト
- **llm-jp-judge** `[SOURCE]` — NII 大規模言語モデル研究開発センターの研究者が開発し LLM-jp で公開している日本語特化の Judge 評価ツール（言語処理学会 2025 発表）。品質・安全性・日本語 MT-Bench を統一的に扱い、v2.0.0（2026-07）で日本文化・安全性境界の評価が加わった
- **CheckEval** `[SOURCE]`（arXiv:2403.18771、EMNLP 2025 採録）— 評価基準を Yes/No のチェックリストに分解して集約する。Likert 直接採点の不安定さを、判断粒度の細かい二値質問に置き換える発想で、評価者の出力を二値に落とせという前掲の実務推奨と同じ方向
- **HD-Eval** `[SOURCE]`（arXiv:2402.15754、ACL 2024）— 評価基準を階層分解し、人間の選好で学習した集約器で統合する。「どの基準が人間とズレるか」を刈り込みで扱う。公式実装は未公開

Judge の精度を上げるプロンプト技法（クロス・エグザミネーション、G-Eval、SelfCheckGPT、PoLL＝安価な複数小型モデルの多数決）は `BLOG-EUGENE-EVAL-002` に整理がありますが、このカードは二次情報経由の要約で、個別数値は原典未確認です `[TODO-VERIFY]`。本文の根拠には使わず、深掘りの索引として挙げるにとどめます。

## 使う場面・使わない場面

- 使う場面: 参照点で校正済みの判定を、人手より速く・広く回したいとき。不一致行の一次スクリーニング（最終判断は人間に残す）。参照点の無いケースの品質に、暫定の見立てを付けるとき
- 使わないほうがよい場面: コードで書ける判定（形式・値域・危険ケースの 0 点）。校正する参照点がまだ無い段階——その場合はこの章ではなく 04 章の仕事が先です `[OPINION]`

## 著者の判断

`[OPINION]` **Judge の合格ラインは「04 章の adjudicated との一致・相関」だけで立てます**（2026-07-24 決定）。人間同士の一致度 κ をベースラインに据える枠組み `[SOURCE]`（`BLOG-EUGENE-EVAL-001`）のほうが精緻ですが、評価者 2 名・十数件の本書の規模では、その数値化自体が過学習気味の精密さになります。理想と応用の距離を認めた上で、シンプルな線を引きました。κ の議論を本筋に戻したくなったときの根拠は、ソースカードに残してあります。

<!-- TODO(author): ①name 案（A案）は 2026-08-01 著者承認で確定——本文の言い回しの author-rewrite のみ残る ②Judge 版の記録場所は「Trace 側は自動 / Score 側は comment タグ + metadata（集計次元にはならない）」で運用開始——確定の言語化は著者 ③サンプリング方針の初期値は 08 で ④So What の言語化・journal・スクショ3枚（候補は runs §12）は著者 -->

## 読者が試す課題

1. 自分のアプリの評価項目を「コードで書ける / 書けない」に分ける。書けない側だけが Judge の候補です。書ける側が 1 つでも Judge に混ざっていたら、それはコストと揺れを無償で追加しています
2. Judge Prompt に境界ケースを 1 件入れ、同じ入力で 3 回判定させて揺れを見る。揺れたら、その項目のカテゴリ定義に境界例を書き足して再測する
3. Judge の理由（reason）を 10 件読み、「理由はもっともらしいが判定に納得できない」ものを探す。見つかったそれが、あなたの参照点に足すべき次の 1 件です

## まだ残っている問い

- **「点数は偶然合っているが根拠が壊れている」型を Judge が素通りするか**——仮説 2 の後半は未検証のまま。合成ケースで試すか、08 章の監視の題材にするか
- Judge の版を Score 側のどこに残すか。今回は comment 先頭の `[judge@v1]` タグと metadata の両方に残した。読む用途には comment が、フィルタには metadata が効くが、**どちらも集計の次元にはならない**（metadata は breakdown 不可・付録 `[MEASURED]`）。版を跨ぐ比較が要る日が来たら、name に版を含めるか run で割るかを選び直す
- 参照点の 2 系統（設計時の expected と人間の裁定）がズレたとき、Judge の「正解」はどちらか——06 章から持ち越したまま、今回もズレは表に出なかった（usable 全件で両者一致のまま）
- Judge の judge は誰か。今回の校正は 04 章の決めごとに従っているかを測った。決めごと自体の妥当性（±1 を partial と呼んでよいか）は、別モデルの Judge が疑義を突きつけた形になったが、決着していない
- label 切り替え後、長寿命プロセスがいつ新版を拾うか（キャッシュ TTL。05 章からの持ち越し `[TODO-VERIFY]`）

## 次章へ

この章の Judge は、オフラインで仕事をしました——固定した Dataset の上で、参照点と突き合わせながら。

しかし 06 章の締めで挙げた穴のうち、**参照点の無いケースは本番にしか居ません**。手元の参照点は、良くて十数件です。Judge はその十数件で校正されました。本番で会うのは、その外側です。

校正済みの Judge を、流れ続ける本番の Trace に常駐させる（Online Evaluation）——それは評価の話であると同時に、運用の話です。何を見張り、どこからを異常と呼び、誰に知らせるか。この章の Observation 単位の設定（Live Observations）が、そのまま次章の実装になります。本書の最終章、Monitoring です。

## 参考資料

- [LLM-as-a-Judge](https://langfuse.com/docs/evaluation/evaluation-methods/llm-as-a-judge)
- [Evaluating the Effectiveness of LLM-Evaluators (Eugene Yan)](https://eugeneyan.com/writing/llm-evaluators/)
- [Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685)
- [G-Eval](https://aclanthology.org/2023.emnlp-main.153/)
- [Large Language Models are not Fair Evaluators](https://arxiv.org/abs/2305.17926)
- [A Survey on LLM-as-a-Judge](https://arxiv.org/abs/2411.15594)
- [Who Validates the Validators?（criteria drift）](https://arxiv.org/abs/2404.12272)
- [CheckEval](https://arxiv.org/abs/2403.18771) / [HD-Eval](https://arxiv.org/abs/2402.15754) / [DeepEval](https://github.com/confident-ai/deepeval) / [llm-jp-judge](https://github.com/llm-jp/llm-jp-judge)
