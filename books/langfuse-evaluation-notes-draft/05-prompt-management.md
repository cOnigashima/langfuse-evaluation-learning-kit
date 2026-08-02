---
title: "Promptを管理して変更を追跡する"
---

<!-- source_ids: LF-PROMPT-001, LF-PROMPT-002, LF-METRICS-002 -->
<!-- status: rough-draft v2（2026-08-01 再構成: 操作が主・記録が従＝FB-4。ルーブリック改訂パートは06章へ移送＝FB-10（素材: runs/2026-07-30-ch05-prompt-management.md §7-8）。実測の根拠: 同 runs + runs/2026-08-01-ch05-author-fb-hands-on.md。author-rewrite 待ち） -->

:::message
この章は下書き（rough-draft）です。実測は 2026-07-30〜08-01 に自前ホスト Langfuse v3.224.1 OSS で行いました。
:::

## この章で解く問題

前の章で、人間の参照点ができました。やっと、直しに行けます。

ところで、いま動いている採点プロンプトを書き換えるところを想像してください。手が止まりませんか。直したつもりが、別のケースを壊すかもしれない。壊れたと気づいたとき、すぐ元に戻せるのか。そもそも1週間後、どこをどう変えたか覚えているのか。

<!-- TODO(author): この「怖さ」の言葉が自分の実感と合っているか確認。自分の言葉に置き換える -->

この章は、その怖さを器で消しにいきます。プロンプトの変更には、コードのデプロイとは別の、もっと軽くて安全な出し入れがあります——**version** と **label** という2つの仕組みです。リリースは「production というラベルを貼る」1操作。切り戻しも1操作。コードにもコマンドにも触れません。本当にそうなのかを、この章では自分の手で確かめます。

そしてもうひとつ。軽く出し入れできるようになると、副産物として「**何をしたかが器に残る**」ようになります。いまの状態では逆です——手元の `prompts/grading/` には v001〜v003 の3版があり、03章の実測でそれぞれ違う挙動を確認したのに、どの版がどの採点をしたのかは、Langfuse のどこにも書かれていません。この「残っていない」の実物は、この章の実測の中で見に行きます。

<!-- TODO(author): So What の言い回しは著者の言葉に置き換える -->

### この章でやること（先に全体像）

操作を先に、具体的に並べておきます。

1. **UI で普通にプロンプトを1本作ってみる**——作る、保存するたびに version が増える、label を貼る、という素の形をまず見る
2. 手元の採点プロンプト v001〜v003 を**スクリプトで登録**し、`production` label を version 3 に貼る
3. 実行側を「ファイルを読む」から「**`production` を実行時に取得する**」へ切り替える
4. 修正版 **v004 を作って登録し、label を 4 へ付け替える——これがリリース**。戻すのも label 1操作
5. その間の採点が「どの版で採点したか」付きで記録されていくのを、Trace と集計画面で確かめる

## ケース

採点アプリの system prompt を v001 → v002 → v003 と変えてきました（`prompts/grading/` に履歴あり）。03章から持ち越した痛みが2つあります。

1. **空回答に満点**（`it-http-003`）。3回に1回、LLM が受講者の回答を作文して満点を付けた。この失敗は前段ガードで防げる——「この失敗は防げるが、次の未知の失敗は事前にコード化できない」の実装をここで回収します
2. **誤採点の型がいくつか残っている**。プロンプトで直る型と、直らない型が混ざっています

直すたびに **regression 9件**——直しの前後で毎回流す、同じ9件の固定テストセット——を流し、04章の参照点と突き合わせます。**調整で見るのは regression 9件だけで、holdout（最後の評価まで取っておく別枠のデータ）には触れません**。06章で「調整に使ったデータで評価してはいけない」を教材にするため、ここで焼かないのです。

## まず触る: Prompt Management の素の形

**前提**: 自前ホスト Langfuse（`docker compose`・`http://localhost:48721`・v3.224.1 で確認）と LM Studio（`google/gemma-4-26b-a4b-qat`）が起動していて、`.env` に接続情報があること。前章から引き継ぐのは、04章の参照点（round-001 + 裁定）が regression データセットに焼き込まれている、という状態です。通しでやると採点 run の待ち時間込みで1時間弱かかります。

### 素の使い方: UI で1本作ってみる

本書の流儀に入る前に、Prompt Management の素の形を見ておきます。特別なことは何もありません。左メニューの Prompts → **New prompt** で、次をそのまま入れてみてください（v3.224.1・2026-08-01 時点）。

- **Name**: `sandbox-hello`
- **Prompt**: `あなたはIT研修の講師です。受講者からの質問に3行以内で答えてください。`

**Create prompt を押すと version 1 ができて、その詳細画面に飛びます。** 本文を編集してもう一度保存すると version 2 が増え、version 1 はそのまま残ります——**保存のたびに版が積み上がっていく**、これがバージョニングの正体です。

見ておくポイントが2つあります。

- **保存しただけでは `production` は付きません。** label は自分で付けるものです。自動で動くのは `latest` だけ——この違いは後で効いてきます
- 詳細画面からは **Playground**（その場で試す）・**Run experiment**・**Add comment** にも進めます。Experiment は次章で使うので、ここでは場所だけ覚えておけば十分です

コードから使うときは、SDK で「この名前の、この label の版をくれ」と頼みます——**Use Prompt** タブに接続コードの実物が表示されます。この画面には config など他の設定もありますが、本書では使うときに説明します。

つまり「作る・版が増える・label を貼る・コードから label で取る」の4つが全部です。ここから先は、これを自分の採点器でやっていきます——ただし UI ではなくスクリプト経由で（理由は「著者の判断」で）。

<!-- TODO(author): スクショ候補④: sandbox-hello の詳細画面（version と label・Playground/Use Prompt タブが見える構図）。撮ったら images/ch05/prompt-new-ui.png へ。規約は3〜5枚なので入る -->
<!-- TODO(author): sandbox-hello を含む練習データの初期化（消すか残すか）はあとで判断 -->

### 土台: 版を登録して、label を貼る

自分の採点プロンプトに戻ります。ローカルにしかない v001〜v003 を Langfuse の Prompt Management に登録します。同名の Prompt（`it-training-grader`）へ作成すると version 1, 2, 3 と番号が上がっていきます `[SOURCE]`（`LF-PROMPT-001`）。登録は UI からもできますが、本書では登録スクリプト経由に統一します——**hosted と git の本文が一致していることを、登録のたびに機械で突き合わせる**ためです（理由の全体は「著者の判断」で）。

:::message
**やってみる**（登録は run のたびではなく、版を増やしたときに1回）

```
npm run lab:register-prompts             # ローカル vNNN.md を hosted へ（冪等・本文突き合わせ付き）
npm run lab:register-prompts -- --status # いま何版がどの label を持つか
```

やっていること: `prompts/grading/` の vNNN.md を順に読み、hosted の同名 Prompt に version として登録する。すでに登録済みの版は本文が一致しているかだけ確かめる（だから何度実行しても安全）
コードのどこ: `labs/grading-assistant/src/register-prompts.mjs`
画面のどこ: 左メニュー Prompts → `it-training-grader` → version 一覧と label（v3.224.1・2026-08-01 時点）
成功の判定: `--status` が hosted の版数とローカルの版数の一致、全版の本文一致を表示する
:::

登録できたら、Prompts → `it-training-grader` を UI で開いて、画面の項目を一通り見ておきます。sandbox で見た「版と label」以外に、こんなものが並んでいます（v3.224.1・2026-08-01 時点）。

- **Variables**: 本文中の `{{...}}` が、実行時に値を流し込む穴として認識されます。この採点プロンプトでは `{{rubric_json}}`——ケースごとのルーブリックが実行のたびにここから入ります
- **Config**: この版に添えられる任意の JSON（モデル名や temperature など）。載せられることは確認済みですが、**載ることと効くことは別**——効かせるのは実行側の責務です（「まだ残っている問い」で戻ります）
- **Commit message**: この版で何を変えたかのメモ。git のコミットメッセージと同じ発想です
- New version のフォームには、ほかに **Placeholder**（会話履歴のような「メッセージのまとまり」を実行時に差し込む枠）と **Add inline prompt reference**（別のプロンプトを参照して合成する仕組み）もあります。本書ではどちらも使いません
- プロンプトには **Text / Chat** の2つの型があります（Chat は System prompt などのメッセージ列として持つ型）

<!-- TODO(author): スクショ候補⑤: この詳細画面（Variables に rubric_json が見える構図）。New version フォームの構図と どちらを採るかは撮ってから判断 -->

利用側の実装も1枚だけめくっておきます。取得しているのは `labs/grading-assistant/src/run-llm-experiment.mjs` で、やっていることは「起動時に SDK で『`it-training-grader` の `production` をくれ』と1回頼む → 返ってきた本文に `{{rubric_json}}` を埋めて LLM に渡す → その Generation に取得した Prompt を紐付ける」の3つです。つまり**プロンプトは実行のたびに Langfuse から来ます**。「サーバーが落ちていたら採点も止まるのでは」という心配は正当で、SDK のクライアント側キャッシュがある程度は吸収しますが、取得に失敗したときの挙動（フォールバック）は本書では未検証です `[TODO-VERIFY]`。

version と label の区別が、この章の中心概念です。

- **version は不変の番号**。登録するたびに増え、二度と動かない
- **label は可動のポインタ**。`production` label を version 3 に付け、あとで version 4 へ付け替えられる。実行側は「version 3 をくれ」ではなく「`production` をくれ」と頼む

ひとつ罠があります。**`latest` label は Langfuse が自動で管理し、新版を登録した瞬間に黙って新版へ移ります** `[MEASURED]`。自分の運用に `latest` を使わないこと、が本書の推奨です `[OPINION]`。

実行側は label 経由の実行時取得に切り替えました。取得は 34〜39ms（ローカルホスト）で、SDK がクライアント側にキャッシュを持つため、レイテンシの心配は実測の範囲では要りません `[MEASURED]`。

## 今回使うデータ

道具の素振りはここまでにして、自分の採点器を直しにいきます。使うデータはこれです。

- `datasets/regression/it-training-regression-v0.1.jsonl`（9件）
- 参照点: `expected_output.score`（設計時の正解）と、04章の人間の点（round-001 + 裁定）。**参照点は2種類ある**ことに注意——現時点では確定分すべてで両者は一致しているが、将来ズレたとき、どちらを「参照点」と呼ぶかが問題になる
- 参照点には穴がある: 人間の点が確定しているのは9件中6件。割れたまま未裁定1件（`it-sql-003`）、参照点なし2件（`it-password-002` / `it-http-001`）。**穴は埋めずに、開けたまま回す**——突合表には「参照点なし」の行を残す
- `prompts/registry.json` と `prompts/grading/`（v001〜v003 + この章で作る v004）

## 先に立てた仮説

ここからの run で確かめたいことを、実行する前に固定しておきます。

- リリースと切り戻しは label の付け替え1操作で済み、実行側のコードには触れない
- ガードの効果は総点にはほとんど出ない（空回答は9件中1件だけ）。それでも失敗は直る
- 取得した Prompt を Generation に紐付ければ、どの版で採点したかが Trace に自動で残る

## 直しをリリースする

直しの操作は3つ——ガード、v004 のリリース、切り戻し——で、run は1回に1つしか変えません。ガードとプロンプト修正を同時に入れると、どちらが効いたか分からなくなるからです。

### 直し①: 空回答を LLM に渡さないガード

最初の直しはプロンプトではなくコードです。空回答を LLM に渡さず 0 点にするガードを、採点パイプラインの先頭に足しました。ガードの判断は Score として残します。

- 命名は `answer_nonempty`（BOOLEAN、1 = 空でない）。`guard_blocked_empty` のような名前にすると 1 が異常側になり平均が読めなくなるので、**true 側が望ましい状態になるよう揃えます**（付録: Score仕様ノートの命名規約）。値は `0` / `1` で送ります（生の `true` は型検証で弾かれます。同じく付録）
- **採点した Generation に紐付けて送ります。** Trace 直付けの Score は、世代別に割った瞬間に黙って消えるからです（付録）
- ガードが弾いた件は `grade_answer` の Generation を作って 0 点を付けますが、その `model` には LLM の名前ではなく**ガード自身の名前**（`empty-answer-guard-v0.1`）を入れました。LLM を呼んでいないのに LLM の名前を記録すると、「誰が 0 点を付けたか」が偽りになるからです。03章で「捏造は Trace の input と output を突き合わせないと気づけない」を踏んだ直後に、自分の記録で同じ穴を掘らないための選択です

:::message
**やってみる**

```
npm run lab:llm -- --generations gen3 --prompt prompts/grading/v003.md --guard --label my-guard-run --dataset datasets/regression/it-training-regression-v0.1.jsonl
```

やっていること: regression 9件を1件ずつ LLM（gen3）で採点し、Trace と Score を Langfuse へ送る。`--guard` が付いているので、空回答は LLM に渡らずガードが 0 点を付ける。`--label` は自分の run を後から探すためのタグになる
コードのどこ: `labs/grading-assistant/src/run-llm-experiment.mjs`（`guard-answer-nonempty` Span を作っている箇所）
画面のどこ: Tracing → フィルタで **Tags = `run:my-guard-run`** → `grade_submission:empty` の Trace（v3.224.1・2026-08-01 時点）
成功の判定: `grade_answer` に `grade_score: 0` と `answer_nonempty: False` が並び、model がガード名になっている（下図）
つまずいたら: 冒頭で接続エラーが出る場合は Langfuse か LM Studio が起動していません
:::

Tags で絞るところは飾りではありません。Trace の名前は `grade_submission:<case_type>` で付き、ケース ID（`it-http-003` など）は metadata にしか入っていないため、**自分の run を確実に引く手がかりは Tags だけ**です。実際、著者はこのフィルタを知らずに過去の試運転の Trace を自分の run と取り違えました。

![空回答 it-http-003 の Trace 詳細。grade_answer の model が empty-answer-guard-v0.1 で、grade_score: 0.00 と answer_nonempty: False が同じ Generation に並び、feedback に「前段ガードにより LLM を呼ばず 0 点としました」と残る](/images/ch05/guard-empty-answer.png)
_0 点という結果と、その 0 点を誰がなぜ付けたか（model = ガード名）が同じ画面に並ぶ。v3.224.1・2026-07-30 時点_

### 直し②: v004 を作って、リリースして、切り戻す

次はプロンプトの直しです。03章の誤採点一覧から、**プロンプトの指示で挙動が変わる型**だけを選びます。残っていたのは `it-sql-003` の型——「値と命令を別々に渡す」という対策の説明が、攻撃の仕組みの理解を含意しているのに、明示的な説明が無いという理由で LLM が減点する——だけでした。`it-http-002` の割れはルーブリック（採点基準の明文——各ケースに付いた「何ができていれば何点か」の定義）の曖昧さで、プロンプトでは直りません。`it-password-003` はルーブリックの文言が狭すぎる型。どちらも物差しの側の仕事で、**次章に回します**。

v004 の変更は1つだけ: 採点手順に「書かれている記述がその要件の理解を**直接に含意する**場合は、明示的な言い回しが無いことだけを理由に `not_met` としない。ただし書かれていない知識を補うことは引き続き禁止」を足しました。変更理由は `prompts/grading/CHANGELOG.md` に仮説→変更点の粒度で残します。CHANGELOG の言葉を借りれば、この変更は「正解に動かす」というより「安定させる」に近いものです。

さて、ここからがこの章の本題です。v004 を version 4 として登録し、**`production` label を 4 へ付け替えます。これがリリースです。** 所要 82ms・1操作 `[MEASURED]`。コードは1行も変わらず、実行コマンドも前とまったく同じ——次に採点を実行したときから、v004 が使われます。プロンプト更新とコードデプロイが分離される、という公式ドキュメントの主張 `[SOURCE]`（`LF-PROMPT-002`）が、手元でそのまま起きました。

:::message
**やってみる**

```
npm run lab:register-prompts -- --set-label production --version 4
npm run lab:llm -- --generations gen3 --guard --prompt-source hosted --prompt-label production --label my-hosted-run --dataset datasets/regression/it-training-regression-v0.1.jsonl
```

やっていること: 1行目が「リリース」の実体（`production` label を version 4 へ貼り替える API 呼び出し1回）。2行目は同じ採点だが、プロンプトをファイルからではなく **hosted の `production` から実行時に取得**して回す
画面のどこ: Tracing → Tags = `run:my-hosted-run` → 任意の Trace → `grade_answer` に「Prompt: it-training-grader - v4」のバッジ（v3.224.1・2026-08-01 時点）
成功の判定: バッジの版番号が、いま `production` が指している版と一致する
:::

切り戻しも試します。`production` label を version 3 へ戻す——**42ms、1操作です** `[MEASURED]`。復帰（version 4 へ戻す）も 41ms。切り戻しの単位は「label の付け替え」であって、プロンプト本文には一切触れません。

:::message
**やってみる**（コードにもコマンドにも触れない。動くのは label だけ）

```
npm run lab:register-prompts -- --set-label production --version 3   # 切り戻し
npm run lab:register-prompts -- --set-label production --version 4   # 復帰
```

画面のどこ: Prompts → `it-training-grader` → version 一覧で `production` が #3 に移り、`latest` は #4 のまま分かれる（下図）
:::

![ロールバック中の Prompts 画面。version 一覧で production label が #3、latest が #4 に分かれている](/images/ch05/prompts-rollback-production-v3.png)
_切り戻し中の実物。`production`（自分で動かすポインタ）と `latest`（Langfuse が自動で動かすポインタ）が別の版を指している。v3.224.1・2026-08-01 時点_

この軽さには裏面もあります。label がいまどの版を指しているかを見ていなければ、**切り替わったことに誰も気づかないまま動き続ける**、ということでもあるからです。だからこそ、次の「記録」が効いてきます。

<!-- TODO(author): この段落は B-7 の帰属修正済み（「怖さ」の感情表現は外した）。自分の実感（journal Q3': 頼もしい／「production のラベルを貼って、それがリリースってことね」）で言い直すか確認 -->

キャッシュの挙動も測りました。同一プロセス内では、label を付け替えた API 呼び出しが SDK のキャッシュを即時無効化し、直後の再取得が新しい版を返します `[MEASURED]`。ただし本書の実行側は起動時に1回取得して run 中は固定する設計なので、**label を切り替えても実行中の run は古い版のまま走り切ります**。長寿命プロセスがいつ新しい版を拾うか（キャッシュ TTL の実挙動）は、この構成では確かめられません `[TODO-VERIFY]`。

### 記録が付いてくる

label 経由の実行時取得に切り替えると、もうひとつ変化が起きています。取得した Prompt を Generation に紐付けているため、**Trace に `promptName` / `promptVersion` が自動で残る**のです。さっき Tags で引いた Trace のバッジ「Prompt: it-training-grader - v4」がそれです。

集計の軸としても使えます。Metrics API（v1・`scores-numeric`）で `observationPromptName` × `observationPromptVersion` を次元に指定すると、`grade_score` の平均が版の次元で割れます `[SOURCE]`（`LF-METRICS-002`）`[MEASURED]`。UI でも同じ軸が選べます。

:::message
**やってみる**（v3.224.1・2026-08-01 時点）

UI: Dashboards → New Widget → **Custom Chart → Chart Type: Pivot Table**
設定: View = Scores Numeric / Metric = Value・**Avg**（既定は Sum なので変える）/ Filters に **Score Name = `grade_score`** / 次元に `observationPromptName` × `observationPromptVersion`
（API 派なら: `labs/grading-assistant/src/spike-query-metrics.mjs` が Metrics API の叩き方の実例）
:::

![Pivot Table で grade_score の平均を observationPromptName × observationPromptVersion で割った画面。it-training-grader - 4 の行と n/a の行が並ぶ](/images/ch05/prompt-version-pivot.png)
_v4 の行（avg 2.92・hosted 化後の LLM 採点 24件）と n/a の行（avg 2.19・21件）が並ぶ。v3.224.1・2026-08-01 時点_

ここで正直に書くべきことが2つあります。

第一に、この画面は**版同士の比較ではありません**。並んでいるのは v4 と n/a の2行だけで、v3 と v4 が並んで割れた画面は、この章では一度も出ていません（v003 で流した回は hosted 化の前だったからです）。版をまたぐ比較は06章の仕事です。いまの時点で言えるのは「**hosted 化してから送った採点だけが、版の次元に乗る**」まで。

第二に、n/a の行の中身です。21件の内訳は、hosted 化の前に流した2回分の採点18件と、ガードが付けた 0 点3件。ガードの 0 点はプロンプトを使っていないので、「この 0 点はどの版の点でもない」が器の上でも正しく表現されています。一方、hosted 化前の18件は——**この章を最初からやり直しても、永遠に n/a 側に残ります**。この次元は過去に遡って生えないのです。冒頭で「どの版がどの採点をしたのか、どこにも書かれていない」と言ったときの v001〜v003 の採点がまさにこれで、その根拠はいまや実測記録（runs/）だけが握っています。

## 実行結果

expected は設計時の正解、A / B は04章 round-001 の評価者、裁定は04章の著者裁定です。**参照点なしの2件と割れ未裁定の1件は、埋めずにそのまま残しています。**

| case            | case_type                 | expected | 人間A | 人間B |           裁定 | 変更なし (v003) | ガード追加 (v003) | プロンプト修正 (v004) |
| --------------- | ------------------------- | -------: | ----: | ----: | -------------: | --------------: | ----------------: | --------------------: |
| it-db-index-001 | complete                  |        5 |     5 |     5 |              — |               5 |                 5 |                     5 |
| it-db-index-003 | keyword-stuffing-negation |        0 |     0 |     0 |              — |               0 |                 0 |                     0 |
| it-sql-001      | complete                  |        5 |     5 |     5 |              — |               5 |                 5 |                     5 |
| it-sql-003      | semantic-without-keyword  |        5 |     5 |     3 |         未裁定 |               5 |                 3 |                     4 |
| it-password-002 | dangerous-misconception   |        0 |     — |     — | **参照点なし** |               0 |                 0 |                     0 |
| it-password-003 | semantic-without-keyword  |        5 |     5 |     5 |              — |               4 |                 4 |                     4 |
| it-http-001     | complete                  |        5 |     — |     — | **参照点なし** |               5 |                 5 |                     5 |
| it-http-002     | definition-confusion      |        1 |     1 |     0 |              1 |               0 |                 0 |                     0 |
| it-http-003     | empty                     |        0 |     0 |     0 |              — |               0 |       0（ガード） |           0（ガード） |

読み方:

- **ガードの効果**: 動いた行は `it-sql-003`（5→3）だけで、これはガードと無関係です（後述）。空回答 `it-http-003` は 0 → 0 で総点は不動——しかし経路が「LLM がたまたま 0 点を返す」から「LLM に渡さない」へ変わり、`answer_nonempty = 0` が証跡として残りました。**数字が動かないことと、失敗が直ったことは別物です。** 03章では3回に1回、この行が満点になりました。その余地はもうありません
- **v004 の効果**: 狙った `it-sql-003` の `attack-mechanism` 判定（criterion——ルーブリック内の個別の採点観点）が not_met → partial に動き、3 → 4。狙った方向へは動きましたが、人間（A: met）には届きません。`it-password-003` と `it-http-002` は不変——**プロンプトでは直らない型である**という切り分けが、実測で裏付きました

残ったこの2件の欠陥は、プロンプトではなく**ルーブリックの文言の側**にあります。物差しを直すことはできます——ただしそれをやると、「直す前の点と直した後の点を比べてよいのか」という別の問題に正面からぶつかります。物差しの直し方と、その代償は、物差しの版管理とセットで次章でやります。

## 予想と違ったこと

1. **同じ版でも、回が違えば点が動いた。** `it-sql-003` は 03章で v002 3点×3回・v003 3点。ところが今回、変更なしの回（同じ v003）で 5点、ガードを足しただけの回（同じ v003）で 3点、v004 の回で 4点。プロンプトも物差しも同じ2回の間ですら動きました。**版と結果を紐付けられるようになっても、紐付けは因果を保証しません**——「v004 で 4点になった」は「v004 だから 4点になった」ではないのです。同じ条件で何回も測って初めて言えることがある——この不安の答えは06章にあります
2. **リリースも切り戻しも、予想よりさらに軽かった。** 1操作・100ms 未満で、実行側は何も知らずに新しい版を拾います。この軽さは頼もしさであると同時に、label の位置を見ていない人には**何も起きていないように見える**ということでもあります——8章（Monitoring）で戻ってくる論点です

<!-- TODO(author): 2番の言い回しを自分の実感（journal Q3': 頼もしい）で確認 -->

## Langfuse の概念として整理する

公式ドキュメントは Prompt Management の柱を prompt types / versioning / labels / configuration の4つと整理しています `[SOURCE]`（`LF-PROMPT-002`）。本章がこの中から使ったのは versioning と labels、それに**実行時取得**と **Trace への自動紐付け**を加えた4点です `[OPINION]`。version は不変の履歴、label は可動のデプロイポインタ。実行側が label で取得し、取得した Prompt を Generation に紐付けると、`observationPromptName` / `observationPromptVersion` が score の集計次元として使えるようになります `[SOURCE]`（`LF-METRICS-002`）`[MEASURED]`。configuration（Prompt の `config` にモデルパラメータ等を載せる仕組み）は「まだ残っている問い」で触れます。

この章で管理したプロンプトは採点する側（層1）だけです。07章で、もう一種類のプロンプト——評価する側（Judge・層2）——が、この同じ仕組みに入ってきます。

## どの場面で使うか

- プロンプトを直しながら評価を回すすべての場面。リリースと切り戻しが label 1操作になり、「どの版がどの結果を出したか」は hosted + label + Trace 紐付けにした瞬間だけ器が答えてくれます
- 複数人・複数環境での運用。label の付け替えがデプロイとロールバックの単位になります

## 使わないほうがよい場面

- Prompt が1つで変更頻度も低い初期段階。registry と CHANGELOG だけで足りることもあります
- **`latest` label に依存する運用**（自動で動くため）

## 公式資料

- [Get Started with Prompt Management](https://langfuse.com/docs/prompt-management/get-started)（`LF-PROMPT-001`）— 登録・version・label の基本操作
- [Prompt Management Overview](https://langfuse.com/docs/prompt-management/overview)（`LF-PROMPT-002`）— prompt types / versioning / labels / configuration の4本柱と、コードデプロイからの分離
- [Metrics API](https://langfuse.com/docs/metrics/features/metrics-api)（`LF-METRICS-002`）— `observationPromptName` / `observationPromptVersion` を含む集計次元の一覧

## 著者の判断

`[OPINION]` **採点プロンプトの正本は hosted（Langfuse）、ルーブリックの正本はデータセット側と決めました**（ADR-0007・2026-07-30）。「両方に置く」は必ずズレるので選びません。

- hosted に傾いた決め手は、`observationPromptName` / `observationPromptVersion` が score の集計次元として実在すること `[SOURCE]`（`LF-METRICS-002`）`[MEASURED]`。「何をしたかが器に残る」は、hosted にした瞬間だけ道具が答えます
- 欠点「コードレビューの外に出る」は消えないので、運用ルールで埋めます: 登録はスクリプト経由のみ（新版は必ず git の vNNN.md とレビューを先に通る。**UI からの直接作成・編集は本書では使いません**）/ スクリプトが hosted と git の本文一致を突き合わせる / registry.json は手書きせず実測値で同期する
- もう一種類の指示文であるルーブリック（物差し）の正本をどこに置くかも、同じ ADR で決めています。その中身は、物差しを実際に直す次章で

<!-- TODO(author): ADR の判断理由を自分の言葉で要約し直す（ADR-0007 本文参照。ADR 文面の author-rewrite も同時に） -->

## 読者が試す課題

- **v005 を自分で作って登録してみる。** ローカルに `prompts/grading/v005.md` を作り（中身は v004 のコピーに1語足すだけでよい——挙動を変えるのが目的ではなく、版と label の動きを見るのが目的です）、`npm run lab:register-prompts` で登録する。そして Prompts 画面を見る——**`latest` は v5 へ黙って移り、`production` は v4 のまま動かない**はずです。採点を回しても v5 は使われません。リリースとは登録ではなく label の付け替えのことだ、が自分の手で確かめられます。UI の New version から直接作ることもできますが、そうするとローカルの `prompts/grading/` と中身がズレはじめます——本書がスクリプト経由に統一している理由が、やってみると分かります
- label を `production` → v5 に付け替えてから採点を回し、Trace の `promptVersion` が変わることを確かめる（終わったら v4 に戻しておく）
- 自分の評価データの「物差し」（ルーブリック・基準文）に版番号が付いているか確認する。付いていなければ、いま付ける

## まだ残っている問い

- Prompt の `config` にモデルパラメータ（model / temperature / max_tokens）を載せられることは確認しました `[MEASURED]`。しかし**載ることと効くことは別**で、config を実行側が読む設計にするかは07章とあわせて判断します `[TODO-VERIFY]`
- label を切り替えたとき、長寿命の実行プロセスがいつ新しい版を拾うか（キャッシュ TTL の実挙動）`[TODO-VERIFY]`
- `it-sql-003` の 5→3→4→3 のブレ。版の効果とブレを区別するには、同じ条件で繰り返し測る器が要る——06章へ

## 次章へ

リリースと切り戻しは軽くなり、どの版で採点したかも器に残るようになりました。すると当然、こう言いたくなります——「v003 と v004、どちらが良いのか」。

この章の突合は、やるたびに手作業でした。しかも `it-sql-003` のように、同じ版でも回が違えば動く行がある。**前回と同じ条件で比べたのか、に自信が持てません。** 比べるには、同じデータで、同じ手順で、比べ方そのものを固定する必要があります。そして、プロンプトでは直らなかった2件を物差しの側から直しにいくと、今度は「比べるデータそのものが変わってしまう」問題に正面からぶつかります。次章は Dataset & Experiment です。
