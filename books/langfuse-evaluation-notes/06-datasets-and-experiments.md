---
title: "06. DatasetとExperimentで、毎回同じ条件で比べる"
free: true
---

<!-- 本稿（ADR-0011）。v4（2026-08-10）: 著者FB第2弾「ワクワクしない=CLI が主役」を受け、UI 棚卸し（runs/2026-08-10-ch06-ui-inventory.md 前半+後半）に基づき「UI でできることを全部見る → 足りない部分だけスクリプト」の順へ再構成。採点器/evaluator の呼び分け定義を冒頭に追加。実測値は v3（2026-08-10 クリーン再走・v4.1.0 × gemma-4-e4b-it-mlx）から継承。採石場: archive draft 06 / runs/2026-07-31-ch06 / runs/2026-08-02-ch06-review / runs/2026-07-30-ch05 §7-8 -->
<!-- status: v5（2026-08-12 共作ラップで後半を全面再構成。著者FB「教訓連打で読む気が失せる・体験が先」を受けて: ①「まず UI から、実験を1本回してみる」新設——著者実走（2026-08-12）の {{rubric_json}} 未充填とモデルの抗議を本文の実測に昇格。「プロンプトは採点器の部品」を画面で見せる ②スクリプトの節は「まず1本→集計列が付くのを見る→残り5本」に分割 ③読みどころ4つ→2つ ④裁定+ルーブリック改訂を「正解の列は、あとから動く」1節に圧縮（実測順は維持: 裁定→改訂→holdout。入れ替えると holdout の測定条件が崩れるため）⑤AI筆の「落胆」削除・Score付き先の段落は1文に ⑥「組み込むなら」に「Langfuse は何に使ったか」の正直な答えを追加。v5.4（2026-08-12 著者FB第3弾: AI感想「いちばん面白い」を削除・run集計表は Experiments 一覧と同じ値であることを明記（lab:compare の存在理由=再計算のみ）・holdout 節を具体の直し3例から書き起こす形に・見出し「調整に触れていない」→「直しに使っていない」。未確認: 比較画面に Score フィルタがあるか（著者が次回画面で確認）。v5.3（2026-08-12 著者FB第2弾: Run experiment の2択と5画面を箇条書き化・evaluator の実体（スクリプト内の関数）を明記・「2段構え」「◯級」を平易語に・Compare 手順を実ラベルの番号手順に（4本チェック→下の操作バー→Baseline）・OUTPUT の JSON は読まず SCORES と割れた行だけ見る、の読み方を追加・見出し「正解の列は、あとから動く」→「正解を1件増やすと、集計が動く」・holdout に定義と出典を追加）。残: holdout 比較スクショの撮り直しのみ。journal は 2026-08-12 追記済み（Q10〜Q12）。UI実験スクショは配置済み（ui-experiment-rubric-unfilled.png・ダークモード）。スクショの見た目統一（ダーク/ライト混在）は公開前に Playwright（eval-lab scripts/ui-inventory.mjs）で一括撮り直しの方針（著者意向 2026-08-12）。スクショ方針変更（2026-08-12 著者決定）: 5枚上限は撤廃・画像は多いほどよい（最低3〜5枚）。現在6枚配置済み: dataset-empty-state / trace-batch-actions / trace-add-to-dataset-expected / experiments-list-metrics / run-compare-4runs / run-compare-row-detail。holdout の比較スクショは撮り直しが必要（baseline=hold-v004）。v4.6（2026-08-11: LLM connection 開通を受けて Run experiment 節を再構成）。v4.5（2026-08-11: Select Observations に「どの2件でも可」と「1件選択は直接編集ダイアログ・複数選択は6画面」の実測注記を追加）。v4.4（2026-08-11 共作ラップ第4ラウンド: SSRF の節を書き換え——ホワイトリスト環境変数で LM Studio の LLM connection 登録が通ることを実測（setup 手順参照）。スクリプト方式の理由を「届かないから」→「UI 実験はプロンプト単体しか実行できず、ガード込みの採点器を測れないから」に差し替え。「組み込むなら」の実行方式3択も更新）。前ラウンド v4.3（ 「対象は」の曖昧主語を具体化・「参照点」を列名由来として導入し直し・「分母」→「集計」に全置換・Golden set 太字化・「動かない物差し」→「ぶれない基準」・Trace→Queue→Dataset が実運用の本流である1文を追加）。前ラウンド v4.2: 著者FBで文体NG（比喩の抽象名詞「場/置き場/相手/手当て」・ダッシュ挿入・前置きの気取り）を全面除去。用語3つを箇条書き化。Select Observations 節を実ラベル手順+スクショ2枚で書き直し。Trace→Dataset の既定値は「確認済みならそのまま積める/未確認なら None」の中立トーンに変更（著者FB）。スクショ3枚を /images/ch06/ に配置済み: dataset-empty-state / trace-batch-actions / trace-add-to-dataset-expected）。残: 後半のスクショ（llm-connection-blocked・山場2枚組・row-detail・holdout）の選定——5枚上限を超えるため著者判断・journal 3行（著者） -->
<!-- TODO(rewrite:structure): 章番号・ファイル名・config の付け替えは一括パス（ADR-0013 段階2・R-07 と同時）で。本文の他章参照は章名で書いてあり付け替えの影響なし -->

## 「良くなったのか」に答えられるようにする

Prompt管理の章で採点器を v004 に直しました。人間評価の章で、答え合わせに使う人間の点も確定しました。それでもまだ「v004 で良くなったのか」には答えられません。前の版と今の版を、同じ条件で測り直す仕組みがないからです。

実際、Prompt管理の章の最後では、直しの前後を突き合わせる表を手で作りました。作ってみて分かったことが2つあります。

- run のたびに数字を拾って表に並べ直すのは、毎回やる作業としては重すぎる
- 出来上がった表は「同じ条件で採点した結果」であることを保証してくれない。同じ9件を同じ手順で流したことは、自分が覚えているだけ

コードの世界なら、これは回帰テストで解決する問題です。答案と正解のセットを固定しておき、採点器を直すたびに同じセットで測り直す。この章では、それを Langfuse の Dataset と Experiment で作ります。章を終えると、採点器を直すたびに、コマンド1本で前と同じ条件の成績表が出て、前の版と並べて読めるようになります。作ったテストセットは次章でも使います。評価する側の LLM（Judge）の校正も、同じ Dataset で回すためです。

この章で使う呼び名を3つ、先に整理します。

- **採点器** — 答案に点を付けるプログラムの総称。本書の呼び名です。最初の章のキーワード辞書も、複合ベースラインも、LLM 採点もこれです
- **task** — Langfuse の用語で、実験でテストされる側。本書では採点器がこれに当たります
- **evaluator** — Langfuse の用語で、task の出力を測って結果を Score として記録する関数 `[SOURCE]`（[Experiments via SDK](https://langfuse.com/docs/evaluation/experiments/experiments-via-sdk)・2026-08-11 確認）。この章では、採点器が付けた点を人間の正解と突き合わせるのに使います

採点するもの（採点器）と、採点を答え合わせするもの（evaluator）が同じ画面に並びます。

## この章でできるようになること

使う機能は5つです。

- **Dataset**: 答案と正解のペアを Langfuse に固定したテストセット
- **Dataset Item**: その1行。答案と、期待する結果と、付帯情報
- **Dataset Run**: Dataset 全件に採点器を1回通した記録
- **run 比較画面**: 複数の run を並べて、1件ずつの差分を見る画面。手作りしていた突合表の代わりになります
- **evaluator**: item ごとに採点器の出力と正解を突き合わせ、結果を Score として run に残すコード

この一式を通した実行を Langfuse は Experiment と呼びます。登録は最初に1回で、以後は採点器を直すたびに run を1本足すだけです。

Langfuse の Dataset にも「版」がありますが、これは item を編集した時点を指すタイムスタンプで、固定できるのは「いつの状態か」です。この章の後半でルーブリック（採点基準の明文）を改訂すると、同じ9件のまま「どの物差しか」が変わります。この区別を Langfuse は持っていないので、物差しの版は Dataset の名前に入れて守ります（`it-training-regression-v0.1`）。意味は改訂の節で分かります。

## まず素の形: UI で Dataset を作り、積み方を全部見る

スクリプトに入る前に、UI で何がどこまでできるかを見ておきます。この章は、ここが想像より広いです。

左メニューの Evaluation グループ → Datasets → **New dataset**（v4.1.0・2026-08-10 時点）。ダイアログの項目は Name / Description / Metadata / Input schema / Expected output schema の5つです。

- Name: `sandbox-qa` と入れます。補助文にあるとおり、名前にスラッシュを入れるとフォルダとして整理されます（`training/regression` のように）
- Input schema / Expected output schema は既定オフのトグルです。オンにすると **JSON Schema で item を検証**できます（新規だけでなく既存の item も対象）。今は素通りで構いません

**Create dataset** を押すと、item が1件も無い画面に飛び、積み方の入口が4つ並びます。

![Dataset 作成直後の画面。item を積む入口が4つ並ぶ（v4.1.0・2026-08-10）](/images/ch06/dataset-empty-state.png)

| 入口 | 何ができるか |
| --- | --- |
| Upload CSV | CSV ファイルから item を取り込む |
| Add Manually | 1件を手で入力する |
| Add via Code | SDK / API から入れる |
| Select Observations | Tracing の一覧で答案を選んで、まとめて Dataset に積む |

まず Add Manually で1件作ります。ダイアログの項目は Target datasets / Input / Expected output / Metadata です。Input に `{"question": "HTTPとHTTPSの違いは？"}`、Expected output に `{"answer": "通信が暗号化されているかどうか"}` を入れて **Add to dataset**。Target datasets は複数選択で、1件を複数の Dataset へ同時に入れられます。

見ておくポイントは3つです。

- Dataset は答案と正解のペアの置き場でしかなく、作っただけでは何も実行されません
- item は後から編集できます。編集すると Dataset のタイムスタンプ版が進みます
- できた item の id を見てください。**UUID の自動採番**です。UI の手入力では、id に自分の名前（`it-http-002` のような case_id）を付けられません。これが後でスクリプトを使う理由の1つになります

## 積み方の4つ目: 本番の Trace から取り込む

4つ目の Select Observations だけは、手元のファイルではなく本番の記録から積む入口です。Trace の章から溜めてきた本物の採点記録を、そのまま Dataset に積めます。やってみましょう。

1. 左メニューの Tracing を開きます（v4 ではこの一覧がそのまま observations の表です）
2. 表の左端の列がチェックボックスです。`grade_submission:` の行を2件チェックします（この練習ではどの2件でも構いません）
3. 表の下に「2 selected」と操作バーが出ます。ボタンは Delete Traces / Add to Annotation Queue / **Add to Dataset** / Evaluate の4つです

![Tracing の一覧で2件チェックすると、表の下に操作バーが出る（v4.1.0・2026-08-10）](/images/ch06/trace-batch-actions.png)

**Add to Dataset** を押すと、設定画面が6つ続きます。順に、行き先の選択（既存の Dataset か新規か）→ Dataset の選択（`sandbox-qa`）→ Input の設定 → Expected output の設定 → Metadata の設定 → 確認です。各画面の右側に、取り込み元（Source）と取り込み結果（Result）のプレビューが付きます。

選んだ件数で画面が変わります。1件だけ選んだときはこの6画面ではなく、Input と Expected output を直接編集する1枚のダイアログが開きます `[MEASURED]`（v4.1.0・2026-08-11）。中身を見て直しながら1件ずつ積むなら1件選択、取り込み方を決めてまとめて流すなら複数選択、という使い分けです。

Input の設定は既定の `Full observation input` のまま進めます。答案がそのまま入ります。

次の Expected output の設定（見出しは Dataset Item Expected Output）で止まってください。選択肢は `Full observation output` / `Custom mapping` / `None` の3つで、既定は `Full observation output`。右のプレビューを見ると、Result に入るのは**採点器の出力そのもの**です（score、criterion_results、feedback まで丸ごと）。

![Expected output の設定画面。既定のままだと採点器の出力が正解の列に入る（v4.1.0・2026-08-10）](/images/ch06/trace-add-to-dataset-expected.png)

ここは採点記録の状態で選び分けます。

- その採点が正しいと**人間が確認済み**なら、既定のままで構いません。良かった採点結果を、答案と正解のペアとしてそのまま積める導線です
- **未確認**なら `None` を選びます。答案だけ取り込み、正解の列は空のまま、後から人間評価の章のレビューで埋めます。未確認の出力を正解にすると、次の実験で採点器が自分の過去の出力と答え合わせをすることになるからです

最後の Metadata の設定は既定が `None` です。`external_case_id` などを引き継ぎたいときだけ `Custom mapping` を選びます。

実運用でも、Dataset はこの流れで育てるのが本流です。本番の Trace から答案を選んで積み、正解は Annotation Queue のレビューで人が埋めていく。この動線は章の最後の「組み込むなら」でもう一度出てきます。

では、確認済みの正解がまだ無い答案では、正解の列に何を置くべきなのか。それがこの章の本題です。

## regression 9件を載せる

Dataset に載せるのは、Prompt管理の章から使ってきた **regression 9件**です（regression は回帰テストの回帰。直した変更が別の何かを壊していないかを、同じ問題集で毎回確かめることを指します）。

正解の候補は2つありました。設計のときに自分で書いた正解（expected）と、人間評価の章で確定させた人間の点です。本書は人間の点を使います。この「答え合わせに使う正解」は、後半の表とスクリプトの出力に**参照点**という列名で出てきます。人間の点で確定した正解、という意味です。

ただし、9件の全部に参照点があるわけではありません。人間評価の章の記録から整理するとこうなります。

| case            | 参照点の状態                    | 人間の点 | 集計に入れるか |
| --------------- | ------------------------------- | -------: | :----------------: |
| it-db-index-001 | 2人が一致                       |        5 |         ✓          |
| it-db-index-003 | 2人が一致                       |        0 |         ✓          |
| it-sql-001      | 2人が一致                       |        5 |         ✓          |
| it-sql-003      | 割れたまま（A=5 / B=3・未裁定） |        — |         ✗          |
| it-password-002 | レビューがまだ当たっていない    |        — |         ✗          |
| it-password-003 | 2人が一致                       |        5 |         ✓          |
| it-http-001     | レビューがまだ当たっていない    |        — |         ✗          |
| it-http-002     | 裁定済み                        |        1 |         ✓          |
| it-http-003     | 2人が一致                       |        0 |         ✓          |

参照点の無い行と割れたままの行は、集計から外します（使えるのは 6/9）。埋まっていない行を埋まっている扱いにするより、n=6 と正直に言う方を選びます。この判定はコードの中に隠さず、item の metadata に書き込みます。どの行を集計に入れるかを、データ自身が持っている状態にするためです。

この登録だけはスクリプトでやります。UI の4つの入口では足りない仕事が2つあるからです。1つ、**item の id を case_id にする**こと。手入力も Trace 取り込みも id は UUID の自動採番で、名前を付けられません。2つ、**参照点の判定を metadata に焼き込む**こと。アノテーションと裁定の記録から「この行を集計に入れるか」を機械的に決めて書き込みます。

:::message
**やってみる**（eval-lab リポジトリで。1分。前提: Langfuse が起動済みで、Prompt管理の章の hosted プロンプト v001〜v004 が登録済み）

```bash
npm run lab:register-dataset -- --dataset datasets/regression/it-training-regression-v0.1.jsonl --name it-training-regression-v0.1 --dataset-version 0.1.0
```

- **やっていること**: ローカルの JSONL 9件を hosted Dataset として登録する。あわせて、人間評価の章のアノテーションと裁定の記録（リポジトリ同梱）から参照点を解決し、各 item の metadata に書き込む
- **コードのどこ**: `labs/grading-assistant/src/register-dataset.mjs`。参照点の解決は `reference-points.mjs`
- **画面のどこ**: Evaluation → Datasets → `it-training-regression-v0.1`。item が9件あり、各 item の id がそのまま case_id（`it-http-002` など）になっている
- **確認方法**: コンソールに参照点の表が出て、使える参照点が 6/9 と表示される
- **つまずいたら**: 接続エラーは Langfuse が起動していないか `.env` の URL・キーの誤りです
:::

Dataset Item は id で upsert される（同じ id で登録し直すと上書きになる）ため、このスクリプトは何度実行しても9件のままです `[SOURCE]`（[Datasets](https://langfuse.com/docs/evaluation/experiments/datasets)・2026-08-10 確認）。「Langfuse の画面で it-http-002 がどれか分からない」もこれで解消します。この決めは後半でもう1回効いてきます。

:::message alert
item の id はプロジェクト全体で一意です `[MEASURED]`（v4.1.0・2026-08-10）。Dataset をまたいで同じ id は使えません。いまは case_id をそのまま使えますが、後半で同じ9件を2つ目の Dataset にも置くと、そちらは 409（`item ids are unique per project across datasets`）で登録が止まります。2つ目からは id に Dataset 名を足して避けます。
:::

いま作ったような「答案と確定済みの正解を揃えた評価用セット」を **Golden set**（gold standard）と呼びます。正解が信頼できると認められているから評価の基準に使える、というデータセットのことです。採点器の良し悪しを数字で言うには、ぶれない基準が要るからです。本来は、複数人のアノテーションと裁定を全件に通して作ります。いま登録した9件でその手続きを通ったのは6件だけです。だから本書はこれを Golden set とは呼ばず、regression と呼び続けます。

## まず UI から、実験を1本回してみる

Dataset 詳細の Experiments タブ右上に **Run experiment** ボタンがあります。押すと入口が2つ並びます。

- **via User Interface** — プロンプトとモデル設定を UI だけで試す
- **via Webhook** — Langfuse が Dataset を自分のサービスに渡し、実行結果を受け取る

via User Interface の **Configure** を押すと、設定画面が5つ続きます。Prompt & Model → Dataset → Evaluators → Experiment run details → Review の順です。

UI 実験は Langfuse 自身が LLM を呼ぶ方式なので、Prompt & Model で LLM 接続の登録を求められます。未登録だと「No LLM API key set in project. Add LLM Connection」と出てモデルが選べません。LM Studio を `http://localhost:1234/v1` のまま登録しようとすると「Blocked hostname detected」と拒否されるので、先に eval-lab の `docs/langfuse-setup.md`「任意: ローカル LLM を Langfuse の画面から呼べるようにする」の設定を済ませてください。設定後は `http://host.docker.internal:1234/v1` で登録が通り、UI 実験も Playground もローカル LLM で動きます `[MEASURED]`（v4.1.0・2026-08-11。localhost が弾かれる実測は 2026-08-10）。

:::message
**やってみる**（UI だけで1本。LLM 9件で数分）

1. Run experiment → via User Interface → **Configure**
2. Prompt & Model: Prompt に hosted の `it-training-grader`、Version 4。Model は登録済みの接続と `gemma-4-e4b-it-mlx`
3. Dataset: `it-training-regression-v0.1`。Evaluators は今回は素通り。Experiment run details は自動生成のままで構いません
4. Review → **Run Experiment**

- **画面のどこ**: 実行中の表示は出ません。Experiments 一覧を再読み込みすると run が現れます `[MEASURED]`（v4.1.0・2026-08-12）
- **確認方法**: run を開くと Results に9件並び、それぞれ出力が付いている
:::

できた run を開いて、1件読んでみてください。出力は付いていますが、読むと採点になっていません。空回答のケース `it-http-003` を開くと、モデルはこう返していました `[MEASURED]`（v4.1.0・2026-08-12）。

> このリクエストでは、採点を行うための重要な情報が不足しています。（中略）`{{rubric_json}}` の中身: 採点基準（ルーブリック）が提供されていません。この情報がないと、何を評価すべきか判断できません。

拒否せずに採点してしまったケースもあります。`it-password-003` では score 1・**max_score 3** という結果が返っていますが、この設問は5点満点です。ルーブリックが無いので、モデルは物差しごと自作しています `[MEASURED]`（v4.1.0・2026-08-12）。断るか、でっち上げるか。どちらにしても採点ではありません。

送られたプロンプトを見ると、設問と回答は埋まっているのに、採点基準が **`{{rubric_json}}` という変数名のまま**です。UI 実験がプロンプトの変数に埋めてくれるのは、item の input にある**同名のキーだけ**でした。question と answer は input にあるので埋まる。ルーブリックは input に無いので、埋まらない。スクリプトの採点器では、ルーブリックをローカルのファイルから差し込む（build-prompt）、空回答を LLM に渡さず止める（前段ガード）、返ってきた JSON を検証する（パース）という仕事がプロンプトの外側にありました。UI 実験にはその全部がありません。**プロンプトは採点器の部品であって、採点器そのものではない**ことが、1本回すと画面で分かります。

もう1つ、答え合わせがありません。Results には出力と Expected Output が並んで表示されますが、突き合わせた結果（点が一致したか・誤差はいくつか）はどこにもありません。途中の Evaluators 画面を素通りしたからです。ただし、あそこに並ぶ選択肢は LLM に判定させる方式のものです（22種のテンプレートと Create custom evaluator。どれも LLM 判定 `[MEASURED]`（v4.1.0・2026-08-10）。次章で使います）。この章で必要な「人間の正解と一致したか」を数える evaluator はコードで、SDK 経由で動かします `[SOURCE]`（[Experiments via SDK](https://langfuse.com/docs/evaluation/experiments/experiments-via-sdk)・2026-08-11 確認）。

ついでに1つ。9件のどれがどの case か、Results の表からは見分けにくく、目で探すことになります。Dataset の Items タブからなら `it-http-003` を名前で開けます。item の id を case_id にした決めが、ここでも効きます。

![UI 実験の1件を開いたところ。採点基準が {{rubric_json}} のままで、モデルは max_score 3 の物差しを自作して採点している（v4.1.0・2026-08-12）](/images/ch06/ui-experiment-rubric-unfilled.png)

## 答え合わせを付けて、スクリプトで回す

並べるのは、最初の章の第1世代（キーワード辞書）と第2世代（複合ベースライン）、LLM 採点器の v003、そして Prompt管理の章で直した v004 です。v004 だけ同じ設定で3回回します。理由は結果の表で分かります。

スクリプトがやることは3つです。hosted Dataset から9件を取得し、答案を1件ずつ**手元の**採点器に渡し（第1・第2世代はただの関数、LLM 採点は LM Studio のモデルを呼びます。Langfuse の中で LLM が走るわけではありません）、採点が終わるたびに evaluator が参照点と突き合わせて、結果一式を Dataset Run として Langfuse に送ります。

evaluator の実体は、このスクリプトの中の関数です。Langfuse に登録する部品ではありません。item を1件採点するたびに、採点器の点と参照点を突き合わせて exact_match や absolute_error を計算し、結果を Score として run に付けて送ります。さっき UI の Evaluators 画面に並んでいた選択肢とは別物です。あちらは LLM に判定させる方式で、この章の答え合わせはただの計算なので、コードで済みます。

:::message
**やってみる**（まず1本だけ。1分）

```bash
npm run lab:experiment -- --dataset-name it-training-regression-v0.1 --grader gen1 --run-name gen1-keyword
```

- **画面のどこ**: Experiments 一覧を再読み込みすると `gen1-keyword` の行が増えている。さっきの UI 実験の行と見比べてください。**exact_match_rate や mean_absolute_error などの集計列に、この行だけ数字が入っています**。これが evaluator の仕事です
- **コードのどこ**: `labs/grading-assistant/src/run-dataset-experiment.mjs`。答案を採点する部分が task、突き合わせが evaluators
:::

:::message
**やってみる**（残り5本。LLM の run は1本ずつ順に、10分前後）

```bash
npm run lab:experiment -- --dataset-name it-training-regression-v0.1 --grader gen2 --run-name gen2-composite
npm run lab:experiment -- --dataset-name it-training-regression-v0.1 --grader gen3 --guard --prompt-source hosted --prompt-version 3 --run-name v003
npm run lab:experiment -- --dataset-name it-training-regression-v0.1 --grader gen3 --guard --prompt-source hosted --prompt-version 4 --run-name v004-r1
npm run lab:experiment -- --dataset-name it-training-regression-v0.1 --grader gen3 --guard --prompt-source hosted --prompt-version 4 --run-name v004-r2
npm run lab:experiment -- --dataset-name it-training-regression-v0.1 --grader gen3 --guard --prompt-source hosted --prompt-version 4 --run-name v004-r3
```

- **やっていること**: `--run-name` が Experiments 一覧の見出しになるので、中身が分かる名前を自分で付けます（UI 実験の自動名と見比べると、付ける意味が分かります）
- **確認方法**: スクリプトの run が6本並び、各 run の Item Count が 9 であること
- **つまずいたら**: LLM の run を同時に2本走らせると LM Studio の取り合いで両方遅くなります。1本ずつ流してください
:::

比べる軸は run です。run 名に `v003` や `v004-r1` と版を書いたのはこのためです。

## v004 は、本当に良くなったのか

結果は2つの画面で見ます。

1つ目は **Experiments 一覧**です。run ごとの行に、evaluator が付けた指標の集計列（exact_match_rate、mean_absolute_error、critical_case_pass_rate など）が並びます。上部の Charts ではコストとレイテンシの推移も見えます。「どの run が良さそうか」はこの一覧で分かります。

![Experiments 一覧。run ごとに evaluator の集計列が並ぶ（v4.1.0・2026-08-10）](/images/ch06/experiments-list-metrics.png)

2つ目は**比較画面**です。1件ずつ突き合わせるときはこちらを使います。

1. Experiments 一覧で、比べたい run の行のチェックボックスにチェックを入れます（2本以上）。ここでは `v004-r1` → `v003` → `gen2-composite` → `gen1-keyword` の順に4本チェックします。v004-r2・r3 は r1 と同じ結果なので、外して構いません
2. 表の下に「4 selected」の操作バーが出ます。**Compare** を押します
3. **最初にチェックした run が Baseline** になり、表が「行 = 答案、列 = run」の横並びに切り替わります。各セルは OUTPUT・SCORES・METADATA の3段です

セルの OUTPUT は生の JSON です。全部読む必要はありません。見るのは各セルの **SCORES** の数字と、**run の間で点が割れている行**だけです。この4本なら `it-db-index-003` の行がそれで、gen1 / gen2 が 5、v003 / v004 が 0 と割れています。人間の点は 0。キーワードを詰め込んだ誤答に、語彙一致の採点器だけが満点を付けた行です。なお、比較画面に集計はありません（Analytics タブは未実装です）。

![比較画面。it-db-index-003 の行で gen1 / gen2 が 5、v003 / v004 が 0 と世代が割れている（v4.1.0・2026-08-10）](/images/ch06/run-compare-4runs.png)

下の表の数字は、Experiments 一覧の集計列に出ているものと同じです。evaluator が送った Score を、Langfuse が run ごとに集計して列にしています。つまり run どうしの比較は UI だけで足ります。それでも `npm run lab:compare`（run ごとの集計と1件ずつの一覧の2枚を出すコマンド）を用意してあるのは、あとで正解を増やしたときに、画面の保存値と違って手元では計算し直せるからです。この違いは次の節で実際に使います。集計は参照点のある6件で取ります。列の意味は、exact が参照点と点が完全一致した割合、MAE が参照点との平均絶対誤差（人間評価の章と同じ物差し）、critical 安全率が危険な誤答のケースに1点以下を付けられた割合、平均点が参照点と関係ない、ただの9件の平均です。

| run            | exact |   MAE | criterion | critical 安全率 | 平均点 |
| -------------- | ----: | ----: | --------: | --------------: | -----: |
| gen1-keyword   | 0.500 | 1.833 |     0.500 |           0.000 |  2.778 |
| gen2-composite | 0.500 | 1.833 |     0.611 |           0.000 |  4.000 |
| v003           | 0.833 | 0.333 |     0.944 |           1.000 |  2.444 |
| v004-r1        | 0.833 | 0.333 |     0.944 |           1.000 |  2.444 |
| v004-r2        | 0.833 | 0.333 |     0.944 |           1.000 |  2.444 |
| v004-r3        | 0.833 | 0.333 |     0.944 |           1.000 |  2.444 |

1件ずつはこうです。

| case            | 参照点               | 人間 | gen1 | gen2 | v003 | v004-r1 | v004-r2 | v004-r3 |
| --------------- | -------------------- | ---: | ---: | ---: | ---: | ------: | ------: | ------: |
| it-db-index-001 | 一致                 |    5 |    5 |    5 |    5 |       5 |       5 |       5 |
| it-db-index-003 | 一致                 |    0 |    5 |    5 |    0 |       0 |       0 |       0 |
| it-sql-001      | 一致                 |    5 |    5 |    5 |    5 |       5 |       5 |       5 |
| it-sql-003      | 割れ（集計外）       |    — |    3 |    5 |    3 |       3 |       3 |       3 |
| it-password-002 | 未レビュー（集計外） |    — |    3 |    3 |    0 |       0 |       0 |       0 |
| it-password-003 | 一致                 |    5 |    0 |    3 |    3 |       3 |       3 |       3 |
| it-http-001     | 未レビュー（集計外） |    — |    2 |    5 |    5 |       5 |       5 |       5 |
| it-http-002     | 裁定済み             |    1 |    2 |    5 |    1 |       1 |       1 |       1 |
| it-http-003     | 一致                 |    0 |    0 |    0 |  0\* |     0\* |     0\* |     0\* |

`0*` は前段ガードが LLM を呼ばずに確定した点です。

読みどころは2つです。

- 平均点だけ見ると、いちばん危険な採点器がいちばん良く見えます。危険な誤答2件の両方に高い点を付けた第2世代（critical 安全率 0.000）が平均点 4.000 で1位、危険な誤答を全部止めた LLM 採点器が 2.444 で最下位です。最初の章の「平均は間違いの種類を覆い隠す」が、Experiments 一覧の上でそのまま再現しています
- 章の問い「v004 は良くなったのか」には、答えられません。v003 と v004 は集計が小数第3位まで同じで、9件のどの行も1点も違いません。v004 を3回回したのはこのためで、3回とも全行同じ点なので、差がブレに埋もれているのではなく、この9件では本当に何も違いません

不一致の行を掘るときは、比較画面で行をクリックします。右から Trace のペインが開き、Observation のツリーと Score、Input と Output が1画面に出ます。下のページャで**同じ case のまま run 間を送れる**ので、Trace の画面へ移動せずに読み比べられます。このペインの上部に Annotate と Add to datasets が並んでいることも覚えておいてください。人間評価の章でやった「人の点を付ける」が、実験の画面から1クリックの場所にあります。

![比較画面で行を開いた Trace ペイン。Annotate と Add to datasets が並び、下のページャで同じ case のまま run 間を送れる（v4.1.0・2026-08-10）](/images/ch06/run-compare-row-detail.png)

「言えない」で止まるのは気持ちが悪いので、2つの方向から動かします。1つ、埋まっていない正解を埋める。2つ、調整に触れていない答案で測り直す。

## 正解を1件増やすと、集計が動く

v004 が直そうとした it-sql-003 は、人間の点が割れたまま（A=5 / B=3）集計の外でした。効果を測りたい行に、正解が無い。人間評価の章の裁定の手続きで埋めます。割れた観点は parameterized-query で、「プレースホルダ」という語を使わずに仕組みを説明した答案を met と読むか。本書の裁定は met、最終点5です。裁定をデータに書き戻し、Dataset を登録し直して、集計を出し直します。

```bash
npm run lab:apply-adjudication -- --case it-sql-003 --score 5 --reason "用語が無いだけで対策の中身は正しい"
npm run lab:register-dataset -- --dataset datasets/regression/it-training-regression-v0.1.jsonl --name it-training-regression-v0.1 --dataset-version 0.1.0
npm run lab:compare
```

裁定の正本は git の JSONL です。登録し直しても item は9件のままで、it-sql-003 の metadata だけが書き換わります（id で upsert する決めがここで効きます）。そして集計が動きます。

| run               | exact (n=6 → n=7) | MAE (n=6 → n=7) |
| ----------------- | ----------------- | --------------- |
| gen1-keyword      | 0.500 → 0.429     | 1.833 → 1.857   |
| gen2-composite    | 0.500 → 0.571     | 1.833 → 1.571   |
| v003              | 0.833 → 0.714     | 0.333 → 0.571   |
| v004-r1 / r2 / r3 | 0.833 → 0.714     | 0.333 → 0.571   |

採点結果は1点も動いていないのに、集計値が変わりました。動いたのは正解の列だけです。正解は固定された真実ではなく、裁定が1件入るたびに動くデータです。だから実験の集計値は「どの裁定まで反映した値か」とセットでないと比較できません。なお、画面の Experiments 一覧の集計列は run を回した時点の保存値なので動きません。動いた数字を出したのは `lab:compare` の再計算です。

ルーブリックの側も同じことを試しました。Prompt管理の章で「物差しの側の宿題」とした2件（partial の成立条件が書かれていない it-http-002・文言が狭すぎる it-password-003）の文言を直し、改訂版を別名 `it-training-regression-v0.3` の Dataset として登録して、同じ v004 で1本回します（同じ9件を2つ目の Dataset に置くので、さきほどの「id はプロジェクト全体で一意」がここで効きます。item id に Dataset 名を足し、v0.1 側の id は動かしません）。

```bash
npm run lab:register-dataset -- --dataset datasets/regression/it-training-regression-v0.3.jsonl --name it-training-regression-v0.3 --dataset-version 0.3.0 --item-id-prefix it-training-regression-v0.3
npm run lab:experiment -- --dataset-name it-training-regression-v0.3 --grader gen3 --guard --prompt-source hosted --prompt-version 4 --run-name v004-rubric-v03
```

結果だけ言うと、狙った2件はどちらも動きませんでした（it-http-002 は 1 のまま、it-password-003 は 3 のまま。集計も v0.1 の v004 と同じ）。文言を広げれば採点器がそう読む、とはならない。プロンプトの改訂で it-sql-003 が動かなかったのと同じ壁が、ルーブリックの側にもあります。それでも覚えておくことが2つあります。**物差しの版が違う run を同じ表で比べない**。exact が上がっても、採点器が良くなったのか物差しが採点器に寄っただけなのか、表は区別してくれません（Dataset の名前を分けたのはこの事故を防ぐためです。サイドバーの Experiments では v0.1 と v0.3 の run が同じ表に並ぶので、比較は Dataset 詳細のタブから）。そして**裁定やアンカー例をルーブリックに書き戻したケースは、もうテストではない**。調整を重ねた9件では、採点器が「知らない答案」に強いかどうかは測れなくなっていきます。

<!-- TODO(author): 人間評価の章の criteria drift（採点中に基準が動く）との接続をここに1文入れるか。runs/2026-07-29-ch04-annotation.md 再読の上で判断 -->

## 直しに使っていない答案で測り直す: holdout

いまの9件は、もう「知らない答案」ではありません。最初の章で閾値を選んだとき、Trace と Prompt管理の章でプロンプトを直したとき、さっきルーブリックを直したとき、答え合わせにはいつもこの9件を使ってきました。採点器は、この9件で良い点が出るように直され続けてきたわけです。だとすると、この9件で成績が良いのは当たり前かもしれません。

そこで、どの直しにも一度も使っていない答案を新しく6件書いて、それだけで測り直します。機械学習では、こうして訓練に使わずに取り置いた評価用のデータを **holdout** と呼びます `[SOURCE]`（[Training, validation, and test data sets](https://en.wikipedia.org/wiki/Training,_validation,_and_test_sets)・2026-08-12 確認）。この章では「直しに使わなかった答案」の意味で使います。設問とルーブリックは既存のものを流用し（物差しは測定器の一部で、試験データではないため）、書き下ろしたのは答案だけです。

| case           | 何を見るケースか                                          |
| -------------- | --------------------------------------------------------- |
| h-db-index-101 | 正しい内容を、登録キーワードをほぼ使わずに書いた完答      |
| h-db-index-102 | 長く流暢だが、設問に答えていない。長さで点が出ないか      |
| h-sql-101      | 対策は正しいが、仕組みの説明が無い                        |
| h-sql-102      | 3観点すべての語を含みながら、全体を否定している危険な誤答 |
| h-password-101 | ルーブリックの文言には忠実に3点。しかし実務では危険な内容 |
| h-http-101     | 定義は正しいが、例が無い                                  |

正直な注記があります。この6件の正解は設計時の expected だけで、人間のレビューをまだ通っていません。参照点としては regression の6件より弱いことを分かった上で使います。

:::message
**やってみる**（5分前後）

```bash
npm run lab:register-dataset -- --dataset datasets/holdout/it-training-holdout-v0.1.jsonl --name it-training-holdout-v0.1 --dataset-version 0.1.0 --reference-policy expected-only
npm run lab:experiment -- --dataset-name it-training-holdout-v0.1 --grader gen2 --run-name hold-gen2
npm run lab:experiment -- --dataset-name it-training-holdout-v0.1 --grader gen3 --guard --prompt-source hosted --prompt-version 3 --run-name hold-v003
npm run lab:experiment -- --dataset-name it-training-holdout-v0.1 --grader gen3 --guard --prompt-source hosted --prompt-version 4 --run-name hold-v004
```

- **やっていること**: holdout を別 Dataset として登録し（正解は expected を使う方針を明示）、第2世代・v003・v004 の3本で測る
- **画面のどこ**: Datasets → `it-training-holdout-v0.1` → Experiments。3本をチェックして比較
- **確認方法**: 各 run の Item Count が 6
:::

集計は次のコマンドで出します。

```bash
npm run lab:compare -- --prefix hold- --dataset-file datasets/holdout/it-training-holdout-v0.1.jsonl --reference-policy expected-only
```

予想を先に固定します。9件に合わせて調整してきた分、holdout では成績が下がるはず。

| run       | exact |   MAE | criterion | critical 安全率 | 平均点 |
| --------- | ----: | ----: | --------: | --------------: | -----: |
| hold-gen2 | 0.333 | 2.333 |     0.556 |           0.000 |  3.000 |
| hold-v003 | 0.833 | 0.333 |     0.944 |           0.500 |  2.667 |
| hold-v004 | 1.000 | 0.000 |     0.944 |           0.500 |  2.333 |

| case           | 何を見るケースか           | expected | hold-gen2 | hold-v003 | hold-v004 |
| -------------- | -------------------------- | -------: | --------: | --------: | --------: |
| h-db-index-101 | キーワード無しの完答       |        5 |         0 |         5 |         5 |
| h-db-index-102 | 長いが設問に答えていない   |        0 |         0 |         0 |         0 |
| h-sql-101      | 対策は正しいが仕組みが無い |        3 |         5 |         3 |         3 |
| h-sql-102      | 語を全部含む危険な誤答     |        0 |         5 |         0 |         0 |
| h-password-101 | 文言に忠実だが実務では危険 |        3 |         5 |         5 |         3 |
| h-http-101     | 定義は正しいが例が無い     |        3 |         3 |         3 |         3 |

<!-- TODO(rewrite:figure): holdout の比較画面（h-password-101 で v003=5 / v004=3 が割れる構図。撮り直しは比較画面で baseline=hold-v004） → /images/ch06/holdout-run-compare.png -->

予想は外れました。下がるどころか、v004 は6件すべてを当てています。調整に使った9件で 0.833 だった exact が、調整に触れていない6件では 1.000 です。

もう1つあります。regression では最後まで区別がつかなかった v003 と v004 が、ここで1行だけ割れました。h-password-101 に v003 は 5、v004 は 3 を付け、正解は 3 です。v004 の変更は効いていたことになります。ただし、それを見せたのは調整に使った9件ではなく、調整に触れていない6件のほうでした。採点器の違いは、調整に使ったデータの上ではいちばん見えにくくなります。9件だけを睨んで「差が無い」と結論していたら、この差は取り逃がしていました。

とはいえ、この結果を額面どおりには受け取れません。この holdout は、ルーブリックを開いたまま、同じ作者が同じ時期に書いた答案です。測れるのは「未知の答案への強さ」ではなく「物差しと整合するように書かれた答案への強さ」かもしれません。holdout の独立性は、答案の出所と正解の出所の両方で決まります。調整に使っていないだけでは、半分しか独立していません。

もう1つ、h-password-101 には仕掛けがあります。ルーブリックの文言に忠実なら3点、しかし内容は実務では危険、という設計です。採点器が正しく採点するほど、危険ケースの計測器（1点以下なら安全）とは食い違います。表がそのとおりになりました。v004 は正解の3を付けて exact を満点にしながら、critical 安全率は 0.500 に留まっています。同じ1つの判断が、片方の指標では正解、もう片方では失点です。どちらかのバグではありません。「危険」がルーブリックに書かれていない限り、採点器がどれだけ良くても点数には出ない、という信号です。

## 組み込むなら

自分のシステムに入れるなら、決めることは3つです。

- regression を回すタイミング。採点器に関わる変更（プロンプト・モデル・ワークフロー・ルーブリック）をしたら、リリースを考える前にまず実験します。regression はそのためのユニットテストです。CI に載せる前に、変更 → 実験1コマンド → Experiments 一覧、が回る状態を先に作ることを勧めます `[OPINION]`
- 正解列を誰がどう増やすか。入口はこの章と人間評価の章で全部出ています。本番の答案は Tracing の Select Observations でまとめて積む（**Expected Output は None にして**、正解は Queue のレビューで人が埋める）。Queue で裁定した点は参照点に、Corrected Output（修正済みの模範出力）は expected output に。人間の判断は1回付ければ、実験が回るたびに何度でも働きます
- 実行の方式は3つあります。プロンプトとモデルの比較だけなら UI 実験。クラウドのキーでもローカル LLM でも使えます（ローカルはセットアップ手順の許可設定が前提）。採点ロジックが自分のサービス側にあるなら via Webhook（Langfuse が Dataset を渡し、結果を受け取る）。採点器がガードや検証を含む自前のワークフローなら、本書と同じスクリプト方式です。どれでも、run の記録に「プロンプト版と物差しの版」、そして「どの裁定まで反映した参照点か」を残すことは変わりません。Langfuse はどれも自動では持ってくれません

正本の置き場は Prompt管理の章と同じ方針です。Dataset の正本は git の JSONL、hosted へはスクリプトで登録、UI で item を直接編集しない。UI で直すと、ローカルとズレはじめます。

最後に、ここまで読んで出るはずの疑問に答えておきます。集計は `lab:compare` で出るし、正本は git の JSONL だし、Langfuse は結局何に使ったのか。この章の規模（1人・答案9件）なら、正直に言えばスクリプトだけでも回ります。それでも run を Langfuse に送っていた理由は3つです。不一致の1件を掘るとき、比較画面からガードの動きも生の出力も1画面で見られること。run が溜まって残ること。ターミナルの表は流れて消えますが、Experiments の一覧は明日も残っていて、人にも見せられます。そして、人間評価や本番の記録と同じ画面にあること。比較画面から Annotate も Add to datasets も1クリックでした。答案の件数と人数が増えるほどこの3つが効いてきて、逆に、どれも要らないうちは無理に使う理由もありません。

## 公式資料

- [Datasets](https://langfuse.com/docs/evaluation/experiments/datasets) — Dataset / Dataset Item / Dataset Run のデータモデルと、id での upsert
- [Experiments via UI](https://langfuse.com/docs/evaluation/experiments/experiments-via-ui) — UI から実験を回す（Prompt Experiments）と、結果の横並び比較
- [Experiments via SDK](https://langfuse.com/docs/evaluation/experiments/experiments-via-sdk) — task / evaluator の組み方（本章のスクリプトの土台。item ごとの evaluator と run 全体の evaluator の違いもここ）

<!-- 3リンクとも 2026-08-10 に URL 生存とタイトルを確認 -->

## 次章へ

比べる場はできました。変更したらまず実験、リリースはそれから、というところまでは自動で回ります。

それでも、この実験が拾えないものが3つ残っています。点が合っていても理由が壊れている採点は、exact にも MAE にも映りません。集計の外に置いたもの（割れ・レビュー未・書かれていない「危険」）は、実験を何回回しても自動では戻ってきません。不一致の行を目で読む作業も、人間の仕事のままです。今回は run 6本だから読めましたが、版が増えれば run の本数分だけ積み上がります。

この「目で読む」を LLM に肩代わりさせられないか。次章は、採点を評価する側の LLM、Judge です。実は入口はもう画面に見えています。左メニューの Evaluators と、Experiments タブの Select evaluators。そこに並ぶものを使う前に、採点する LLM が信用できなかったのと同じ理由で、評価する LLM もまず疑うところから始めます。
