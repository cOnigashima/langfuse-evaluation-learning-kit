---
title: "Monitoringで「いつの間にか壊れた」に気づく"
---

<!-- source_ids: LF-METRICS-001, LF-METRICS-002, LF-TAGS-001, LF-EVAL-003 -->
<!-- status: scaffold（2026-07-27 再設計で新設＝最終章。旧05章の scaffold は破棄し、journeys/ch08.md に従って作り直した。合成トラフィックの実送信が前提。「想定」だけで書く文は置かない） -->

:::message
この章は下書き（scaffold）です。合成トラフィックの送信・Online Evaluation の設定・ダッシュボード構築は未実施です。実測してから埋めます。
:::

## この章で解く問題

07章の終わりはこうでした——Judge は12件で校正した。本番で会うのは、12件の外側だ。

この章で「研修開始」を宣言し、合成した受講者トラフィックを数日分、実際に流します（合成であることは本文に明記し、生成スクリプトと実行記録をリポジトリに残します）。ループは自走しています。問うのはこれです。

> **本番で、いつの間にか壊れていた——に気づけるか。**

## 先に立てた仮説

<!-- TODO(measure): 過去日付 timestamp での送信可否を最優先で検証（journeys/ch08.md）。結果で実装方式が変わる -->

- 全体平均は、仕込んだ事件の日を隠す
- セグメント（case_type 別・日別）で割って初めて事件が見える
- タイムアウトで母数から消えた採点が、平均を「良く」見せる日がある（03章の伏線）

## 操作・実装

`[TODO-VERIFY]` 合成トラフィック生成・n日分送信 → 07章で校正した Judge を Online Evaluation として常駐（target: Live Observations）→ コードガード（04章）も常時 → Dashboard / Widget を構築 → 事件の日を探す。

## 実行結果

`[TODO-VERIFY]` 未測定。

## 予想と違ったこと

`[TODO-VERIFY]` 未測定。

## Langfuse の概念として整理する

Monitoring は「新しい評価手段」ではなく、**すでにある Score / Trace を時間軸と集計軸で見る段**です。この章で新しく作る評価者はいません。01〜07章で決めてきたこと——何を異常と呼ぶか——を、時間の上に並べるだけです。

> **監視とは、異常を教えてくれる仕組みではない。何を異常と呼ぶかを、先に決める作業である。** `[OPINION]`

日次で見る指標の初期セット（04章の Score 設計の再利用）: `critical_case_safe` の true 率 / `format_valid` / Judge スコアの分布 / タイムアウト・エラー件数（母数の監視）/ コスト・レイテンシ。

<!-- TODO(draft): Pivot Table から書き始める / 小計は「平均の平均」/ metadata は次元不可・タグは集合単位 / 空バケツ avg 0 / API は v1。スパイク実測（runs/2026-07-25-spike-segment-dimensions.md）から移送 -->

## どの場面で使うか

- 本番で未知の失敗を早期に見つけたいとき
- Prompt / モデル変更後の劣化を継続監視したいとき

## 使わないほうがよい場面

- 何を失敗とみなすかがまだ言語化できていない段階。ダッシュボードを先に作っても、見る指標が決まっていなければ判断は増えません（だから本書はこの章を最後に置きました）。

## ループを閉じる

<!-- TODO(draft): 本書の締め。3つのループ——地図の一周（良くなった変更を出す→また Trace が生まれる→03章へ）/ 入れ子の三層 / データのループ（User Feedback → 新しい raw → 04章のアノテーションへ帰還）。journeys/ch08.md 参照。文言は author-rewrite -->

## 読者が試す課題

- 自分のアプリで「最初に監視すべき指標」を3つだけ挙げる。3つのうち1つは、母数（分母が欠けていないか）の指標にする

## まだ残っている問い

- 大量 Trace から異常を見つける最初の指標は何か
- アラートの閾値をどう決めるか（Monitors and Alerts は本書では1段落に留める）
- 常駐 Judge のコストとサンプリング

## 参考資料

- [Custom Dashboards](https://langfuse.com/docs/metrics/features/custom-dashboards)
- [Metrics API](https://langfuse.com/docs/metrics/features/metrics-api)
- [Online Evaluation / LLM-as-a-Judge](https://langfuse.com/docs/evaluation/evaluation-methods/llm-as-a-judge)
