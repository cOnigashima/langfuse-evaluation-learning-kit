<!-- superseded 2026-07-27: 再設計(handoffs/2026-07-27-eight-chapter-redesign.md)により config.yaml から除外。後継: 05-monitoring→08-monitoring、06-human-evaluation→04-human-evaluation、08-prompt-management→05-prompt-management、09-datasets-and-experiments→06-datasets-and-experiments。このファイルは削除してよい -->
---
title: "Promptを管理して変更を追跡する"
---

<!-- source_ids: LF-PROMPT-001 -->
<!-- TODO-VERIFY: 章の source_ids は未確定。journeys/ch08 を回すときに確定する -->

:::message
この章は下書き（scaffold）です。ローカルの prompts/ は確認済みですが、Langfuse Prompt Management への同期は未実施です。実測は UI/SDK を触ってから埋めます。
:::

## この章で解く問題

「Prompt を変えて良くなった」を、後から誰でも再現・比較できるか。バージョンも変更理由も残らない Prompt 運用では、評価結果とプロンプトの対応が切れます。

## ケース

採点アプリの system prompt を v001 → v002 → v003 と変えてきた（`prompts/` に履歴あり）。各版がどの Experiment のどの Score に対応するかを追えるようにしたい。

## 先に立てた仮説

- Prompt version を Trace の metadata に必ず残せば、劣化の原因切り分けが速くなる
- ローカル正本と Langfuse-hosted のどちらを正本にするかは、双方向同期の前に決めないと事故る

## 今回使うデータ

- `prompts/registry.json` と各 `CHANGELOG.md`
- `prompts/<purpose>/vNNN.md`

## 操作・実装

`[TODO-VERIFY]` Langfuse Prompt Management へ v003 を登録し、label（production など）を切り替える流れを実機確認する予定。

## 実行結果

`[TODO-VERIFY]` 未測定。

## 予想と違ったこと

`[TODO-VERIFY]` 未測定。

## Langfuse の概念として整理する

Prompt は「バージョン管理された文字列」であり、label で production / staging を切り替え、rollback もできます。評価（Score/Experiment）と結びつけて初めて、変更の良し悪しが言えます。

## どの場面で使うか

- 複数人・複数環境で Prompt を運用するとき
- 変更影響を Experiment で比較したいとき

## 使わないほうがよい場面

- Prompt が1つで変更頻度も低い初期段階。registry と CHANGELOG だけで足りることもあります。

## 公式資料と動画

- `[TODO-VERIFY]` Prompt Management の公式ページ URL を registry へ登録
- 参考: Guides の "Prompt management" Cookbook 群

## 著者の判断

`[OPINION]` ローカルと Langfuse のどちらを正本にするかは、ADR（`authoring/decisions/`）で先に決める。双方向同期を作る前に方針を固定する。

## 読者が試す課題

- 自分の Prompt 変更履歴を registry 形式で1つ書き出す

## まだ残っている問い

- ローカル正本 vs hosted 正本、どちらを選ぶか
- label 運用（production/staging）の最小ルール
