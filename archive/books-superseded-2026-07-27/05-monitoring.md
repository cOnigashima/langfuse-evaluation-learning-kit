<!-- superseded 2026-07-27: 再設計(handoffs/2026-07-27-eight-chapter-redesign.md)により config.yaml から除外。後継: 05-monitoring→08-monitoring、06-human-evaluation→04-human-evaluation、08-prompt-management→05-prompt-management、09-datasets-and-experiments→06-datasets-and-experiments。このファイルは削除してよい -->
---
title: "MonitoringとダッシュボードでLLMアプリの変化に気づく"
---

<!-- source_ids: LF-EVAL-003 -->
<!-- TODO-VERIFY: 章の source_ids は未確定。journeys/ch05 を回すときに確定する -->

:::message
この章は下書き（scaffold）です。まだ実測がありません。本文中の「実行結果」「予想と違ったこと」は、Langfuse UI を実際に触ってから埋めます。それまでは仮説・予定として書きます。
:::

## この章で解く問題

本番に出したあと、「いつの間にか品質が落ちていた」に気づけるか。Trace と Score を貯めるだけでは、変化に気づく仕組みにはなりません。この章は、採点アプリの品質・コスト・失敗率を継続的に観測する段を扱います。

## ケース

架空の社内IT研修・自由記述採点アプリを1週間運用したと想定します。日ごとに、採点の一致率、format_valid の失敗率、平均レイテンシ、平均コストがどう動くかを見たい。

## 先に立てた仮説

- 特定の設問カテゴリで format_valid が落ちる日が出る
- Prompt を変えた直後にコストが跳ねる
- 一致率の低下は、単純な平均より「日次の分布」で先に見える

## 今回使うデータ

- `reports/experiments/` のローカル baseline（オフライン）
- Langfuse に送信した本番相当 Trace（オンライン、`[TODO-VERIFY]` 未送信）

## 操作・実装

`[TODO-VERIFY]` Langfuse Cloud のダッシュボードで、次を作る予定。

- Score の時系列（grading_agreement, format_valid）
- コスト・トークンの推移
- タグ別（設問カテゴリ別）の絞り込み

## 実行結果

`[TODO-VERIFY]` 未測定。UI を触ったら確認日・手順・スクリーンショットの扱いを `reports/learning/` に残す。

## 予想と違ったこと

`[TODO-VERIFY]` 未測定。

## Langfuse の概念として整理する

Monitoring は「新しい評価手段」ではなく、**すでにある Score / Trace を時間軸と集計軸で見る段**です。Online evaluation（本番 Trace への継続評価）とダッシュボードは、この段の中心です。

## どの場面で使うか

- 本番で未知の失敗を早期に見つけたいとき
- Prompt / モデル変更後の劣化を継続監視したいとき

## 使わないほうがよい場面

- 評価対象（何を失敗とみなすか）がまだ言語化できていない段階。ダッシュボードを先に作っても、見る指標が決まっていなければ判断は増えません。

## 公式資料と動画

- [Evaluation Overview](https://langfuse.com/docs/evaluation/overview)
- `[TODO-VERIFY]` Dashboards / Online Evaluation の公式ページ URL を registry へ登録

## 著者の判断

`[OPINION]` 学習段階では、まず4章の Score を固めてからこの章に来る順にする。監視の箱より、監視する指標の定義が先。

## 読者が試す課題

- 自分のアプリで「最初に監視すべき指標」を3つだけ挙げる

## まだ残っている問い

- 大量 Trace から異常を見つける最初の指標は何か
- アラートの閾値をどう決めるか
