# ch06 UI 棚卸し — Langfuse 上でできることを全部見る（実測ミニセッション）

作成 2026-08-10（ch06 著者FB「ラボの CLI が主役になっている。Langfuse 上でできることは他にないのか？」を受けて）。目的: **v4.1.0 の UI で Dataset & Experiment 周りに何ができるかを棚卸しし、ch06 を「UI でできること → 足りない部分だけスクリプト」の順に再構成する材料を持ち帰る**。この章の再構成そのものはこのセッションではやらない（棚卸し結果を Cowork 側セッションへ渡す）。

- 実行環境: eval-lab リポジトリ・Langfuse v4.1.0（ローカル）・LM Studio `gemma-4-e4b-it-mlx`。**読者基準（16GB・ローカル LLM）で「できる／できない」を判定する**
- 記録先: `my_learning_notes/runs/2026-08-10-ch06-ui-inventory.md`（経路テキスト＋バージョン＋確認日＋`[MEASURED]`。エラーは文言ごと記録）
- スクショ素材: `my_learning_notes/assets/ch06/` へ（確定版の選定は後工程）
- 書き戻し規律: CONTEXT / AUTHORING / REVISIONS は編集直前に現物を再読。実装の気づきは eval-lab `.authoring/HANDOFF.md` へ

## 棚卸し項目（各項目、経路・できること・できないこと・スクショ1枚）

1. **Datasets の空状態4択の中身**。新規 Dataset（`sandbox-qa` を流用可）で item 0件時に出る4つの選択肢を1つずつ開き、名称と機能を確認する。特に CSV 取り込みと「既存 Trace からの取り込み」の有無。CSV があれば regression 9件の CSV 化がスクリプト無しで済むかまで見る
2. **Trace → Dataset の導線**。Tracing の Trace / Observation 詳細に「Add to dataset」的な操作があるか。あるなら `grade_submission:*` の Trace を1件、テスト用 Dataset に積み、**入った item の input / expected output に何が入るか**を確認する（本番の答案を正解列の候補に積む導線の実物。ch06「組み込むなら」と Corrected Output の文脈に直結）
3. **UI から Experiment を実行できるか**。Dataset 詳細の Run experiment（v4）で何が要求されるか（プロンプト選択・モデル・LLM connection）。**LM Studio（localhost）の LLM connection 登録を試し、SSRF ガードで弾かれるかを再確認**（Monitoring 章再走時の実測の再現。エラーメッセージを記録）。弾かれたら「UI の Experiment 機能はあるが読者環境では使えない」が確定し、本書がスクリプト経路である理由の実測になる。もし回せる道があれば sandbox-qa で1回回す
4. **Experiments タブ・比較画面で UI だけでできること**。run の選択比較・Scores の表示とチャート・フィルタ・run への annotation の可否。比較画面から個別 Trace へ降りる動線
5. **Dataset item の編集とタイムスタンプ版**。UI で item を編集 → Dataset の版がどう見えるか。編集した item で過去 run の表示が変わるか（変わらないことの確認も価値がある）
6. **SDK 実行の run が UI にどう見えるか**。`lab:experiment` で作った run と、UI 起点の操作の見え方の差（あれば）

## 判定の書き方

- 「できる」は操作して確認したものだけ（`[MEASURED]`）。メニューを見ただけなら「入口はある・未実行」と書き分ける
- 「できない」は**このバージョン・この環境で**の話として書く（SSRF ガードのような環境条件は条件ごと記録）
- 各項目に「ch06 のどこに効くか」を1行（例: 4択の CSV → 登録スクリプトの必然性が崩れる/残る）

## 出口

1. runs へ記録（上記フォーマット）
2. CONTEXT 二周目トラッカー ch06 行に「UI 棚卸し済・再構成待ち」を1行追記（現物再読の上で）
3. 結果の要約を著者へ（著者はそれを Cowork の ch06 セッションに貼る → ch06 v4 の UI 主軸再構成はそちらで実施。**再構成時の確定事項**: 冒頭に「採点器＝点を付ける側（キーワード関数も LLM も）」「evaluator＝答え合わせ役」の呼び分け定義を置く）
