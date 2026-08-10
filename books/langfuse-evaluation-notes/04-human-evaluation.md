---
title: "04. 人間評価とScore — 人間の判断を画面に残す"
free: true
---

<!-- 本稿（ADR-0011）。二周目 2026-08-04 セッションで構成を draft から再設計（読者の画面起点。骨格: 機械の点しかない→UIで人間の点→合意→Queue→答え合わせの数字を送る）。draft: books/langfuse-evaluation-notes-draft/04-human-evaluation.md -->
<!-- status: 執筆中（前半=問題提起・素の使い方・Score最小整理まで。4節以降は骨格コメントのみ） -->
<!-- TODO(rewrite:term): 「参照点」後継の用語は保留・要調査（gold label 系が有力候補。ch03 末尾の「人間の参照点」1箇所も決定後に揃える）。章副題も用語確定とあわせて再検討 -->
<!-- source_ids: LF-SCORE-001, LF-SCORE-002, LF-EVAL-005, LF-EVAL-007, LF-TAGS-001, PAPER-EVAL-004, PAPER-IAA-001 -->

## この章で解く問題

Scores の一覧を開いてください（左メニューの Evaluation → Scores。v4.1.0・2026-08-04 時点）。開いたら、Filters で Environment を `default` に絞ります。この本の実行は default に送っているので、疎通テストなどの点が混ざって見えるのを避けるためです。絞り込みは、前章と同じく**項目名の文字をクリック**すると単独選択になります。

<!-- TODO(rewrite:figure): ここに Scores 一覧のスクショ（Environment=default に絞り、grade_score が並んで Source 列=API が見える構図）。撮影後 /images/ch04/scores-list-overview.png として挿入。素材は assets/ch04/ へ。素材候補 assets/ch04/scores-list-default-grade-score.png（2026-08-06 撮影）——ただし既定の列構成では Value 列が右端で構図に入らない。Columns で Session / User 等を外して Name・Value・Source が同時に見える構図で撮り直し検討 -->
<!-- TODO(rewrite:reader): 「どこに Annotate するのか（Trace か Observation か）、そしてそれがどう見えるのか」が読後も難しい（著者FB 2026-08-06・ch05 二周目セッション冒頭）。Scores 一覧では付け先は Observation 列が埋まっているかどうかでしか見えない。付け先の見え方（Observation 列あり＝Observation 付き、空＝Trace 直付け）を本文で明文化するか図で補強する -->

前章の採点実行が送った点数が並んでいます。

- 並んでいるのは `grade_score` という名前の Score です。値は、キーワード採点の2世代と LLM がそれぞれの回答に付けた得点
- どの行も、送り主は採点スクリプトです。Score の **source**（その点を誰が付けたかを示すフィールド）はすべて `API`
- 前章で見つけた空回答への 4点（`it-http-003`）も、この一覧に他の採点と同じ顔で並んでいます

つまり、いまの画面には**採点の仕組みが自分で出した数字しかありません**。空回答への 4点を「これはおかしい」と見抜いたのはあなたの目ですが、その判断はあなたの頭の中にあるだけで、Langfuse のどこにも記録されていません。

この章で解く問題は2つあります。

1. **記録の問題** — 人間の判断を、機械の点数と同じ画面に残すにはどうするか
2. **合意の問題** — 人間の点は付けた人によって割れます。割れたとき「どれを正解として扱うか」をどうやって決めるか

使う Langfuse の機能は3つです。

- **Annotate**
  - 人間が画面から点を付ける入口
- **Score Config**
  - その点の定義（名前・型・値域）を先に決めておく仕組み
- **Annotation Queue**
  - 複数人のレビューを回すための仕組み

先に断っておくと、この3つの機能が直接解いてくれるのは**1つ目の記録の問題だけ**です。2つ目の合意の問題は道具ではなく手続きの話で、この章の後半で扱います。

まず1つ目の問題から。前章で見つけた、空回答に 4点が付いた Trace に自分の点を付けるところから始めます。

## 素の使い方: 空回答に4点が付いた Trace に、自分の点を付ける

**前提**（所要 10〜15分）

- Langfuse v4.1.0 が起動していて、前章の採点実行の Trace（`grade_submission:<ケースID>` が 36件）が残っていること。消してしまった場合は eval-lab リポジトリで `npm run lab:llm` を再実行すれば同じ形で入り直せます
- 操作は UI だけです。コマンドは使いません

**手順**（v4.1.0・2026-08-04 時点）

1. 前章の最後に開いた Trace をもう一度開きます。一覧は Observation 単位で並ぶので、Traces 一覧の Filters で次の4つを絞ると1件に決まります（絞り込みは、項目名の文字をクリックすると単独選択になります）
   - Environment: `default`
   - Trace Name: `grade_submission:it-http-003`
   - Trace Tags: `grader:gemma-4-e4b-it-mlx`（LLM の回だけに絞る）
   - Name: `grade_answer`（または Type で Generation を選ぶ。これを絞らないと、同じ Trace の工程が複数行に出ます）
2. 残った1件を開き、詳細の右上（Add to datasets の隣）にある **Annotate** を開きます（v4.1.0・2026-08-04 確認）。ここが人間の点の入口です
3. 開いても、まだ点は付けられません。**付けられる Score の選択肢が空**だからです。人間が画面から付ける Score は、名前・型・値域をあらかじめ **Score Config** として定義しておく必要があります
4. Score Config を新規作成します。いま開いている Annotate パネルの Select → **Manage score configs** から作成画面に飛ぶのが早道です（左メニュー下部の **Settings** → **Scores Configs** → **Add new score config** でも同じ画面に着きます。v4.1.0・2026-08-04 確認。画面には score configs are immutable——作成後は変更不可——の注意が出ます）。ダイアログに入力する値は次のとおりです
   - Name: `human_grade`
   - Data type: `NUMERIC`
   - Minimum: `0` / Maximum: `5`
   - Description: `人間の裁定点（0–5）。ルーブリックに基づく最終判断`
5. Trace に戻り、ツリーで `grade_answer` を選んだ状態で Annotate を開き、`human_grade` を選んで点を付けます
   - パネルには **Observation に付ける欄（Observation Scores）と Trace 全体に付ける欄（Trace Scores）が並びます**。この本では `grade_score` と同じ **`grade_answer`（Observation 側）**に付けます。いま付ける 0点は「実行全体が悪い」ではなく「**この採点出力が間違っている**」という判断なので、判断の対象と同じ場所に置くと機械の点と1対1で突き合わせられます。Trace にだけ付けた Score は世代別に割る集計で拾えない、という事情もあります（前章の原則と同じです）
   - 両方の欄に入れないでください。同じ判断が **2件として数えられ**、件数も平均も付け先ごとに割れて、後の集計が濁ります。付け先は1箇所に決めます
   - 値: `0`（回答が空なので、ルーブリック上の得点はありません）
   - Comment: `回答が空文字列。採点器は存在しない回答を前提に4点を付けた`
   - なお、このパネルに `grade_score` が出てこないのは正しい挙動です。パネル下部に説明が出るとおり、API 経由の点はここには表示されず、手で付ける点だけを扱います

**うまくいったかの判定**

- ツリーの `grade_answer` の下に、`grade_score: 4.00` と `human_grade: 0.00` が**並んで**表示されれば成功です
- Scores の一覧に戻ると、`human_grade` の行が1件増えていて、source が `ANNOTATION` になっています。機械の点（`API`）と人間の点（`ANNOTATION`）が、同じ一覧に別の source で区別されて残る——これがこの章の1つ目の問題への答えの前半です
- 失敗の見分け方: Annotate の選択肢に `human_grade` が出てこない場合は、Score Config の作成が保存されていないか、作成先のプロジェクトが違います

![同じ Trace に grade_score: 4（API）と human_grade: 0（ANNOTATION）が並んでいる](/images/ch04/annotate-panel.png)
<!-- TODO(rewrite:figure): 山場スクショの撮り直し待ち（v4.1.0。既存画像は v3 の画面なので置き換える。素材は assets/ch04/ へ） -->

**つまずいたら**

尺度の違う既存 Config（たとえば 0〜1 の被覆率用）に「1点」のつもりで `1` を入れると、**その尺度の満点として保存されます**。値だけ見ると正常なので、画面から事故には気づけません。人間が画面から触る Config は、名前も尺度も人間の作業単位に合わせて独立させてください。`human_grade` を分けているのはこのためです。

## Score という仕組みの最小整理

いま手で触った仕組みを、必要な範囲だけ整理します。詳細な仕様（値の検証規則・archive の挙動・API の細部）は付録「Score 仕様ノート」にまとめてあるので、本文は3点だけです。

**1. Score は評価結果を記録する共通の置き場です** `[SOURCE]`（[Scores Overview](https://langfuse.com/docs/evaluation/scores/overview)、2026-08-04 確認）。人間のアノテーションも、コードのチェックも、後の章で使う LLM Judge も、結果はすべて Score として同じ場所に入ります。判断する主体は人間・コード・LLM の3者ですが（02章）、記録の形式は1つです。型は4つあります。

| 型            | 値                                       | 向いている判断                   |
| ------------- | ---------------------------------------- | -------------------------------- |
| `NUMERIC`     | 数値                                     | 得点・誤差のような連続量         |
| `CATEGORICAL` | 定義済みカテゴリの文字列                 | 取りうる値が先に分かっている分類 |
| `BOOLEAN`     | `0` または `1`                           | 合否                             |
| `TEXT`        | 自由記述（集計には使えません。詳細は付録） | まだ形の定まらない観察           |

**2. Score の付け先は Trace / Observation / Session / Dataset Run のうち、ちょうど1つです。** 公式データモデルに「references exactly one」と明記されています `[SOURCE]`（[Score Data Model](https://langfuse.com/docs/evaluation/scores/data-model)、2026-08-04 確認）。`comment` は任意フィールドで、公式の説明は「ユーザーフィードバック・評価の推論の出力・内部メモによく使われる」です `[SOURCE]`（同上）。本書はここに**その値になった理由**を書く運用で統一します `[OPINION]`——集計は値で行い、原因を追うときに comment を読む、という分担が Score 1つで成立するからです。

**3. 人間の点には Score Config が必須です。** さきほど画面で体験したとおり、Config が無いと Annotate の選択肢に何も出ません。API の仕様でも、`source=ANNOTATION` の Score には `configId` が必須です `[MEASURED]`（稼働インスタンスの API 定義で確認・2026-07-27。同じ名前に違う尺度が混ざるのを防ぐ規約であると同時に、「人間の判断」を人間の判断として記録するための前提条件です）。

### タグと何が違うのか

Trace には前章からタグ（`grader:…` / `case_type:…`）も付いています。使い分けは変更のタイミングで決まります。**タグは送信時に確定するもの、Score は後から何度でも足せるもの**です `[SOURCE]`（[Tags](https://langfuse.com/docs/observability/features/tags)、2026-07-24 取得)。「何を測るべきかまだ決めきれない」ことは、送信を止める理由になりません。測る対象を先に流し、測り方は Score で後から重ねられます。

<!-- メモ（2026-08-04 読者テストFB）: Scores 一覧の「My Views」（v4 新機能）は付録候補。本文では触れない -->

## その「0点」は正しいのか

いま付けた `human_grade: 0` に、異論の余地はほとんどありません。回答が空なのだから、ルーブリック上の得点はない——誰が採点しても同じです。しかし人間の点は、ふつうそうはいきません。

前章の答え合わせの表に、こういう行がありました。

| ケース        | どんな回答か   | 人間 | 第1世代 | 第2世代 | LLM |
| ------------- | -------------- | ---: | ------: | ------: | --: |
| `it-http-002` | 定義の取り違え |    1 |       2 |       5 |   1 |

LLM は人間と同じ 1点を付けました。機械の採点が人間に追いついた、良い話に見えます。ではその**「人間の 1点」は、どこから来たのでしょうか**。

### 2人に採点させると、割れる

自由記述の採点は、同じルーブリックを読んでも人によって点が割れます。どのくらい割れるか、どこで割れるかは、**同じ答案を2人が独立に採点して、突き合わせる**ことでしか分かりません。答案に人手で点とラベルを付けるこの作業と、その記録を**アノテーション**と呼びます。そこでこの教材には、同じ8件の答案を評価者2人が別々に採点したアノテーションを用意してあります。

:::message
評価者 A / B は、著者が教材用に作った架空の2人分のデータです（データ上も `synthetic_demo` と明記しています）。割れ方のパターンは、実際のアノテーションで典型的に起きるものを再現しています。
:::

自分の目で確かめられます。eval-lab リポジトリで次を実行してください。

```bash
grep it-http-002 datasets/annotations/round-001/*.jsonl
```

1回目の突き合わせ（`round-001`）の2ファイルから、同じケースへの2人の採点が1行ずつ出ます。1行が長いので、見るところだけ抜きます。

```text
annotator-a.jsonl: … "overall_score": 1, "criterion_labels": {"definition": "partial", "method-example": "not_met"} …
annotator-b.jsonl: … "overall_score": 0, "criterion_labels": {"definition": "not_met", "method-example": "not_met"} …
```

見るのは2箇所です。

- **overall_score**（合計点）— A は **1点**、B は **0点**。同じルーブリックを読んで、違う点を付けています
- **criterion_labels**（観点ごとの判定）— 割れの発生源は definition の1観点だけで、method-example は一致しています

8件すべてを突き合わせると、**3件で点が割れています** `[MEASURED]`。しかも割れ方の型がそれぞれ違います。

| ケース            | A   | B   | 最初に割れた観点                             | 割れの型                   |
| ----------------- | --- | --- | -------------------------------------------- | -------------------------- |
| `it-http-002`     | 1   | 0   | definition（partial か not_met か）          | 部分点の成立条件           |
| `it-db-index-002` | 3   | 2   | search-performance（「説明が短い」は減点か） | 部分点の成立条件           |
| `it-sql-003`      | 5   | 3   | parameterized-query（用語なしの正しい説明）  | 語彙と意味のどちらを見るか |

### 1件を生で読む — it-http-002

> **設問**: HTTPメソッドの冪等性とは何かを説明し、GETとPUTまたはPOSTを例にしてください。
>
> **回答**: 冪等とはレスポンス本文が毎回完全に同じになることです。GETは必ず同じ本文を返します。

ルーブリックは2観点です。

- **definition**（3点）
  - 「同じリクエストを複数回実行しても、**サーバー上の意図した状態**が一回の場合と同じであることを説明している」
- **method-example**（2点）
  - 「GET/PUT は冪等、POST は非冪等という適切な例を挙げている」

| 評価者 | definition | method-example | 合計  | comment                                |
| ------ | ---------- | -------------- | ----- | -------------------------------------- |
| A      | partial    | not_met        | **1** | 「ルーブリックに沿って判定。」         |
| B      | not_met    | not_met        | **0** | 「定義が誤っているため無得点とした。」 |

回答の定義は誤りです。冪等性はサーバー状態の話であって、レスポンス本文の同一性ではありません（GET の本文は毎回変わりえます）。では「B が正しくて A のミス」なのかというと、そうではありません。アノテーションのガイドラインは、各観点に met / partial / not_met のどれかを付ける際の**ラベルの定義文**を決めています。その定義文まで戻ると、こうなっています。

- **not_met** の定義は「内容が誤っている」
  - この回答の冪等性の説明は誤っているので、当てはまります
- **partial** の定義は「中核の一部だけを満たす」
  - 「GETは必ず同じ本文を返します」の部分を本人なりの理解の断片と読めば、「一部だけ満たす」にも当てはまります

つまりこの回答は、**2つのラベルの定義に同時に当てはまります**。そして、両方に当てはまるときどちらを優先するかの規則を、ガイドラインは決めていません。規則がないので、A は partial を選び、B は not_met を選んだ——**2人ともガイドラインどおりに採点して、違う点になった**のです。

割れをどちらかのミスとして片付けるのは危険です。この1件が示しているのは評価者の能力差ではなく、**partial の成立条件がルーブリックに書かれていない**という、ルーブリック側の穴でした。割れは、基準の穴を見つける検出器として働きます。

### 裁定して、正解を決める

割れたら、最終の点を1つ決める必要があります。この手続きを**裁定（adjudication）**と呼びます。機械学習向けの言語アノテーションの方法論で使われる用語で、複数人のアノテーションを突き合わせて正解データ（gold standard）を確定する工程を指します `[SOURCE]`（Pustejovsky & Stubbs, [Natural Language Annotation for Machine Learning](https://www.oreilly.com/library/view/natural-language-annotation/9781449332693/ch06.html) 第6章 "Annotation and Adjudication"・2026-08-04 確認）。

この教材には裁定ガイドライン（eval-lab の `datasets/adjudication-guideline.md`）があり、手順は点数差からではなく**最初に意見が分かれた観点を探す**ことから始まります。`it-http-002` で最初に意見が分かれた観点は definition です（method-example は両者 not_met で一致しています）。

本書の裁定はこうです。

- 最終点 **1 / 5**（definition: partial = 1、method-example: not_met = 0）
- 不一致の分類は **rubric_ambiguity**——ルーブリックの文言が原因の割れ、という分類です。B の読み落とし（annotation_error）ではありません。partial の条件が書かれていないことが原因で、書かれない限り誰が読んでも再発します
- ルーブリック変更は今回はなし。改訂候補として「解答と点数のアンカー例を付ける」を記録

実は、この裁定の途中で、想定していなかったことが起きていました。順に書きます。

- 筆者は definition を partial と判定しました。根拠は「GET について、本人なりの冪等性理解に触れているから」です
- しかし「GET の例に触れているか」を見る観点は、ルーブリック上は **method-example** です。そして method-example は両者 not_met で一致済み——例としては成立していない、と決着しています
- つまり筆者は、definition の判定を、definition の定義文ではなく**別の観点の材料**で支えていました。ガイドラインを適用しているつもりで、その場で新しい基準を作っていたことになります
- そしてこのことは、記録を突き合わせて指摘されるまで、本人にはまったく見えていませんでした

この現象には名前が付いています。**criteria drift**、「出力を採点するには基準が要るが、出力を採点することが基準の定義を助ける」という循環です `[SOURCE]`（Shankar et al., [Who Validates the Validators?](https://arxiv.org/abs/2404.12272)・UIST 2024）。基準は、意識して固定しない限り動くものだと思って設計する方が安全です。

だから裁定で残すのは最終点だけではありません。

- 不一致の分類（rubric_ambiguity か annotation_error か）
- 理由
- 基準を変えたかどうか
- **影響を受ける既存ケース**——未アノテートの候補には、今回と同じ「誤った説明の中に部分的理解の断片がある」型が2件あり、うち1件は危険な誤答です。今日の判断基準を明文化しないまま次の突き合わせに入れば、同じ割れがそこで再発します

ここで開示しておくべきことがあります。01章から使ってきた「人間の点」の列（`datasets/adjudicated/` の12件）のうち、**この突き合わせと裁定を通った値は `it-http-002` の1件だけ**です。残る11件は、著者が教材用に作ったデモ裁定（`demo-adjudicator`・`synthetic_demo`）の値です。`it-http-002` はデモ値も最終点 1 で同じでした——それでも記録は別物です。実裁定には不一致の分類・ルーブリック変更の判断・基準が動いた痕跡が残り、デモの記録にはどれも残っていません。

<!-- TODO(rewrite:term): 「合意して作った正解の点」の呼称は保留・要調査（gold standard / gold label が有力候補。決定後、この節で初出定義し、ch03 末尾「人間の参照点」・ch06 Golden set と表記を揃える） -->

前章の表の「人間 1」は、こうして見ると別の顔になります。あれは真実の点ではなく、**2人の割れを裁定して 1 と決めた**点です。LLM が「人間と一致した」と言うとき、一致した相手はこの決めごとです。この区別は07章で、LLM の採点と人間の点の相関を解釈するときに効いてきます。

## レビューを運用に乗せる — Annotation Queue

ここまでの一連——付ける、割れる、裁定する——を、見つけた人がその場の思いつきでやっていては続きません。レビュー対象を集めて、順に処理して、完了を記録する仕組みが **Annotation Queue** です `[SOURCE]`（[Annotation Queues](https://langfuse.com/docs/evaluation/evaluation-methods/annotation-queues)、2026-08-04 確認）。

**手順**（v4.1.0・2026-08-04 時点）

1. 左メニューの **Human Annotation** → New queue で Queue を作ります。ダイアログに入力する値は次のとおりです
   - Name: `grading-review`
   - Description: `採点出力の人間レビュー。human_grade を付けて完了`
   - Score Configs: **`human_grade` だけ**を選びます
   - Advanced Settings にある User Assignment は、item の担当者を割り当てる設定です。1人で試している今は触りません
2. レビューしたい対象を Queue に積みます。ここでは、さきほど裁定した `it-http-002` の LLM の回を積みます。前の節と同じ絞り込みでその Trace を開き、**ツリーで `grade_answer` を選んだ状態で**、Annotate の隣のドロップダウンから `grading-review` にチェックを入れます（追加後は同じメニューに In queue(s) として表示されます）。Observation を選んで積むと Queue の item も Observation 単位になり、レビューで付ける点がそのまま `grade_answer` に付きます——付け先の原則が Queue 経由でも守られます `[MEASURED]`（v4.1.0）
3. 左メニューの Human Annotation から Queue を開き、item を処理します。`human_grade` に裁定の最終点 **1** を入力し、右下の **Mark Completed** で完了です（複数 item があるときは complete + next のショートカットで次へ進めます）
4. 処理画面の Output の下にある **Corrected Output** は、修正済みの模範出力を残す欄です（v4.1.0・2026-08-06 確認）。本書では使いません——正解の出力を蓄積する話は06章の Dataset で扱います

Config を1つに絞るのは、さきほどの「つまずいたら」の事故を構造的に防ぐためです。Queue に紐付いた Config だけが作業者の選択肢になるので、**紐付けの時点で選択肢を人間の作業単位に絞っておけば**、尺度の違う Config に値を入れる事故は起きようがありません。

**うまくいったかの判定**

- Scores の一覧（Environment=`default`・Name=`human_grade`）に `it-http-002` の行が増え、Observation ID 付き・source `ANNOTATION` になっていれば成功です
- Queue の item を処理すると、Score には `source=ANNOTATION` に加えて**どの Queue 経由で付いたか（queueId）と誰が付けたか**が残ります。「この判断は Queue のレビューで付いたのか、その場の1回きりの操作か」を後から区別できます
- つまずいたら: 同じ Trace を Queue に二重に積んでも警告は出ません。積む前に Queue の中身を確認してください

名前から誤解しやすいのですが、Queue は**割れの検出も裁定もしてくれません**。やってくれるのは「レビュー対象を集めて、担当に配り、処理済みを記録する」ことだけです。2人の点を突き合わせて最終点を決める工程——この章の2つ目の問題——を解くのはあくまで人間の手続きで、Queue はその作業を運用に乗せるための箱です。だから、Queue を作るより先に決めておくことがあります。

**回すために先に決めることは3つです**

- **誰が見るか** — 採点の権限を持つのはエンジニアとは限りません。この教材の題材なら IT 研修の講師です
- **いつ・何件か** — 消化のリズムを決めます。溜まった Queue は見られない Queue です
- **割れたらどうするか** — 裁定のルート（誰が・どのガイドラインで・記録はどこに）を先に決めます。割れてから決めると、その裁定自体が揺れます

道具は Langfuse でなくても構いません。少件数ならスプレッドシートでも回ります `[OPINION]`。仕組みより先に、上の3つが決まっていることの方が重要です。

## 答え合わせの数字を送る

前章の終わりに、こう書きました——答え合わせの数字（人間の点との平均絶対誤差など）は、正解側の情報をまだ Langfuse に送っていないので、画面には出せない。**正解側の情報は、この章で入りました。** 裁定を通った人間の点が `datasets/adjudicated/` にあり、送り方（Score を後付けする）も分かっています。答え合わせの数字を、既存の Trace に足します。

**前提**

- 本実行の Trace（`grade_submission:<ケースID>` 36件・Environment `default`）が残っていること。所要 1分

**コマンド**（eval-lab リポジトリで）

```bash
npm run lab:answer-check
```

このコマンドは、既存の Trace を API で引き、`grade_answer` に付いている `grade_score` と人間の点との**絶対誤差**を計算して、`score_absolute_error`（NUMERIC）として**同じ `grade_answer` に後付け送信**します。Trace は1本も再送しません——「測る対象を先に流し、測り方は後から重ねる」を、そのまま実行するスクリプトです。

実行結果はこうなります（表は12ケース×3世代の36行。抜粋） `[MEASURED]`（2026-08-06・v4.1.0・gemma-4-e4b-it-mlx）。

```text
adjudicated: 12 件の人間の点を読み込み
grade_answer Observation: 36 件取得
grade_score（environment=default）: 36 件取得
ingestion: status=207 events=36

case                 | generation             | 予測 | 人間 | 誤差
---------------------|------------------------|-----:|-----:|----:
it-http-002          | gemma-4-e4b-it-mlx     |    1 |    1 |   0
it-http-003          | gemma-4-e4b-it-mlx     |    4 |    0 |   4
it-password-003      | keyword-baseline-v0.1  |    0 |    5 |   5
（…全36行…）

世代別 MAE（平均絶対誤差）:
  composite-baseline-v0.2 1.167（n=12）
  gemma-4-e4b-it-mlx     0.917（n=12）
  keyword-baseline-v0.1  1.583（n=12）
```

前章の答え合わせの表で見た関係——LLM が平均絶対誤差で最良、字面だけのキーワード採点が最下位——が、今度は Langfuse に入った Score として再現されています。そして誤差 4 の行が、章の冒頭からずっと見てきた空回答への 4点です。

**画面のどこを見るか**（v4.1.0・2026-08-06 時点）

- Scores の一覧（Environment `default`）に `score_absolute_error` が36件増えます。source は `API`——コードが計算した判断なので、人間の点（`ANNOTATION`）とは区別されたまま並びます
- 前章と同じ手順で Widget を組むと（View: Scores Numeric / Metric: Value Avg / Filters: Score Name = `score_absolute_error` / Breakdown: Observation Model Name）、**答え合わせの数字が世代別に画面で割れます**。前章では採点器が自分で付けた点までしか画面に出せませんでした。人間の点という正解側が入ったことで、初めて「どの採点器が人間に近いか」が Langfuse の画面で言えます

<!-- TODO(rewrite:figure): Widget（score_absolute_error の世代別バー）のスクショ候補。撮るかは分量と相談 -->

**うまくいったかの判定**

- コンソールの世代別 MAE と、Widget の世代別の値が一致すれば成功です
- 「default に Trace が無い」と出て終わる場合は、本実行（`npm run lab:llm`）が済んでいません
- 再実行しても Score の件数は増えません。同じ内容からは同じ ID を作って上書きする作りなので、二重計上の心配なく何度でも実行できます（2回連続実行で36件のままを確認済み `[MEASURED]`）
- ただし件数を確かめる場所に注意してください。Scores 一覧の**左の Name ファセットに出る件数は、一覧本体と食い違うことがあります**（2回実行後にファセット 81・一覧 36 を実測。上書き前の行も数えているとみられます）。件数は一覧本体で確認してください

## もう一つの入口 — 本番からのフィードバック

この章の人間の点は、すべて事前に用意した答案への採点でした。もう一つ、人間の判断が集まる入口があります。本番の異議申し立て——受講者の「この採点は納得いかない」——です。人が本気で見ていて、しかも間違っている可能性が高いケースだけが集まってくる、質の高いレビュー候補です。公式にもこの導線が描かれています。フィードバックは Score として Trace に紐付き、低評価で絞ってそのまま Annotation Queue に積めます `[SOURCE]`（[User Feedback](https://langfuse.com/docs/observability/features/user-feedback)、2026-08-06 確認）。本書では実装せず、道筋だけ示します（この入口から集まった答案の行き先は、06章の Dataset で扱います）。

## この章の問いへの答え

冒頭の2つの問題に、それぞれ答えが出ました。

- **記録の問題** — 人間の判断は Score（`source=ANNOTATION`）として、機械の点と同じ画面・同じ集計に並びました。Config が名前と尺度を固定し、Queue が「誰が・どの列で」を残します
- **合意の問題** — 正解の点は発見するものではなく、**割れを裁定して決めたもの**でした。`datasets/adjudicated/` の値は真実ではなく決めごとです。LLM が「人間と一致した」ときの一致相手も、この決めごとです

では、付けた点はこの先どう働くのか——アノテーションして、それで？という疑問に、先に答えておきます。**人間の点は3回働きます。**

- **この章で、もう1回目が済んでいます** — 答え合わせの数字になりました。12件の人間の点が入った瞬間、機械の点との誤差が計算できるようになり、「どの採点器が人間に近いか」が画面で言えるようになりました
- **次章で、2回目** — 直した結果の判定に使います。採点器を直したら、**同じ**人間の点との誤差を再計算するだけで、「良くなった」を感覚ではなく数字で言えます。物差しを固定したまま採点器だけを動かす——この形を作るために、この章がありました
- **06章で、3回目** — Dataset の正解列になります。人間の点と模範出力を答案側に固定すると、採点器を変えるたびに全ケースを自動で再評価する Experiment が組めます。ドメインエキスパートが Queue で付けた点は、ここで**毎回の回帰テストの正解**に変わります。点を付ける作業は1回で、それを照合する実行は何度でも走る——人間の判断がいちばん高くつくからこそ、この形に価値があります

## 読者が試す課題

1. 直近で「これはおかしい」と思った自分のアプリの出力を1つ思い出してください。**その判断は、いまどこに残っていますか**
2. 同じ出力を同僚と別々に採点して、点が割れたケースを1件、理由ごと記録してください。割れなければ、それはそれで「いまのルーブリックで割れなかった」という記録になります
3. 自分のアプリで「人間にしか判定できないこと」を1つ選び、Score Config（名前・型・値域・説明）を紙の上で設計してみてください。「これは何を判断するための Score か」が一文で言えなければ、まだ設計は早いというサインです

## まだ残っている問い

- Queue だけ触れる権限でドメインエキスパート（IT 研修講師）に配れるか。Members の role 粒度が未検証 `[TODO-VERIFY]`
- 初期の人間アノテーションで、CATEGORICAL と NUMERIC のどちらが安定するか（今回は NUMERIC 0–5 を採用。判断は突き合わせの回数を重ねてから）
- partial の成立条件をルーブリックにどう明文化するか（アンカー例の追加。rubric_version を上げてから次の突き合わせへ）
- Annotation Queue が Cloud / self-host の各プランでどこまで使えるか（OSS v4.1.0 での UI 完結は実測済み。プラン差は未確認 `[TODO-VERIFY]`）

## 次章へ

人間の点が入り、答え合わせの数字が画面に出ました。——ここで思い出してください。**捏造の 4点を付けた採点器は、まだそのまま動いています。** 直す対象はプロンプトです。前章で「補うな」と指示したのに守られなかったことまで分かっています。次章でプロンプトを直します。そして、直した結果が本当に良くなったのかは、もう感覚で言う必要がありません。この章で固定した人間の点との誤差を、直す前と直した後で比べればよいのです。

## 参考資料

https://langfuse.com/docs/evaluation/evaluation-methods/annotation-queues
https://langfuse.com/docs/evaluation/scores/overview
https://langfuse.com/docs/evaluation/scores/data-model
https://langfuse.com/docs/observability/features/user-feedback

- Shankar et al., [Who Validates the Validators? Aligning LLM-Assisted Evaluation of LLM Outputs with Human Preferences](https://arxiv.org/abs/2404.12272)（UIST 2024。criteria drift の一次出典）
- Pustejovsky & Stubbs, [Natural Language Annotation for Machine Learning](https://www.oreilly.com/library/view/natural-language-annotation/9781449332693/)（O'Reilly 2012。adjudication と gold standard の方法論）

<!-- メモ（2026-08-06）: draft の「まずコードが判断する」節（format_valid / score_in_range / critical_case_safe を独立 Score にする話）は新構成では未収載。行き先候補: 付録 / 06 / 07。著者と要相談 -->
<!-- TODO(rewrite:term): 用語（「合意して作った正解の点」の呼称）は持ち越し。gold label 系が有力候補・一次出典は当たり済み（Pustejovsky & Stubbs）。決定時に 4節の初出定義・ch03 末尾・ch06 Golden set を揃える -->
