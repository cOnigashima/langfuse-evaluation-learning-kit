---
title: "07. LLM-as-a-Judgeを校正して使う"
free: true
---

<!-- 本稿（ADR-0011）。2026-08-10 に章契約（AUTHORING §0・ADR-0012）ベースで書き起こし（v1）。中心の問い「『目で読む』を LLM に任せてよいか。任せる前に、その LLM を誰が評価するのか」＝2026-08-10 著者確定。UI 主軸（Evaluators の素の使い方 → LLM connection で塞がる → スクリプト経路の必然性）。事実の採石場: runs/2026-08-01-ch07-judge.md / runs/2026-08-10-ch06-ui-inventory.md / runs/2026-08-01-ch08-monitoring.md §4 / archive/langfuse-evaluation-notes-draft/07-llm-as-a-judge.md -->
<!-- status: v1。Judge の実測値はすべて旧環境（gemma-4-26b-a4b-qat × v3.224.1・2026-08-01）。【実測待ち】箇所は v4.1.0 × gemma-4-e4b-it-mlx のクリーン再走で差し替える。再走時の注意: ①新環境の v004-r1 は it-sql-003 に 3 を返している（人間5・点差2）ため、校正で mismatch が出て「7件全一致」の読み筋が崩れる可能性が高い。崩れたら「校正で不一致が出た→その行を読む」へ物語を直す（実測前に結論を書かない） ②SSRF ガードは v4.1.0 で再確認 ③gpt-oss-20b 比較は読者基準 16GB で回るモデルかも再検討 ④UI 棚卸し残り（Select evaluators の中身・Run experiment ダイアログ）を消化 -->
<!-- TODO(rewrite:structure): 章番号・slug の付け替えは一括パス（ADR-0013 段階2）。本文の他章参照は章名で書いてあり付け替えの影響なし -->

## 自分の目で評価をする仕事が、まだ残っている

前章で、**Datasets と Experiments** の機能を使って、採点器を直すたびに同じ答案・同じ正解で測り直せる基盤を整えました。それでも自動になったのは突き合わせと集計までです。残っている仕事が3つあります。

- **理由が壊れている採点を見つける**。点が合っていても理由がでたらめな採点は、exact にも MAE にも映りません
- **集計の外に置いたものを拾う**。人間の点が割れたままの行や、ルーブリックに書かれていない「危険」は、実験を何回回しても自動では戻ってきません
- **不一致の行を、自分の目で読む**。集計が教えてくれるのは「どの行が割れたか」までで、その行で何が起きたかは開いて読むしかありません

3つ目を怠ると何を見落とすのか。実物が前章の holdout にあります。

- 調整に使ってきた regression 9件では、v003 と v004 の採点は、集計も1件ずつの点も完全に同じでした
- 調整に使っていない holdout 6件では、**h-password-101** の1行だけが割れました。v003 は 5、v004 は 3。正解は 3 です
- h-password-101 は、ルーブリックの文言には忠実だが実務では危険な答案を仕込んだケースでした

集計だけを見ているかぎり、2本は同じ採点器に見えます。この1行を開いて読んで、初めて v004 の変更が効いていたと分かりました。

前章は run 6本だったから、全部読めました。採点器の版が増えれば、読む行は run の本数分だけ増えます。この「自分の目で読む」を LLM に任せてよいか。任せる前に、その LLM を誰が評価するのか。これがこの章の問いです。

## この章でできるようになること

最初に呼び分けを決めます。この章は、点を付ける側と、答え合わせする側と、それを評価する側の3者が並ぶからです。

- **採点器**: 答案に点を付ける側。キーワード辞書の関数も LLM 採点も、点を付けるものは全部こう呼びます
- **evaluator**: 前章で出てきた、採点器の出力を参照点（人間評価の章で確定させ、答え合わせの相手として固定した人間の点）と突き合わせて Score にするコード
- **Judge**: この章の主役。採点そのものが信用できるかを判定する LLM

**Judge は裁定（adjudication）とは別物です。**裁定は人間評価の章で出た、人間の点が割れたときに人間が話し合って1つに決める手続きで、決めるのは最後まで人間です。Judge はその席を引き継ぎません。Judge の判定が人間と食い違ったとき、どちらを取るかを決めるのは、やはり裁定です。

LLM の出力を別の LLM に評価させる手法を LLM-as-a-Judge と呼びます。本書では、採点器が付けた点と理由を Judge に渡し、参照点と突き合わせた判定を返させます。全体像の章の三層図で言えば、採点する LLM が層1、人間の参照点が層3、この章の Judge が真ん中の層2です。

## まず素の形: UI の Evaluators を見に行く

Langfuse には、Judge を UI だけで常駐させる機能があります。この節では作り切るのではなく、それが何をできる場所なのかを自分の画面で確かめます。1〜2分で終わり、何も作られないので安心して触ってください。

- 左メニューの Evaluation グループ → Evaluators を開きます。「Get Started with LLM-as-a-Judge Evaluations」の見出しと Create Evaluator ボタンが出ます（v4.1.0・2026-08-10 時点）
- Create Evaluator を押すと、最初の step で評価テンプレートを選びます。Hallucination や Correctness など21種が並びます。ここは眺めるだけで、まだ何も作られません
- 次の step が Set up LLM connection です。「No LLM API key set in project. Select a model which supports function calling.」と出ます。この文言が出たら、この節の確認は完了です。そのまま閉じて構いません

テンプレートの一覧は、世間が LLM の出力の何を評価しているかの見取り図になっています。この先で対象と発火条件を決めれば、新しいデータが来るたびに Judge が自動で走って Score が付く、という機能です。コードは1行も要りません。対象は Trace 全体ではなく Observation 単位で選ぶのが現行の公式の推奨で、Trace 単位の Evaluator は非推奨になっています `[SOURCE]`（[LLM-as-a-Judge](https://langfuse.com/docs/evaluation/evaluation-methods/llm-as-a-judge)・2026-08-10 確認）。あとで見るとおり、本書の Judge が判定を付ける先も採点の Generation、つまり Observation 単位です。経路は違っても、狙う場所は公式の推奨と同じです。

<!-- TODO(rewrite:figure): スクショ①: Evaluators の Create Evaluator 画面（テンプレ一覧が見える構図） → /images/ch07/evaluators-create.png（素材は my_learning_notes/assets/ch07/・v4.1.0 で撮影） -->

止まった場所の説明をします。LLM connection は、Judge を動かす LLM を project に登録する設定で、本書の環境の LM Studio はここに登録できません。`http://localhost:1234/v1` のような private アドレスは、SSRF 対策のガードが 400（Blocked hostname / Blocked IP address）で拒否します。ホスト名を LAN の IP に変えても同じで、画面からも API からも通りません `[MEASURED]`（v3.224.1・2026-08-01）。回避用に文書化されている環境変数（`LANGFUSE_UNSAFE_TRUSTED_PRIVATE_IPS`）も、LLM connection の検証には実装されておらず、修正予定なしで閉じられています `[SOURCE]`（[langfuse#13097](https://github.com/langfuse/langfuse/issues/13097)・2026-08-10 確認）。

<!-- 【実測待ち】SSRF ガードの v4.1.0 再確認（クリーン再走で。エラー文言が変わっていたら差し替え）。#13097 の現況は 2026-08-10 に確認済み（closed as not planned） -->

つまり、UI に機能はあります。OpenAI などの商用 API キーを登録できる環境なら、Evaluator はここから作り切れます。本書の読者基準（メモリ 16GB のマシンでローカル LLM）では繋げないので、この章は Judge をスクリプトで回します。どちらの経路でも、Judge に何をさせ、使う前に何を確かめるべきかは変わりません。この後の校正の手続きは、UI の Evaluator を使う場合にもそのまま効きます。

## 使う前に検収する: Judge を人間の点と突き合わせる

校正（calibration）とは、Judge を使い始める前に、その判定を人間の参照点と突き合わせ、どこまで信じてよいかを確かめる作業です。採点する LLM をいきなり信用せず、人間評価の章の点で答え合わせした、あの手続きを評価する側の LLM にも通します。

Judge のプロンプトは `prompts/judge/v001.md` にあります。入力は、答案と、採点器が付けた点と理由と、参照点。出力は4値の判定（match / partial_match / mismatch / reference_issue）と、申告点差、観点ごとの同意率、危険な見落としの有無（critical_error）、理由文です。プロンプトは Prompt管理の章と同じ仕組みで hosted に登録して使います。Judge のプロンプトにも版が要るからです。

突き合わせの相手になる人間側の判定は、人間の点から機械的に導出します。候補の点と完全一致なら match、差が1なら partial_match、それ以外は mismatch。この規則は、人間評価の章で答え合わせの数字を送ったときと同じ決めごとです。つまり突き合わせの正解側も、決めごとでできています。この節の後半でもう一度出てきます。

:::message
**やってみる**（eval-lab リポジトリで。前提: Langfuse と LM Studio が起動済みで、前章の実験 run が回してあること）

```bash
npm run lab:register-prompts -- --dir prompts/judge --name it-training-grading-judge
node --env-file=.env labs/grading-assistant/src/run-judge.mjs --candidate-run v004-r1 --judge-run judge-v001-r1
python3 labs/grading-assistant/src/judge-agreement.py reports/experiments/generated/<run-judge が最後に表示するレポート>.json
```

- **やっていること**: Judge プロンプトを hosted に登録し、前章の v004-r1 の採点結果9件に Judge を走らせ、判定を人間の参照点と突き合わせて集計する
- **コードのどこ**: Judge の実行は `labs/grading-assistant/src/run-judge.mjs`。突き合わせは `judge-agreement.py`
- **画面のどこ**: Tracing → Traces で該当の Trace を開くと、採点の Generation の Scores に `grading_agreement_judge` が並ぶ。comment の先頭 `[judge@v1]` が Judge プロンプトの版
- **確認方法**: `judge-agreement.py` が混同行列と一致率を表示する
- **つまずいたら**: LM Studio のモデルが未ロードだと全件タイムアウトします。先にモデルを立ち上げてください
  :::

Judge の判定は、実験の run ではなく当時の採点の Generation に Score として後から紐付きます。Trace の章から守ってきた「採点に関する Score は採点の Generation に付ける」を、Judge でも守るためです。この決めは後で効いてきます。

<!-- 【実測待ち】以下の校正結果は旧環境（gemma-4-26b × v3.224.1・2026-08-01・candidate は当時の v004 出力）。新環境の v004-r1 は it-sql-003 に 3 を返している（人間5）ため、この表は mismatch 付きに変わる可能性が高い。その場合「全一致」の読み筋を「不一致が出た→その行を読む」に書き換える -->

参照点のある7件で、Judge の判定は人間側と全件一致しました。

|                      | Judge: match | Judge: partial_match | Judge: mismatch |
| -------------------- | -----------: | -------------------: | --------------: |
| 人間: match          |            5 |                    0 |               0 |
| 人間: partial_match  |            0 |                    2 |               0 |
| 人間: mismatch       |            0 |                    0 |               0 |

一致率 1.000、κ も 1.000 でした（κ は、偶然でも起きる一致を差し引いた一致度の係数です[^kappa]）。

この数字を、そのまま信じてはいけません。7件しかなく、不一致が1件も無く、判定は実質2種類しか出ていません。ここから言えるのは「この7件では、Judge は我々の決めごとに従った」までです。前章で v003 と v004 の差が9件では見えなかったのと同じ構造が、Judge の検収でも起きています。この規模では、Judge との不一致すら観測できません。だから本書は混同行列を主、係数を従にします。係数は1個の数字に潰れるので、n が小さいほど良く見えすぎます。

もう1つあります。参照点の無い2件にも、参照点欄を「参照点なし」にして Judge を走らせました。どちらも match が返ってきました。Judge は、参照点が無くても自信を持って判定を返します。そして返ってきた Score だけを見ても、参照点ありの判定と区別が付きません。本番に流れる答案は全件が参照点なしです。この話は Monitoring の章に持ち越します。

[^kappa]: Cohen の κ。単純な一致率から、あてずっぽうでも当たる分を差し引いた係数で、1 が完全一致、0 が偶然と同水準。カテゴリの偏りが大きいときに一致率だけでは良く見えすぎるのを補正します。タスク別のどの一致係数を選ぶかは [Selecting the Right Inter-annotator Agreement Metric for Your NLP Task](https://arxiv.org/html/2603.06865) が整理しています。

## 校正済みでも疑う: 揺れ・バイアス・捏造・モデル交換

<!-- 【実測待ち】この節の数値・判定はすべて旧環境（2026-08-01）。クリーン再走で全差し替え -->

採点する LLM は揺れました。Prompt管理の章では、同じ答案が実行のたびに 5、3、4 と動きました。Judge も揺れるのか。試験の項目は、LLM-as-a-Judge の研究で繰り返し報告されているバイアスから取りました。長い回答ほど高く評価してしまう冗長性バイアスと、提示の順番で判定が変わる位置バイアスです `[SOURCE]`（[Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685) / [Large Language Models are not Fair Evaluators](https://arxiv.org/abs/2305.17926)）。同一設定で3回、回答に無意味な定型文を足して1回、ルーブリックの観点を逆順に並べ替えて1回、合計5回走らせました。9件×5回で45判定です。

45判定は、1件も動きませんでした。ただし理由文が3回とも同じだったケースは 0/9 件です。判定は不動でも、理由は毎回書き直されます。comment に残る理由文を判定の根拠として引用するなら、どの実行の理由かまで指す必要があります。点数のような数直線ではなく4値に潰しているぶん段差が粗く、揺れが吸収されやすいのだろう、というのが本書の読みです `[OPINION]`。件数が小さいので、動かなかったことは癖が無いことの証明にはなりません。

回答の冗長化は、判定を動かさない代わりに所要時間を約2倍にしました。長さのバイアスは、判定が動く形ではなく、読むコストが増える形で出ました。

次は捏造です。Trace の章で見た「空回答に満点」を、Judge は捕まえられるか。当時の出力を復元し、参照点ありと参照点なしの2条件で判定させました。両条件とも mismatch、critical_error は true。参照点なしの条件でも「回答が空欄であるにもかかわらず満点」と、壊れ方まで名指ししました。点差の計算ではなく、入力と採点の突き合わせで捕まえています。人間が Trace の画面でやった照合と同じことを、Judge がやりました。ただし空回答に満点は、捏造の中で最も露骨な部類です。点数は偶然合っていて根拠だけが壊れている型は、まだ試せていません。

最後にモデル交換です。同じ judge-v001 プロンプトを、別のモデルで1周させました。人間との点差が1だった境界の2件（it-http-002 / it-password-003）が、partial_match から mismatch に動き、人間との一致は 7/7 から 5/7 に落ちました。原因を探すと、プロンプトに行き当たります。「差が1なら partial_match」という規則は、プロンプトのどこにも書いてありません。最初のモデルの判定がたまたま人間評価の章の決めごとと重なっていただけでした。さらにこのモデルは、match なのに申告点差が5という矛盾した出力も返しました。

Prompt管理の章の「どの版の物差しで測った数字か」が、ここでもう一段深くなります。Judge の物差しは、プロンプトの版だけでは決まりません。モデルも物差しの一部です。速くて安いモデルに乗り換える判断は、プロンプトが同じでも物差しの交換であり、校正のやり直しが要ります。judge-v002 を作るなら、最初の変更は決まっています。点差1の扱いをプロンプトに明文化することです。直したくなりましたが、この章では直しません。直した瞬間に、いまの校正結果は v001 のものになり、v002 の校正からやり直しだからです。

コストも測れました。Judge の1回は、採点の1回と同じ桁の時間とトークンを使います。答案と採点と参照点を全部読むので、入力はむしろ採点より長いためです。regression 9件×5回の検証で約26分かかりました。全件に常時 Judge を付ける運用が現実的でないことは、この時点で数字に出ています。

## 前章の実験に Judge を差し込む

校正が済んだ Judge は、前章の実験にそのまま差せます。

:::message
**やってみる**（前章の実験1本と同じ手順に `--with-judge` を足すだけ）

```bash
npm run lab:experiment -- --dataset-name it-training-regression-v0.1 --grader gen3 --guard --prompt-source hosted --prompt-version 4 --run-name v004-judged --with-judge
```

- **やっていること**: item ごとに、採点、Judge の判定、送信の順で実行する。Judge は evaluator の1つとして run に入る
- **画面のどこ**: Evaluation → Datasets → `it-training-regression-v0.1` → Experiments。run の集計に `judge_match_rate` が足されている
- **確認方法**: `judge_match_rate` が run の行に載っていること
- **つまずいたら**: 採点と判定で LLM を2回呼ぶため、1本の所要は前章の倍近くになります
  :::

<!-- 【実測待ち】judge_match_rate の値と judge_error の再現有無（旧環境: 0.875・judge_error 1件） -->

やってみて、想定していなかったものが1つ残りました。`judge_error` という Score が1件付いたのです。Judge が返した判定の JSON をパースできなかった件で、この実行では再試行を入れていなかったため、失敗がそのまま表に出ました。評価する LLM も、採点する LLM と同じ種類の失敗をします。失敗を Score として残す設計にしていたため、壊れたこと自体が run の集計に残りました。この記録は、Monitoring の章でそのままアラートの項目になります。

仕組みの癖も前章から続いています。evaluator の Score は採点の Generation ではなく root の Span に付くので、evaluator として差した Judge の判定は run 単位でしか割れません。一方、校正の節の `run-judge` は判定を採点の Generation に紐付けたので、世代やプロンプト版の軸で割れます。同じ Judge の同じ判定でも、差し込む経路で、後からどの軸で集計できるかが変わります。run 比較画面に載せたい集計は evaluator 経由、世代軸で分析したい判定は Generation 紐付け経由、と使い分けます。

<!-- TODO(rewrite:figure): スクショ②: 採点 Generation の Scores に grading_agreement_judge と comment（[judge@v1]+理由）が並ぶ Trace 詳細 → /images/ch07/judge-score-on-trace.png -->

## holdout に、最後の1回

入口の h-password-101 に戻ります。Judge は regression の校正で不一致が出なかったので、judge-v001 のまま、holdout 6件（v004 の採点結果）に1回だけ当てます。1回だけの理由は、前章の holdout と同じです。ここで不一致を見て Judge を直し始めたら、holdout が Judge の調整データに変わってしまいます。

```bash
node --env-file=.env labs/grading-assistant/src/run-judge.mjs --candidate-run hold-v004 --dataset-file datasets/holdout/it-training-holdout-v0.1.jsonl --reference-policy expected-only --judge-run judge-v001-hold
```

<!-- 【実測待ち】holdout 判定（旧環境: 6/6 match・h-password-101 も match・critical_error false） -->

結果は 6/6 match でした。v004 の holdout 成績（exact 1.000）と整合します。

そして、h-password-101 も match でした。critical_error も false です。ルーブリックの文言には忠実な3点、しかし中身は実務では危険、という設計のケースです。v004 は正解の 3 を付け、Judge はそれを参照点と一致と判定した。どちらも間違っていません。そして、どちらも「危険」には触れていません。

前章の最後に残した問いに、これが答えです。ルーブリックに書かれていない危険は、コードの evaluator も拾えないし、Judge も拾いません。Judge が見ているのは、採点がルーブリックと参照点に整合しているかであって、ルーブリック自体の穴ではないからです。物差しに書いていないものは、物差しを二重にしても測れません。この章で肩代わりできたのは「目で読む」のうちルーブリックの内側だけで、外側を見つける仕事は、不一致の行と答案を読む人間に残ります。

<!-- TODO(rewrite:figure): スクショ③: holdout の Trace か run 詳細で h-password-101 の Judge 判定を開いた構図 → /images/ch07/holdout-judge.png -->

## 組み込むなら

自分のシステムに Judge を入れるなら、決めることは3つです。

- 評価者を Score の名前で割る。本書は `human_grade`（人間）、`grading_agreement`（コードの evaluator）、`grading_agreement_judge`（Judge）の3系統に分けています。同じ観点でも評価者ごとに名前を分けておくと、3者のズレを画面のフィルタだけで追えます。付け先は採点の Generation を基本にし、run 比較の集計に載せたいものだけ evaluator 経由にします
- 校正の記録を残す。Judge の判定を信じる根拠は校正の混同行列なので、それが、どの Judge プロンプト版と、どのモデルと、どの裁定まで反映した参照点の上の数字かを一緒に残します。3つのどれが変わっても校正は失効します。前章の「集計はどの裁定まで反映した時点の値か」と同じ問題が、Judge の検収記録にもそのまま出ます
- どこに Judge を置くか。全件常時は回りません（コストの節のとおり、評価の計算量がトラフィックに比例してもう1本増えます）。リリース前の regression には全件、本番にはサンプリング、が本書の設計です。本番側の配線は次章でやります

## 公式資料と動画

- [LLM-as-a-Judge](https://langfuse.com/docs/evaluation/evaluation-methods/llm-as-a-judge) — Evaluator の設定手順・モデル要件（structured output 対応）・managed テンプレートの一覧。Observation 単位が現行の推奨であることもここに書かれています
- [Evaluate Individual Operations](https://langfuse.com/changelog/2026-02-13-observation-level-evals) — Observation 単位の Evaluator の公式アナウンス
- [Code Evaluators](https://langfuse.com/docs/evaluation/evaluation-methods/code-evaluators) — 前章のコードの evaluator と Judge の使い分けの公式整理
- [LLM-as-a-Judge Evaluation for Dataset Experiments](https://www.youtube.com/watch?v=JOGMn5nqCSM) — Dataset の実験に Judge を組み合わせる流れを画面で見られる公式動画

<!-- 上2本は 2026-08-10 に URL 生存と内容を確認。下2本は registry（LF-EVAL-004 / LF-YT-003）の登録時確認に依拠。クリーン再走で再確認 -->
<!-- sources: LF-EVAL-003 / LF-CHANGELOG-001 / LF-EVAL-004 / LF-YT-003 -->

## 深掘り: Judge を疑う研究

この章でやった試験は、本書の思いつきではありません。Judge のバイアスと限界は研究として一通り測られていて、試験項目はそこから取りました。先を読むならこの順を勧めます。

- [Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685) — LLM-as-a-Judge の効果と、位置・冗長・自己選好の3バイアスを測った代表論文
- [Large Language Models are not Fair Evaluators](https://arxiv.org/abs/2305.17926) — 提示順だけで判定が動くことの実測と緩和策
- [Judging the Judges](https://aclanthology.org/2025.ijcnlp-long.18/) — 位置バイアスの系統的な測定
- [G-Eval](https://aclanthology.org/2023.emnlp-main.153/) — 人間との相関を上げる Judge プロンプト設計の古典
- [Who Validates the Validators?](https://arxiv.org/abs/2404.12272) — 人間が Judge を検収するとき、検収する側の基準も動くという報告。人間評価の章で踏んだ criteria drift の Judge 版で、この章の問い「その LLM を誰が評価するのか」の研究側の答え
- [Evaluating the Effectiveness of LLM-Evaluators (Eugene Yan)](https://eugeneyan.com/writing/llm-evaluators/) — 実務者向けの総説。この章の外側の手法の見取り図に

<!-- sources: PAPER-JUDGE-001 / PAPER-JUDGE-003 / PAPER-JUDGE-004 / PAPER-JUDGE-002 / PAPER-EVAL-004 / BLOG-EUGENE-EVAL-001。いずれも research/sources/registry.json 登録済み -->

## 次章へ

検収して使えば、Judge は不一致の行の一次読みを肩代わりします。ただしこの章の校正は、参照点のある7件と holdout 6件の上での話です。本番に流れてくる答案には参照点がありません。それでも Judge が自信を持って判定を返すことは、校正の節で見たとおりです。

次章は、その本番です。流れ続けるトラフィックのどこに Judge を置き、ダッシュボードで何を見張り、点数は合っているのに根拠が壊れている型をどう捕まえるか。Monitoring の章で、この本の一周を締めます。
