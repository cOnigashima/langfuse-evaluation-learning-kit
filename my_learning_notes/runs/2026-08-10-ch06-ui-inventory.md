# 実測: ch06 UI 棚卸し（前半・閲覧のみ経路） — v4.1.0 の Datasets / Experiments / Evaluators

- 指示: `cc_prompts/2026-08-10-ch06-ui-inventory.md`
- 実行日: 2026-08-10（Cowork セッション。著者 Mac の Chrome を computer use〔閲覧のみ〕＋ Control Chrome〔URL 遷移・DOM 読み取り〕で操作。クリック不可のため、開ける画面のみ）
- 対象環境: Langfuse **v4.1.0**（`http://localhost:3000`・project `grading-assistant`）
- 残り（クリック必須・Claude in Chrome 拡張の接続後）: ①Run experiment ダイアログの中身（LLM connection 要否）②Select evaluators の中身 ③run 比較画面 ④New dataset の空状態4択の各選択肢 ⑤Trace→Dataset の導線 ⑥New item ダイアログ。⑥⑦は ch07 実測に統合可
  → **2026-08-10 の後半セッション（Playwright）で全項目を消化。以下「後半」節を参照**

## 確認できたこと（すべて `[MEASURED]`・2026-08-10・v4.1.0）

1. **左メニュー構成**: Evaluation グループ＝ Scores / **Evaluators**（URL は `/evals`）/ Human Annotation（`/annotation-queues`）/ Datasets / **Experiments**。**Experiments は Datasets と別の独立メニュー**。Prompt Management に Playground あり
2. **Datasets 一覧**: Name / Description / Items / Experiments / Created / Last Run / Input Schema / Expected Output Schema / Metadata 列＋行の編集・削除。登録済み5本（regression v0.1 / v0.3・holdout v0.1・sandbox-qa・sandbox-qa-manual）
3. **Dataset 詳細**: タブは **Items / Experiments** の2つ。右上に **+ New item と Upload CSV が常設** → CSV 取り込みは公式機能として存在する
4. **Items 一覧**: Item id にそのまま case_id が表示（`it-http-002` 等）。Source 列・Status（Active）・Input / Expected Output / Metadata のプレビュー。item 詳細の URL は `…/items/<case_id>`（名前で辿れる）
5. **Dataset の Experiments タブ**: 右上に **Run experiment ボタンと Select evaluators ドロップダウンが常設**（＝UI から実験を回す入口と evaluator を付ける入口が両方ある）。上部に run 横断の **Charts（Cost ($) / Latency (ms)・期間フィルタ付き）**。一覧列は Name / Description / Metadata / Item Count / Error Count / Start Time / Dataset ほか **Columns 20/24**。左に Filters（Name / Metadata / Scores categorical・numeric・boolean / Trace Scores 同3種）。クリーン再走の6 run（gen1-keyword〜v004-r3・各9件・Error 0）を表示確認
6. **プロジェクト直下の Experiments**: 全 Dataset 横断の run 一覧（regression と holdout の run が同じ表に並ぶ）。Dataset 列と Dataset フィルタあり。Run experiment ボタンはここにもある
7. **Evaluators ページ（`/evals`）**: 空状態は「**Get Started with LLM-as-a-Judge Evaluations**」の見出しと **Create Evaluator** ボタン。eval テンプレート作成画面のプレビュー画像付き → Judge 章（ch07）の「素の使い方」素材
8. run の行はリンクではなく行クリックで開く（href なし・DOM 読み取りで確認）。比較はチェックボックス選択が前提

## ch06 / ch07 への効き方

- 「UI でできること → 足りない部分だけスクリプト」再構成の裏付け: 置き場（Dataset）と見る場（Experiments・Charts・比較）は UI が主役にできる。スクリプトが要るのは**採点器を手元で動かす部分**（LLM connection の SSRF 制約が濃厚。残り①で確定させる）
- Upload CSV の存在は「登録スクリプトの必然性」を弱める。register-dataset の役目は「参照点 metadata の焼き込み」に寄る＝本文の説明もそこを主にする
- Evaluators = ch07 の一等地入口（kickoff に反映済み）

## 後半（Playwright・2026-08-10）

- 指示: `cc_prompts/2026-08-10-ch06-ui-inventory-playwright.md`
- やり方: eval-lab リポジトリの `<eval-lab>/scripts/ui-inventory.mjs`（Playwright / chromium headless・viewport 1600×1000・deviceScaleFactor 2）で自動操作。ログインは Langfuse の docker `.env` をスクリプト内で読み、storageState を `.auth/ui-inventory.json` に保存して再利用（`.auth/` は gitignore 済み）
- スクショ: `my_learning_notes/assets/ch06/`（24枚）。以下の記述はすべて **`[MEASURED]` 2026-08-10・v4.1.0・project `grading-assistant`**
- 作ったもの: Dataset `sandbox-empty`（item 3件＝手入力1・Trace 由来2）。指示どおり残置

### 1. New dataset ダイアログ（`new-dataset-dialog.png`）

見出しは **Create new dataset**、確定ボタンは **Create dataset**。項目は **Name / Description (optional) / Metadata (optional) / Input schema / Expected output schema** の5つ。

- Name の補助文: 「Use slashes '/' in dataset names to organize them into folders.」＝**名前のスラッシュがフォルダ階層になる**
- Input schema / Expected output schema は既定 **Disabled** のトグル。説明は「Validate dataset item inputs against a JSON Schema. **All new and existing items must conform to this schema.**」＝**Dataset に JSON Schema を貼って item を検証できる**（既存 item も対象）

→ ch06: 「置き場に型を持たせられる」は素の UI 機能。契約で言う「テスト環境」の説得力が増す1枚。

### 2. item 0 件の空状態（`dataset-empty-state.png`）

見出し **Add items to your dataset**／説明「Datasets are collections of specific edge cases and underrepresented patterns used to evaluate your application.」。4択の**正確なラベルと説明文**:

| ラベル                  | 説明文                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------ |
| **Upload CSV**          | Import dataset items from a CSV file                                                             |
| **Add Manually**        | Manually input a single item                                                                     |
| **Add via Code**        | Use our Python/TS/JS SDKs or custom API                                                          |
| **Select Observations** | Select observations in the observations table and use a batch action to add them to your dataset |

→ ch06 スクショ候補（確定版）。**「4つ目が Trace からの取り込み」で、しかも自分で導線を探させる文言**になっている＝項目4へそのまま接続する。

### 3. New item ダイアログ（`new-item-dialog.png` / `dataset-items-after-manual-add.png`）

見出し **Create dataset item**、確定ボタンは **Add to dataset**。項目は **Target datasets / Input / Expected output / Metadata**。

- **Target datasets** は複数選択（初期表示「1 dataset selected」）＝**1件を複数の Dataset へ同時に入れられる**
- Input / Expected output / Metadata は JSON エディタ。プレースホルダは `{"question": "What is the capital of England?"}` / `{"answer": "London"}`
- 手入力で1件作った結果、**Item id は UUID の自動採番**（`da721547-18b3-4302-8870-8008711173c8`）。**Source 列は空**

→ ch06: **UI 手入力では item id に `it-http-002` のような case_id を指定できない**（UUID になる）。前半で書いた「register-dataset の役目は参照点 metadata の焼き込みに寄る」に、**「case_id を id にする」という第2の役目**が加わる。Upload CSV / Add via Code との役割分担を本文で書き分けられる。

### 4. Trace → Dataset の導線（`observations-batch-selected.png` / `trace-add-to-dataset-*.png`）

**v4.1.0 では Tracing の表がそのまま observations table**（Observations という別タブは無い。既定で `isRootObservation:true` フィルタが掛かっている）。行を選ぶとバッチ操作が4つ出る:

**Delete Traces / Add to Annotation Queue / Add to Dataset / Evaluate**

**Add to Dataset は6段のウィザード**（見出しは「Add 2 Observation(s) to dataset」＝選択件数が入る）:

1. 行き先の選択: **Existing Dataset**（Add to a dataset that already exists）／**New Dataset**（Create a new dataset for these observations）
2. **Select Dataset**（検索付きのドロップダウン。既存6本が並ぶ）
3. **Dataset Item Input**: `Full observation input` / `Custom mapping` ＋ **Preview**（Source: observation.input と Result: Dataset Item Input を並べて見せる）
4. **Dataset Item Expected Output**: `Full observation output` / `Custom mapping` / **`None`**
5. **Dataset Item Metadata**: `Full observation metadata` / `Custom mapping` / `None`（既定は None＝Result は null）
6. **Review Configuration**（Input / Expected Output / Metadata を Edit リンク付きでプレビュー）→ **Add to Dataset**

`sandbox-empty` へ実際に2件積んだ結果:

- **input** ← `observation.input` そのまま（`{question, answer}`）
- **expected output** ← `observation.output` そのまま＝**採点器の出力**（`{score, max_score, criterion_results, feedback, model}`）
- **metadata** ← null（既定の None のまま。`external_case_id` などの metadata は**引き継がれない**）
- Item id は UUID、Source 列は空欄のまま

→ ch06 の目玉。**既定のまま進むと「自分の出力が正解列に入る」**。ch06 の「参照点は人間の点」という主張と正面からぶつかる導線が、UI では4クリックで通る。「組み込むなら」節は**この画面を見せて、④段目で `None` を選ぶ（＝input だけ拾って expected は後から人が入れる）**という手当てまで書けば実用になる。metadata が引き継がれない点も、参照点 policy を焼き込む設計の理由づけになる。

### 5. run 比較画面（`dataset-experiments-tab.png` / `run-compare-4runs.png` / `run-compare-analytics.png`）

- Dataset 詳細の Experiments タブの URL は `/datasets/<id>/experiments`（**サイドバーの Experiments は全 Dataset 横断の別ページ**で、そちらでも比較できるが**異なる Dataset の run が同じ比較画面に混ざる**）
- run 行を選ぶと **Compare** ボタン。比較画面の URL は `/experiments/results?baseline=<id>&c=<id>&c=…`＝**最初の1つが Baseline、残りが Comp**（ラベルもそう表示される）。右上の「Clear baseline」で解除、右の **Experiment Details** パネルで baseline と比較対象を差し替えられる
- 表の構図: 左から **Input / Expected Output / run ごとに1列**。各 run のセルは **OUTPUT・SCORES（評価器ごとの値）・METADATA（Item ID / Observation）** の3段
- **Analytics タブは「Analytics Coming Soon（We are working on adding advanced analytics capabilities for experiments.）」＝未実装**

→ ch06 山場スクショ①の確定版候補 = `run-compare-4runs.png`（regression v0.1 で v004-r1 を baseline に v003 / gen2-composite / gen1-keyword を並べたもの。2行目の `it-db-index-003`＝キーワード詰め込みケースで **expected 0 に対し gen2/gen1 が 5、v003/v004 が 0** と世代が割れているのが1画面で見える）。

**不一致行を開いた状態**（`run-compare-row-detail.png`）: 行をクリックすると URL に `&peek=<item id>&traceId=…&observation=…` が付き、右から **Trace ペイン「Experiment Item: it-db-index-003」** が出る。中身は

- 左半分: **Observation ツリー**（`experiment-item-run` 8.16s → `grade_answer` → `guard-answer-nonempty` / `build-prompt` / `parse-structured-output` / `validate-business-rules`）と、run に付いた Score のバッジ（`answer_none… True` / `criterion_agr… 1.00` / `critical_case… True` `+4`）
- 右半分: **Preview / Scores / Log View** タブ、Input と Output のツリー表示（`_meta.grader` `guard_blocked` `latency_ms` `usage` まで見える）、上部に **Add to datasets / Annotate / Add comment**
- 最下部に **`v004-r1 Baseline` と `1/4` のページャ**＝**同じ case のまま run 間を送れる**

→ ch06: 「1件を掘る」動線がここで完結する（Trace 画面へ移動しなくていい）。**Annotate と Add to datasets が同じペインにある**＝ ch05（人間評価）と ch06 が UI 上で地続きであることを1枚で示せる。

**重要な訂正材料**: 「run 級の集計と case 級の並びが1画面に出る」は**成り立たない**。比較画面は case 級のみで、run 級の集計は **Experiments 一覧表の列**にある（`Experiment: # average_score (api)` / `# criterion_agreement_rate` / `# critical_case_pass_rate` / `# exact_match_rate` / `# mean_absolute_error`、item 級は `Ⓑ answer_nonempty (api)` などが `True: 8 False: 1` の形で集計表示）。**山場は2枚組**（一覧＝run 級 → 比較＝case 級）で構成するのが実物に忠実。

### 6. Select evaluators（`select-evaluators-dropdown.png`）

Dataset 詳細の Experiments タブ右上に常設。開くと**22 のテンプレート**＋末尾に **Create custom evaluator** と **Configure default model**:

Conciseness / Contextcorrectness / Contextrelevance / Correctness / Hallucination / Helpfulness / Out-of-Scope Request / Relevance / Toxicity / User Disagreement / User Distress / Answer Correctness / Answer Critic / Answer Relevance / Context Precision / Context Recall / Faithfulness / Goal Accuracy / Simple Criteria / SQL Semantic Equivalence / Topic Adherence Classification / Topic Adherence Refusal

→ ch07 の一等地。ch06 では「evaluator を後から Dataset に付けられる入口がある」ことだけ触れて ch07 へ送る。**「Configure default model」がドロップダウン内にある＝ここでも LLM connection が前提**（項目8へ接続）。

### 7. Run experiment ダイアログ（`run-experiment-dialog.png` / `run-experiment-ui-form.png`・**実行はしていない**）

最初の画面は**2択**:

- **via User Interface** — Test single prompts and model configurations via Langfuse UI.（Compare prompt versions / Compare model configurations / No code required）
- **via Webhook** — Set up an experiment webhook to start remote experiments from Langfuse. Your service receives the selected dataset and run config, executes the experiment, and posts results back.（Run custom evaluation logic in your service / Keep experiment results in Langfuse）

「via User Interface」の **Configure** を押すと**5段のフォーム**（**Prompt & Model / Dataset / Evaluators / Experiment run details / Review**）。1段目 Prompt & Model の Model 欄には

> **No LLM API key set in project. Add LLM Connection**

と出て**モデルが選べない＝UI 実験は LLM connection が必須**。

→ ch06: 「UI から実験を回す」入口は確かにあるが、**この学習キットの構成（ローカル LLM）では1段目で止まる**。項目8がその理由。**via Webhook の存在は本文で触れる価値あり**——「採点ロジックは自分のサービスに置いたまま、結果だけ Langfuse に集める」という第3の道で、キットのスクリプト方式と Langfuse の間を橋渡しする説明になる。

### 8. LLM connection でローカル LLM を登録できるか（`llm-connection-result.png`）

Settings → **LLM Connections**（初期状態 **None**）。**Add LLM Connection** のフォーム:

- **LLM adapter**（select）: `openai` / `anthropic` / `azure` / `bedrock` / `google-vertex-ai` / `google-ai-studio` / `other model`
- **Provider name**（コロン不可）/ **API Key**（「stored encrypted in your database」）
- **Show advanced settings** で **API Base URL**（「Leave blank to use the default base URL … OpenAI default: https://api.openai.com/v1」）/ Use Responses API / Extra Headers / Enable default models / Custom models

adapter=`openai`・provider name=`lm-studio-local`・API Key=ダミー・**API Base URL=`http://localhost:1234/v1`** で **Create connection** を押した結果:

> **Blocked hostname detected**（赤字。ボタン直下に表示）

**登録は拒否され、一覧は None のまま**（＝作成物なし。原状回復の削除は不要だった）。

→ ch08 実測の再現。**Langfuse の SSRF 対策が localhost 宛の base URL を弾く**ため、**読者環境（ローカル LLM）では Playground・UI 実験・LLM-as-a-judge が使えない**。これが「UI でできること → 足りない部分だけスクリプト」という ch06/ch07 の構成そのものの根拠になる。**スクショ1枚で決着がつく**ので、該当節はこの画像＋2行で済む。

## 後半のまとめ（ch06 v4 再構成への効き方）

1. **UI が主役にできる範囲が前半の想定より広い**: 置き場（Create new dataset＋JSON Schema）・積み方（4択）・見る場（Experiments 一覧の run 級集計／比較画面の case 級）まで素の UI で通る
2. **スクリプトが要る理由は2つに絞れた**: ①**item id を case_id にする**（UI 手入力・Trace 取り込みはどちらも UUID）②**採点器を手元で動かす**（Blocked hostname detected）
3. **Trace → Dataset は「便利な導線」ではなく「教材」**: 既定のまま進むと expected に自分の出力が入る。ch06 の参照点の議論に直結する
4. **山場スクショは2枚組に修正**（Experiments 一覧＝run 級 → 比較画面＝case 級）。1枚で両方は出ない
5. **Analytics タブは未実装**——「集計は UI で見られる」と書くときは Experiments 一覧の列を指すこと
