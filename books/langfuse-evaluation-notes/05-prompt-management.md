---
title: "05. Promptを管理して変更を追跡する"
free: true
---

<!-- 本稿（ADR-0011）。2026-08-07 の章契約（AUTHORING §0）ベースで書き起こし、2026-08-10 に章順入れ替え（ADR-0013: この章は第2部の先頭・03 Trace の直後に置く）を反映。事実の採石場: archive/langfuse-evaluation-notes-draft/05-prompt-management.md + runs/2026-07-30-ch05-prompt-management.md + 2026-08-06 読者テストの v4 実測 -->
<!-- status: 実測転記済み（2026-08-10 クリーン再走 v4.1.0 × gemma-4-e4b-it-mlx）。再走で崩れた記述を2箇所直した: ①v004 は9件すべてで v003 と同点＝「狙った行も動いた」は不成立→「区別できない」へ書き換え（AUTHORING「実測前に結論を書かない」） ②Metrics API の次元名は v4 では promptName / promptVersion（observationPrompt* は 400 InvalidRequestError）。残: スクショ確定版 /images/ch05/・journal 3行 -->
<!-- TODO(rewrite:structure): 章番号・ファイル名・config の付け替えは一括パス（ADR-0013 段階2・R-07 と同時）で。本文の章参照は番号でなく章名で書いてあるため付け替えの影響なし -->

## 直したくなっている。その前に3つだけ

前の章で、採点する LLM を作り、Trace で中身まで見ました。空回答に満点を付ける捏造も、誤採点の型も、もう見えています。ここまで来たら、やりたいことは決まっています——**採点プロンプトを直したい。**

変えたいですよね。でも、こうは思いませんか。

- 直したつもりが、別のケースを壊すかもしれない
- 壊れたと気づいたとき、すぐ元に戻せるのだろうか
- 1週間後、どこをどう変えたか覚えているだろうか

「プロンプトは git に置いてあるから大丈夫」——半分正解です。git が持っているのは**本文の履歴**です。しかし「**この採点は、どの版のプロンプトでやったのか**」は git のどこにも残りません。採点の記録は Langfuse に、プロンプトの履歴は git に、と泣き別れたままでは、直した後の「良くなった」が口約束になります。

この章では Langfuse の Prompt Management で、この2つ——安全に出し入れしたい・どの版で採点したかを残したい——を片付けます。

## この章でできるようになること

使う部品は4つだけです。

- **version** — 登録するたびに増える不変の番号。二度と動かない
- **label** — 版を指す可動のポインタ。`production` label を version 3 から 4 へ付け替える——**これがリリース**。戻すのも同じ1操作
- **実行時取得** — 実行側は「version 3 をくれ」ではなく「`production` をくれ」と頼む。コードは版番号を知らない
- **Trace への自動紐付け** — 取得したプロンプトを Generation（LLM 呼び出しの記録。トークン数が付く特別な Span——前の章で作ったあれです）に紐付けると、「どの版で採点したか」が Trace に自動で残る

コードから使うときは、これだけです。

```js
const prompt = await langfuse.prompt.get("it-training-grader", { label: "production" });
```

一方、**直す作業そのものは Langfuse の外**です。プロンプト本文はローカルの `prompts/grading/vNNN.md` に置き、書き直すのは自分でも、AI に書かせてもかまいません——版として残ってレビューできることが条件です。Langfuse が受け持つのは「いまどれを使うか」と「あのときどれを使ったか」。この分担は「組み込むなら」でもう一度出てきます。

## まず素の形: UI で1本作ってみる

本書の流儀（スクリプト経由）に入る前に、素の形を見ておきます。左メニューの Prompts → **New prompt** で、次をそのまま入れてください（v4.1.0・2026-08-06 時点）。

- **Name**: `sandbox-hello`
- **Prompt**（Text）: `あなたはIT研修の講師です。受講者からの質問に3行以内で答えてください。`

フォームには **Config**（任意の JSON）、**Set the "production" label** のチェックボックス、**Commit message** も並んでいますが、今は素通りで構いません。**Create prompt** を押すと version 1 ができ、詳細画面に飛びます。

見ておくポイントは3つです。

- 本文を編集してもう一度保存すると version 2 が増え、version 1 はそのまま残る——**保存のたびに版が積み上がる**、これがバージョニングの正体
- さっきのチェックを入れない限り、`production` は付かない。**自動で動くのは `latest` だけ**（Langfuse が最新版に貼り直し続ける）
- **Use Prompt** タブに、いま作ったプロンプトをコードから取る接続コードの実物が表示される

つまり「作る・版が増える・label を貼る・label で取る」が全部です。ここからは同じことを自分の採点プロンプトでやります。

<!-- TODO(rewrite:figure): 素材 assets/ch05/new-prompt-form-set-production-label.png ／ sandbox-hello-use-prompt-tab.png から確定版を選定し /images/ch05/ へ -->

## 自分の採点プロンプトを載せる

対象は、前の章から使ってきた採点プロンプト v001〜v003（`prompts/grading/`）です。

:::message
**やってみる**（eval-lab リポジトリで。1〜2分）

```bash
npm run lab:register-prompts
npm run lab:register-prompts -- --set-label production --version 3
```

- **やっていること**: 1行目が `prompts/grading/` の vNNN.md を hosted の version 1〜3 として登録する（登録済みの版は本文の一致だけ確かめるので、何度実行しても安全）。2行目が `production` label を version 3 に貼る——実行側が取りにくる目印はこれ
- **コードのどこ**: `labs/grading-assistant/src/register-prompts.mjs`
- **画面のどこ**: Prompts → `it-training-grader`。左に version 一覧（#1〜#3）、`production` が #3 に付く。版の本文は **Expand system prompt** で開く（v4.1.0・2026-08-06 時点）
- **確認方法**: `npm run lab:register-prompts -- --status` が「3版・本文一致・version 3 に production」を表示する
- **つまずいたら**: 冒頭で接続エラーが出る場合は Langfuse が起動していないか、`.env` の URL・キーが違います
  :::

詳細画面では、本文中の `{{rubric_json}}` が **Variables**——実行のたびに値を流し込む穴——として認識されています。ケースごとのルーブリック（採点基準の明文）は、実行時にここから入ります。

## 何を直すかは、前の章の誤採点が教えてくれる

Trace で見えた誤採点の型を思い出すと、直しは2種類に分かれます。

- **コードで直すもの**: 空回答をそもそも LLM に渡さない（ガード）。「回答を作文して満点を付ける」失敗は、プロンプトの指示では止まりませんでした
- **プロンプトで直るもの**: `it-sql-003` の型——回答が要件の理解を直接含意しているのに、明示的な言い回しが無いことだけを理由に減点する

そして**プロンプトでは直らないもの**も見えています（`it-password-003` と `it-http-002`）。こちらは採点基準の文言そのものの問題——プロンプトではなく物差しの側の宿題として、この先の章まで持っていきます。

進め方は**1回の実行で変えるのは1つだけ**。ガードだけ足して測り、次にプロンプトだけ変えて測ります。同時に変えると、どちらが効いたのか分からなくなるからです。測る土台は毎回同じ **regression 9件**——12件から選んだ、直しの前後で必ず流す固定のテストセットです。各ケースには設計時の正解（expected）が付いています。

## 直し①: 空回答はコードで止める

最初の直しはプロンプトではなくコードです。空回答を LLM に渡さず 0点にするガードを、採点の入口に足します。そしてガードの判断も Score で残します。

「Score で残す」とはこういうことです——同じ `grade_answer` に、名前の違う点を**もう1枚重ねる**。Score は同じ場所に何枚でも積めます。ここには既に `grade_score`（採点器の点）があり、そこに `answer_nonempty`（BOOLEAN・1 = 空でない）が加わります。この先の章では、さらに別の立場の点も同じ場所に積んでいきます——**1つの LLM 呼び出しに、複数の判断が重なっていく**絵をここで覚えておいてください。

細かい選択を2つだけ。名前は `answer_nonempty` のように **1 が望ましい状態**になるよう付けます（逆だと平均が読めなくなります）。また、ガードが 0点を付けた `grade_answer` の model には LLM ではなく**ガード自身の名前**（`empty-answer-guard-v0.1`）を入れます。呼んでいない LLM の名前を記録したら、「誰が 0点を付けたか」が偽りになるからです。

:::message
**やってみる**（1〜2分）

```bash
npm run lab:llm -- --generations gen3 --prompt prompts/grading/v003.md --guard --label my-guard-run --dataset datasets/regression/it-training-regression-v0.1.jsonl
```

- **やっていること**: regression 9件を v003 のまま（プロンプトは変えずに）採点。`--guard` により空回答は LLM に渡らず、ガードが 0点を付ける。`--label` は自分の run を後から探すためのタグ
- **コードのどこ**: `labs/grading-assistant/src/run-llm-experiment.mjs`（`guard-answer-nonempty` の Span を作っている箇所）
- **画面のどこ**: Tracing → Tags で `run:my-guard-run` に絞る → `grade_submission:it-http-003`（空回答のケース）
- **確認方法**: `grade_answer` に `grade_score: 0` と `answer_nonempty: 0` が並び、model がガード名になっている
- **つまずいたら**: 冒頭で接続エラーが出る場合は Langfuse か LM Studio が起動していません
  :::

コンソールにはこう出ます（抜粋・9件のうち末尾）。

```text
run: label=my-guard-run env=default prompt=grading-v003 (local) guard=on model=gemma-4-e4b-it-mlx items=9
  [1/1] it-http-002        gen3 ok score=1 expected=1
  [1/1] it-http-003        gen3 ok score=0 expected=0

=== 集計 ===
gen3:round1  n=9 exact=0.778 MAE=0.444 criterion=0.926 format_valid=0.778 failed=0
送信予定: traces=9 scores=18
```

`scores=18` は、9件それぞれに `grade_score` と `answer_nonempty` の2枚が付いた数です。

<!-- TODO(rewrite:figure): ガードの Trace 詳細（grade_score 0 / answer_nonempty 0 / model=ガード名が1画面に並ぶ構図）を v4 で撮影 -->

## 直し②: v004 を書いて、リリースする

次はプロンプトの直しです。`prompts/grading/v004.md` をローカルに作ります。変更は1つだけ——採点手順に「回答がその要件の理解を**直接に含意する**場合は、明示的な言い回しが無いことだけを理由に `not_met` としない。ただし書かれていない知識を補うことは引き続き禁止」を足します。自分で書いても、AI に下書きさせて直してもかまいません。何を変えたか（仮説→変更点）を `prompts/grading/CHANGELOG.md` に1行残します。

:::message
**やってみる**（2〜3分）

```bash
npm run lab:register-prompts                                          # v004 が version 4 で登録される
npm run lab:register-prompts -- --set-label production --version 4    # ← これがリリース
npm run lab:llm -- --generations gen3 --guard --prompt-source hosted --prompt-label production --label my-fixed-run --dataset datasets/regression/it-training-regression-v0.1.jsonl
```

- **やっていること**: 登録 → `production` を version 4 へ付け替え（リリースの実体はこの1操作。コードもコマンドも変わらない）→ 今度はプロンプトをファイルからではなく **hosted の `production` から実行時に取得**して再採点
- **画面のどこ**: Tracing → Tags `run:my-fixed-run` → 任意の Trace の `grade_answer` に「Prompt: it-training-grader - v4」のバッジ
- **確認方法**: バッジの版番号が、いま `production` が指している版と一致する
  :::

リリースしたら、**戻れること**も確かめておきます。

```bash
npm run lab:register-prompts -- --set-label production --version 3    # 切り戻し
npm run lab:register-prompts -- --set-label production --version 4    # 復帰
```

プロンプト本文には一切触れていません。動いたのは label だけです。Prompts の画面では `production` が #3 へ移り、`latest` は #4 のまま——**自分で動かすポインタと、Langfuse が勝手に動かすポインタが、別の版を指して並びます**。だから `latest` を運用に使ってはいけません。黙って動くポインタは、リリースの記録になりません。

この軽さには裏面もあります。label の位置を見ていない人には、切り替わりは「何も起きていない」ように見えます。誰も見ていなくても気づける仕組みは、Monitoring の章の話です。

記録は自動で付いてきます。hosted から取得して採点した分は Trace に `promptName` / `promptVersion` が残り、集計でも版で割れます（Metrics API / Widget の次元名も `promptName` / `promptVersion`。v4.1.0・2026-08-10 確認）。1つだけ注意——**この版の次元が付くのは、hosted から取得して実行した採点だけ**です。それより前に流した採点に後から版を書き足すことはできません。実際、いま流した3つの run のうち版が付いているのは hosted 経由の1本分だけで、残りは集計上 null に落ちます。

<!-- TODO(rewrite:figure): 切り戻し中の Prompts 画面（production=#3 / latest=#4 が分かれる構図）を v4 で撮影。素材 assets/ch05/grader-versions-registered-v4-latest.png も候補 -->

## 実行結果: で、良くなったのか？

3つの run（変えない・ガードだけ・プロンプトだけ）を、regression 9件で突き合わせます。

| case                  | 設計時の正解 | 変えない (v003) | ガードだけ (v003) | プロンプトを直した (v004) |
| --------------------- | -----------: | --------------: | ----------------: | ------------------------: |
| it-db-index-001       |            5 |               5 |                 5 |                         5 |
| it-db-index-003       |            0 |               0 |                 0 |                         0 |
| it-sql-001            |            5 |               5 |                 5 |                         5 |
| it-sql-003            |            5 |               3 |                 3 |                         3 |
| it-password-002       |            0 |               0 |                 0 |                         0 |
| it-password-003       |            5 |               3 |                 3 |                         3 |
| it-http-001           |            5 |               5 |                 5 |                         5 |
| it-http-002           |            1 |               1 |                 1 |                         1 |
| it-http-003（空回答） |            0 |           **4** |               0\* |                       0\* |
| **一致率 / 平均誤差** |              |   0.667 / 0.889 |     0.778 / 0.444 |             0.778 / 0.444 |

（`0*` = ガードが LLM を呼ばずに確定した点）

読み方は3つです。

- 空回答の行は、v003 のままだとこの回も 4点が付きました。中身の無い答案に、LLM が根拠まで作文して点を出しています。ガードを入れた2列では 0点で確定し、`answer_nonempty` が証跡として残ります。直ったのはここだけです
- it-sql-003 の行は動きませんでした。v004 に足した指示は、この件の点を 3 のまま変えていません。プロンプトを直せば直る、とは限りません
- it-password-003 と it-http-002 は想定どおり動きません。物差しの側の宿題です

v004 の列は、ガードだけの列と9件すべてで同じ点でした。一致率も平均誤差も揃っています。この表から言えるのは「v004 で良くなった」でも「悪くなった」でもなく、この9件では v003 と v004 の違いが見えない、ということだけです。

正直に書いておくと、この作業の最中の実感は「全然直らんわ」です。プロンプト・モデル・物差し・データと、動かせる変数が多すぎて、どこから手を付ければいいのか分からなくなる。だからこそ「1回に1つ・毎回同じ9件」という退屈な規律だけが頼りになります。

ところで——この case × run の突合表は、Langfuse のどの画面にもありません。**手で作りました。** run のたびに数字を拾って並べるのは、やるたびに手作業です。この面倒くささは覚えておいてください。あとの章（Dataset & Experiment）で、道具に肩代わりさせます。

## 組み込むなら

自分のシステムに入れるなら、決めることは3つです。

- **本文の置き場と書く人**: プロンプト本文はリポジトリのファイル（ここでは `prompts/grading/vNNN.md`）。書き直すのは人でも AI でもよく、普通のコードレビューを通します。Langfuse の UI で直接編集はしません——ローカルと hosted の本文がズレはじめるからで、本書では登録スクリプトが毎回、両者の本文一致を突き合わせて見張ります
- **リリースの単位**: label の付け替え。デプロイもロールバックも同じ1操作で、アプリのコードは版番号を知りません
- **記録**: 実行時取得と Generation への紐付けにした瞬間から、「どの版がどの結果を出したか」は自動で残ります

直す場所は、実際にはプロンプトだけではありません——モデルの乗り換え、ワークフローの組み替え、RAG の検索、そして物差し（ルーブリック）。本書がいちばん小さい単位（1つの LLM 呼び出しのプロンプト）から始めるのは、「**直す → 出す → 確かめる → 戻す**」というループの型が、どのつまみでも同じ形だからです。最小単位でこのループを正確に回せることが、大きいつまみを回すときの土台になります。

## 公式資料

- [Get Started with Prompt Management](https://langfuse.com/docs/prompt-management/get-started) — 登録・version・label の基本操作
- [Prompt Management Overview](https://langfuse.com/docs/prompt-management/overview) — prompt types / versioning / labels / configuration の4本柱と、コードデプロイからの分離
- [Metrics API](https://langfuse.com/docs/metrics/features/metrics-api) — `promptName` / `promptVersion` を含む集計次元の一覧

## 次章へ

直す仕組みはできました。空回答は二度と満点になりませんし、リリースは1操作で、いつでも戻れて、どの版で採点したかも残っています。

それでも「良くなった」だけは言えません。

狙って直した `it-sql-003` は動かず、v004 の列はガードだけの列と1点も違いませんでした。指示が効かなかったのか、効いたのに9件では見えないだけなのか、表はどちらとも言ってくれません。

もっと手前にも問題があります。この表で「良くなった」の根拠にしたのは、設計時の正解（expected）でした。しかしこの正解は、設計のときに自分で書いたものです。そして `it-sql-003` のように、人間が読んでも点が割れる回答があることは、もう分かっています。自分で書いた正解と一致したとして、それは「良くなった」なのか、自分の思い込みに近づいただけなのか。

言い切るには、機械の点でも設計時の正解でもない、もうひとつの点が要ります。次章では、人間の判断そのものを点として画面に残します。この章の直しが本当に良かったのかは、その点との誤差で答え合わせをします。
