---
title: "CI/CDと本番監視で評価を回し続ける"
---

<!-- source_ids: TODO-VERIFY -->

:::message
この章は下書き（scaffold）です。CI 連携と本番監視の実測はまだありません。仮説・予定として書き、実行後に `reports/` へ記録します。
:::

## この章で解く問題

評価を「一度やって終わり」にせず、変更のたびに自動で回す仕組みにできるか。回帰（regression）を防ぎ、本番の変化に継続的に気づく段です。本書のループを閉じる最終章です。

## ケース

採点アプリの Prompt / コードを変えるたびに、regression set に対する Experiment を CI で自動実行し、critical case が落ちたらマージを止めたい。

## 先に立てた仮説

- critical_case_pass_rate を CI のゲートにすると、危険な変更を早期に止められる
- holdout は日常の CI では見ず、最終確認だけに使うほうが過学習を避けられる

## 今回使うデータ

- `datasets/regression/it-training-regression-v0.1.jsonl`
- `experiments/definitions/` の定義

## 操作・実装

`[TODO-VERIFY]` GitHub Actions などで `npm run lab:local`（将来は Experiment Runner）を実行し、閾値割れで fail させる予定。

## 実行結果

`[TODO-VERIFY]` 未測定。ローカル baseline は `reports/experiments/examples/local-baseline-v0.1.md` にあり、critical case pass は現状 0.0%（意図的な教材）。

## 予想と違ったこと

`[TODO-VERIFY]` 未測定。

## Langfuse の概念として整理する

CI/CD for Experiments は、オフライン評価（Dataset + Experiment）を変更フローに組み込む段。本番監視（Online）と合わせて、`本番で見つける → Dataset へ → 比較 → 出す → また観測` のループを閉じます。

## どの場面で使うか

- チームで継続的に Prompt / モデルを変えるとき
- 回帰を人手チェックに頼りたくないとき

## 使わないほうがよい場面

- regression set がまだ育っていない段階。守るべきケースが定義されていないと、ゲートが形骸化します。

## 公式資料と動画

- `[TODO-VERIFY]` Guides "CI/CD for Experiments" の URL を registry へ登録

## 著者の判断

`[OPINION]` 最初のゲートは1つ（critical case）に絞る。指標を増やすより、落ちたら止まる1本を確実に回す。

## 読者が試す課題

- 自分の regression set から「絶対に落としたくない」1ケースを選ぶ

## まだ残っている問い

- 閾値をどう決め、いつ見直すか
- holdout をどの頻度で使うか
