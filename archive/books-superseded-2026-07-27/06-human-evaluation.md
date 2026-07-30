<!-- superseded 2026-07-27: 再設計(handoffs/2026-07-27-eight-chapter-redesign.md)により config.yaml から除外。後継: 05-monitoring→08-monitoring、06-human-evaluation→04-human-evaluation、08-prompt-management→05-prompt-management、09-datasets-and-experiments→06-datasets-and-experiments。このファイルは削除してよい -->
---
title: "人間評価から基準を育てる"
---

<!-- source_ids: LF-EVAL-005, LF-SCORE-003, PAPER-IAA-001, LF-YT-008 -->

## 人間の採点も最初から正解ではない

自由記述回答では、同じルーブリックを読んでも評価者が違う点数を付けることがあります。

```text
評価者A: 3点
評価者B: 4点
```

この不一致を、どちらかのミスとしてすぐ消すのは危険です。次の問題を示しているかもしれません。

- ルーブリックが曖昧
- 部分点の境界がない
- 設問自体に複数の妥当な解釈がある
- 回答が想定外だが正しい
- 評価者への説明が不足

## Datasetの状態を分ける

本書では、最初に集めたデータを Golden set と呼びません。

```text
raw
  ↓
candidates
  ↓
annotated
  ↓
adjudicated
  ↓
regression / holdout
```

- `candidates`: 評価へ使えそうだが、ラベルは未確定
- `annotated`: 一人以上が評価した
- `adjudicated`: 不一致や曖昧さを確認し、裁定した
- `regression`: 継続的に壊したくないケース
- `holdout`: 日常の Prompt 改善では見ない最終確認用

## Annotation Queueの役割

Annotation Queue は、ドメイン専門家が Trace、Observation、Session を順番に確認し、Score、comment、corrected output を追加するための仕組みです。

本書のケースでは、次を記録したいと考えています。

```text
専門家の点数
一致カテゴリ
不足している論点
判定理由
望ましいフィードバック例
評価不能フラグ
```

corrected output は「モデルが出すべきだった出力」の候補になりますが、一人の修正版を即座に唯一の正解にしません。

## 小さなパイロットから始める

最初から数千件をアノテーションするのではなく、失敗モードが異なる少数ケースを複数人で評価します。

1. ルーブリック v0 を作る
2. 2人以上が独立評価する
3. 不一致を分類する
4. ガイドラインを更新する
5. 同じまたは新しい小規模サンプルで再評価する
6. 基準が安定したケースを裁定する

この反復自体が Dataset を育てます。

## 一致率を過信しない

単純一致率が高くても、ほとんどの回答が同じカテゴリなら簡単に高くなります。Cohen's Kappa や F1 などを使う場合も、サンプル数、カテゴリ偏り、正例の定義を確認します。

一致度は評価基準の妥当性を証明するものではありません。二人が同じ誤解をしている可能性もあります。

## 手元の素材

- `datasets/annotations/round-001/annotator-a.jsonl` と `annotator-b.jsonl`
- `datasets/annotation-guideline.md`
- `datasets/adjudication-guideline.md`

まず架空のアノテーションを比較し、どの不一致がルーブリック問題かを考えます。実際の専門家データではありません。

## 著者の判断

人間評価を Judge の正解ラベルとして使う前に、人間同士の不一致を理解する必要があります。Judge の精度だけを改善しても、基準自体が揺れていれば意味がありません。

## 次章へ

基準がある程度見えたら、人間だけでは全件を評価できない問題が出ます。次は LLM-as-a-Judge を導入し、人間基準へ校正する方法を考えます。

## 参考資料

- [Annotation Queues](https://langfuse.com/docs/evaluation/evaluation-methods/annotation-queues)
- [Score Analytics](https://langfuse.com/docs/evaluation/scores/score-analytics)
