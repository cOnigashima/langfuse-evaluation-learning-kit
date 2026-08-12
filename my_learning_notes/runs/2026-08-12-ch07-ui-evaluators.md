# 実測: ch07 UI Evaluators — ローカル LLM で Judge を UI 常駐させる（共作ラップ）

- 実行日: 2026-08-12（著者操作・Cowork 共作セッション。著者が UI と terminal を操作、Claude は道案内と裏取り）
- 環境: Langfuse **v4.1.0**（`http://localhost:3000`・project `Grading Assistant`）× LM Studio `gemma-4-e4b-it-mlx`
- 前提: **LLM connection がローカル LLM で開通済み**（2026-08-11 著者作業。`LANGFUSE_LLM_CONNECTION_WHITELISTED_HOST` を `docker-compose.override.yml` で web / worker に注入・base URL `http://host.docker.internal:1234/v1`。経緯は eval-lab `.authoring/HANDOFF.md` 2026-08-11 項）
- スクショ 13枚: `assets/ch07/`（本ファイル末尾の一覧）

## 何をしたか（ハッピーパス一周）

1. Evaluation → **Evaluators** → Create Evaluator
2. テンプレ **Correctness** を選択（Use existing 側）
3. LLM connection: 登録済みの lm-studio / gemma-4-e4b-it-mlx がそのまま使えた（旧環境で止まった場所を通過）
4. Run Evaluator 画面で対象・変数を設定 → **Execute**
5. `npm run lab:llm` で新しい採点 36 trace を送信 → **Judge が自動発火、Score `Correctness from ui` が採点の Generation に付いた**
6. Evaluation → **Scores** で判定 34 件を一覧確認 → Evaluator を停止（**Evaluators 一覧のトグルで OFF**・著者確認）

## 確認できたこと（すべて `[MEASURED]`・2026-08-12・v4.1.0）

### 作る側

1. **ウィザードは3 step**: 「1. Select Evaluator → 2. Set up LLM connection → 3. Run Evaluator」。入口は2系統ある: **Create from scratch**（LLM as a judge evaluator・プロンプト白紙・変数は自分で命名）と **Use existing**（テンプレ22種）
2. テンプレ22種はアイコンが2系統: Langfuse managed 11種（Conciseness〜User Distress）＋ **Ragas 由来 11種**（Answer Correctness / Faithfulness / Context Precision 等・オレンジ三角）
3. **LLM connection にローカル LM Studio が使える**。Create from scratch の step 2 に Provider `lm-studio` / Model name `gemma-4-e4b-it-mlx` が出て Save and continue が通る。「Use default evaluation model」の既定にも同モデルが表示（ch07 v1 の「読者環境では繋げない」は前提ごと失効。ただし素の compose では今も Blocked hostname detected＝許可設定は必須）
4. **Generated Score Name は編集可**（既定はテンプレ名。今回 `Correctness from ui` に変更＝出所が Scores 一覧で見分けられる）
5. 対象設定: **Run on = Observations / Experiments の2択**＋「Run on live incoming observations」トグル。Filter（Type / Environment / ほか）＋ **Sampling スライダー（0〜100%）**
6. **Filter の既定は「Environment none of〔langfuse-* 内部環境6つ〕」**。正体は自己ループ防止（Judge の実行 trace 自体に Judge が発火するのを防ぐ除外）。今回は「any of `default`」に変更して運用
7. 変数の対応付け（Variable mapping）: テンプレ変数（Correctness は `{{query}}` `{{generation}}` `{{ground_truth}}`）ごとに **Object Field（Input / Output 等）＋ JsonPath（任意）** を指定。**プレビューは直近24時間のフィルタ一致データで実プロンプトを合成**して見せる（データが無いと「No trace data found」）
8. 対応は {{query}}→Input / {{generation}}→**Output** / {{ground_truth}}→Input とした（捏造チェックとしては答案=Input が根拠になるため意味も整合）

### 走る側

9. **発火は ingest 時・新着のみ**。Execute 前に送った 12+24 件には付かず、Execute 後の `lab:llm` 送信分に付いた。公式も明記: 「At ingest time, each observation is evaluated against your filter criteria」。過去分は **Backfill Historical Observation Scores**（Traces で行選択 → Actions → Evaluate）が別経路として文書化されている `[SOURCE]`（[LLM-as-a-Judge](https://langfuse.com/docs/evaluation/evaluation-methods/llm-as-a-judge)・2026-08-12 確認）
10. **gen1 / gen2（関数の採点器）の grade_answer も GENERATION 型**のため、Type=GENERATION のフィルタでは 36 件全部が対象になった（LLM 採点だけに絞るなら Provided Model Name 等で追加フィルタが要る）
11. **判定 Score は採点の Generation に Observation 単位で付く**（grade_score と Correctness from ui が同じ Scores 欄に並ぶ）。公式推奨の Observation 単位と一致
12. **Judge の実行自体が trace になる**: `Execute evaluator: Correctness` という trace が **専用環境 `langfuse-llm-as-a-judge`** に記録され、Target Trace リンクで判定先へ飛べる。評価する側も Trace で掘れる
13. 36 件中 34 件に Score 付与を確認（残りは処理中または下記 ERROR）

### コラム・付録行き（本筋に混ぜない）

- **範囲外スコアがそのまま記録される**: テンプレは「0〜1 の連続値」と指示しているのに、gemma-4-e4b は 3.00 や **500.00** を返し、Langfuse は検証も clamp もせず Score として保存した。3.00 は採点の点数（5段階）のオウム返しの疑い。**UI は「作って動かす」までで、「判定が信用できるか」は見てくれない**＝校正（スクリプト経路）の必然性はここに残る
- **Judge 自身の失敗も再現**: `chat gemma-4-e4b-it-mlx` が ERROR（2m00s）の Execute trace が1件。スクリプト経路の judge_error と同型（評価する LLM も採点する LLM と同じ失敗をする）
- Judge の呼び先は採点と同じ LM Studio なので、採点 run と Judge が同じモデルに並んで体感が遅くなる

## ch07 本文への効き方

- **「まず素の形」節は全面書き換え**: 旧「UI に機能はある→SSRF で繋げない→だからスクリプト」は失効。新しい流れ＝**作る→勝手に走る→Scores で見る→止める**のハッピーパス（読者は setup 手順の許可設定が前提。素の状態では Blocked hostname detected で止まることを1〜2文残す）
- **「いつ・どこで・どうやって見るのか」を本文に明記**（著者FB）: 仕込むのは1回／走るのは新着が届くたび自動／見るのは Evaluation → Scores（まとめて）と Trace 詳細（1件掘る）の2箇所。スクリプト経路との対比＝「実験を回したときだけ」vs「データが届くたび」
- **スクリプト経路の必然性の柱を差し替え**: 「繋げないから」→「**校正が UI に無いから**」（範囲外スコアが素通りする実物つき。詳細はコラムへ）
- 用語: Judge と裁定（adjudication）の呼び分けを冒頭で明示（著者が混同しかけた実績あり。本文反映済み 2026-08-12）
- Score type に Categorical があり、judge-v001 の4値判定は UI でも再現できる形（次の実験候補。今回は未実施）

## スクショ一覧（assets/ch07/・2026-08-12 撮影・ダークモード＝公開前に Playwright で撮り直し対象）

本文候補（ハッピーパス順）: `evaluators-get-started.png` → `create-evaluator-llm-connection.png` → `variable-mapping-correctness-template.png` → `trace-correctness-score-on-generation.png`（山場）→ `scores-correctness-from-ui.png`
コラム用: `trace-correctness-500-out-of-range.png` / `execute-evaluator-trace-error.png`
補助: `run-experiment-ui-or-webhook.png` / `ui-experiment-item-detail.png` / `create-evaluator-define-custom.png` / `evaluator-run-on-filter-sampling.png` / `variable-mapping-no-data.png` / `evaluator-setup-before-execute.png`

## 残り・次の手番

- **著者の読了ライン: 「使う前に検収する: Judge を人間の点と突き合わせる」の手前まで**（校正の節から先は未読・2026-08-12 著者申告）。校正節の実測値はどのみち旧環境で差し替え前提なので、次回は**読みながらスクリプト経路を実走**（lab:register-prompts → run-judge → judge-agreement）するのが正順
- 本文「まず素の形」節の書き換え（上記の方針で。著者と骨組み合意してから）
- スクリプト経路の校正（judge-v001 の再実測）は未着手。新環境では v004 相当が it-sql-003 に 3 を返すため「7/7 全一致」が崩れる見込み＝物語の書き換え前提（本文 status コメント参照)
- Backfill（Traces → Actions → Evaluate）は未実施。試すなら最初の 12 件が相手
- 今朝の UI 実験（Prompt it-training-grader-v4 × regression v0.1・env `langfuse-prompt-experiment`）の扱いは別途（ch06 の UI 実験節との整合）
