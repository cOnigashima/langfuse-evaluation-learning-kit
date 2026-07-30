---
title: "Promptを管理して変更を追跡する"
---

<!-- source_ids: LF-PROMPT-001, LF-PROMPT-002, LF-METRICS-002 -->
<!-- status: scaffold（2026-07-27 再設計。旧08章の scaffold を新05として再配置。設計は journeys/ch05.md。実測は UI/SDK を触ってから埋める） -->

:::message
この章は下書き（scaffold）です。ローカルの prompts/ は確認済みですが、Langfuse Prompt Management への同期は未実施です。
:::

## この章で解く問題

前の章で参照点ができました。**やっと、直しに行けます。**

まず前段ガードをコードで足します（空回答を LLM に渡さず0点にする——03章の教訓「この失敗は防げるが、次の未知の失敗は事前にコード化できない」の実装）。次にプロンプトを直します。v002、v003……と版が増えます。

<!-- 方針（2026-07-27 確定）: 調整で見るのは regression 9件のみ。holdout には触れない。「調整に使ったデータで評価してはいけない」（06章）の教材を焼かないため -->

直すたびに regression 9件を流し、参照点と突き合わせる——3周した頃にこうなります。「さっき良かったのは v002 だったか、v003 だったか。」

Score は残っています（04章）。しかし、**その Score を生んだプロンプトが残っていません。** バージョンも変更理由も残らない Prompt 運用では、評価結果とプロンプトの対応が切れます。

## ケース

採点アプリの system prompt を v001 → v002 → v003 と変えてきました（`prompts/` に履歴あり）。各版がどの実行のどの Score に対応するかを追えるようにします。

## 先に立てた仮説

- Prompt version が Trace に自動で紐づけば、劣化の原因切り分けが速くなる
- ローカル正本と Langfuse-hosted のどちらを正本にするかは、双方向同期の前に決めないと事故る

## 今回使うデータ

- `prompts/registry.json` と各 `CHANGELOG.md`
- `prompts/<purpose>/vNNN.md`

## 操作・実装

`[TODO-VERIFY]` 前段ガード実装 → v002 作成 → regression 9件で参照点と突合（非公式比較。不安を journal に記録）→ Langfuse Prompt Management へ登録 → label（production 等）切替 → Trace から使用版を確認 → ロールバック → 正本の ADR。

## 実行結果

`[TODO-VERIFY]` 未測定。

## 予想と違ったこと

`[TODO-VERIFY]` 未測定。

## Langfuse の概念として整理する

Prompt は「バージョン管理された文字列」であり、label で production / staging を切り替え、rollback もできます。`observationPromptName` / `observationPromptVersion` が score の集計次元として実在するため `[SOURCE]`、hosted 管理にした瞬間「プロンプト版ごとのスコア」が切れるようになります。評価（Score / Experiment）と結びつけて初めて、変更の良し悪しが言えます。

なお、この章で管理するプロンプトは採点する側（層1）だけです。07章でもう一種類のプロンプトが、この同じ仕組みに入ってきます。

## どの場面で使うか

- 複数人・複数環境で Prompt を運用するとき
- 変更影響を Experiment で比較したいとき（06章へ）

## 使わないほうがよい場面

- Prompt が1つで変更頻度も低い初期段階。registry と CHANGELOG だけで足りることもあります。

## 著者の判断

`[OPINION]` ローカルと Langfuse のどちらを正本にするかは ADR で先に決める。双方向同期を作る前に方針を固定する（採番は再設計 ADR との競合を確認すること）。

## 読者が試す課題

- 自分の Prompt 変更履歴を registry 形式で1つ書き出す

## まだ残っている問い

- ローカル正本 vs hosted 正本、どちらを選ぶか
- label 運用（production / staging）の最小ルール
- Prompt の config にモデルパラメータをどこまで載せられるか `[TODO-VERIFY]`

## 次章へ

版は追えるようになりました。すると当然、こう言いたくなります——「v002 と v003、どちらが良いのか」。手作業の突合では、前回と同じ条件で比べたか自信が持てません。比べ方そのものを固定する章へ進みます。
