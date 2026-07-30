<!-- superseded 2026-07-27: 再設計(handoffs/2026-07-27-eight-chapter-redesign.md)により config.yaml から除外。後継: 05-monitoring→08-monitoring、06-human-evaluation→04-human-evaluation、08-prompt-management→05-prompt-management、09-datasets-and-experiments→06-datasets-and-experiments。このファイルは削除してよい -->
---
title: "Datasetを育て、Experimentで比較する"
---

<!-- source_ids: LF-DATA-001, LF-EXP-001, LF-EXP-002, LF-EXP-003, LF-EXP-004, LF-RESOURCE-001 -->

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
adjudicated     不一致を裁定済み
regression      継続的に守るケース
holdout         日常開発では見ない確認用
```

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

baseline grader はルーブリックのキーワードを機械的に確認します。賢い採点器を作ることが目的ではありません。

- 同じ Dataset を再実行できる
- ケースごとの出力を保存できる
- aggregate metric を計算できる
- Prompt / code version を記録できる

という Experiment の骨格を確認するためのものです。

## Langfuse Experiment runner

JS/TS SDK の Experiment runner は、local data または Langfuse 上の Dataset を task に通し、item-level / run-level の評価を適用できます。

重要な差の一つは、local data 実験では Trace と Score は作成されても、Langfuse-hosted Dataset のような Dataset Run 比較画面は作られない、という点です。現行仕様は実行時に公式ドキュメントで再確認します。

```bash
cp .env.example .env
npm install
npm run lab:langfuse
```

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

## この先

ここまでで、観測、Score、人間評価、Judge、Dataset、Experiment の一周ができます。次の拡張候補は、Prompt Management、Score Analytics、Code Evaluators、Online Evaluation、CI/CD です。

これらを先に章数として固定せず、実際に試して必要になった順に追加します。

## 参考資料

- [Datasets](https://langfuse.com/docs/evaluation/experiments/datasets)
- [Experiments via SDK](https://langfuse.com/docs/evaluation/experiments/experiments-via-sdk)
- [Experiments via UI](https://langfuse.com/docs/evaluation/experiments/experiments-via-ui)
- [Experiments in CI/CD](https://langfuse.com/docs/evaluation/experiments/experiments-ci-cd)
- [Golden dataset evaluation](https://langfuse.com/resources/engineering/golden-dataset-evaluation)
