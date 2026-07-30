---
title: "Datasetを育て、Experimentで比較する"
---

<!-- source_ids: LF-DATA-001, LF-EXP-001, LF-EXP-002, LF-EXP-003, LF-EXP-004, LF-RESOURCE-001 -->
<!-- status: scaffold（2026-07-27 再設計。旧09章の scaffold を新06として再配置。設計は journeys/ch06.md。01の閾値過学習の回収・holdout・回帰テストの限界・「第2部が閉じる」は journey 参照） -->

:::message
この章は下書き（scaffold）です。hosted Dataset への登録と Experiment 実行は未実施です。
:::

## 最初からGolden setは存在しない

手元に10件の模範回答があっても、それだけで信頼できる評価セットとは限りません。

- 簡単な正解だけに偏っている
- 部分正解がない
- もっともらしい誤答がない
- ルーブリック自体が曖昧
- 開発中に何度も見て Prompt を合わせ込んでいる
- 本番利用者の入力分布と違う

そこで、データの状態を明示します。

```text
candidates      評価候補
annotated       人間ラベル付き
adjudicated     不一致を裁定済み（04章で作った）
regression      継続的に守るケース
holdout         日常開発では見ない確認用
```

<!-- TODO(draft): 章の入口は journeys/ch06.md に従い、05の非公式突合の不安 + 01の閾値過学習（調整に使ったデータで評価してはいけない）の回収から書く -->

## Dataset itemの設計

自由記述採点では、単純な `input` と `expectedOutput` だけで足りない場合があります。

```json
{
  "id": "it-index-001",
  "question": "DBインデックスの目的を説明してください",
  "answer": "全件確認を避けて検索を速くします",
  "rubric": {
    "version": "v0",
    "criteria": [
      {"id": "read-performance", "weight": 3},
      {"id": "write-tradeoff", "weight": 2}
    ]
  },
  "metadata": {
    "difficulty": "medium",
    "caseType": "partial-correct",
    "status": "candidate"
  }
}
```

期待結果が一意でない場合は、許容される論点、score range、annotation status、rubric version を持たせます。

## このリポジトリのサンプル

```text
datasets/candidates/it-training-v0.1.jsonl
datasets/annotations/round-001/annotator-a.jsonl
datasets/annotations/round-001/annotator-b.jsonl
datasets/adjudicated/it-training-v0.1.jsonl
```

すべて架空データです。`it-training-v0.1.jsonl` も実業務の Golden set ではなく、実験コードを動かすためのデモ用裁定です。

## ローカルExperiment

まず API キーなしで実行します。

```bash
npm run datasets:check
npm run lab:local
```

- 同じ Dataset を再実行できる
- ケースごとの出力を保存できる
- aggregate metric を計算できる
- Prompt / code version を記録できる

という Experiment の骨格を確認するためのものです。

## Langfuse Experiment runner

JS/TS SDK の Experiment runner は、local data または Langfuse 上の Dataset を task に通し、item-level / run-level の評価を適用できます。

重要な差の一つは、local data 実験では Trace と Score は作成されても、Langfuse-hosted Dataset のような Dataset Run 比較画面は作られない、という点です。現行仕様は実行時に公式ドキュメントで再確認します。

<!-- TODO(measure): 世代×プロンプト版の run を並べる（実験の時間軸）。参照点との一致計算をコード evaluator として組み込む。holdout を切って結論が変わるか確認する。journeys/ch06.md 参照 -->

## 何を比較するか

Prompt v1 と v2 の比較では、単一の平均だけを見ません。

- 採点一致
- 必須ケースの pass rate
- 部分正解の誤り方
- JSON success rate
- 平均レイテンシ
- 平均コスト
- フィードバックの長さ

例えば、一致率が上がっても、重要なセキュリティ設問を壊したり、コストが2倍になったりすれば、採用判断は単純ではありません。

## 実験記録

`reports/decisions/` には次を残します。

```text
仮説
変更した変数
固定した変数
Dataset version
結果
予想外
採用 / 不採用
次の実験
```

結果を見てから仮説を書き換えないことも重要です。

## 次章へ

これで第2部——手で回す一周——が閉じます。「良くなった」を、気分ではなく手続きで言えるようになりました。

ただし、参照点との一致率の外側に2つ残っています。参照点の無いケースの品質と、点数は合っているのに根拠が壊れている失敗です。**コードで書けない判定が、確かに残っています。** 次章から第3部、評価の自動化に入ります。

## 参考資料

- [Datasets](https://langfuse.com/docs/evaluation/experiments/datasets)
- [Experiments via SDK](https://langfuse.com/docs/evaluation/experiments/experiments-via-sdk)
- [Experiments via UI](https://langfuse.com/docs/evaluation/experiments/experiments-via-ui)
- [Golden dataset evaluation](https://langfuse.com/resources/engineering/golden-dataset-evaluation)
