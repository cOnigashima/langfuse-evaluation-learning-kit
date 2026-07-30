---
title: "LLM-as-a-Judgeを校正して使う"
---

<!-- source_ids: LF-EVAL-003, LF-SCORE-003, PAPER-JUDGE-001, PAPER-JUDGE-002, PAPER-JUDGE-003, LF-YT-003 -->
<!-- 2026-07-27: 再設計。章番号は据え置き。前後関係の変更(04人間評価→05Prompt→06Experiment→07→08Monitoring)は journeys/ch07.md 参照 -->

## Judgeは専門家の自動コピーではない

LLM-as-a-Judge は、別の LLM アプリの出力を評価する方法です。関連性、有用性、説明の十分さなど、単純な文字列比較では測りにくい品質を大量に判定できます。

ただし、「高性能モデルへ良し悪しを聞けば終わり」ではありません。

- 評価基準が曖昧なら Judge も揺れる
- 長い回答を高く評価することがある
- pairwise 比較では提示順に影響されることがある
- 自分と同じモデル系列の出力を好む可能性がある
- 人間評価と一致しても、評価基準自体が妥当とは限らない

## 最初に評価形式を選ぶ

### Binary / Boolean

```text
必須論点を少なくとも一つ満たすか
禁止表現を含まないか
```

境界を明示しやすい一方、部分的な品質差は失われます。

### Categorical

```text
match / partial_match / mismatch
```

人間のガイドラインと対応させやすく、初期の自由記述採点に向いています。

### Numeric

```text
feedback_quality: 1-5
```

比較や平均には便利ですが、各値のアンカー例を決めないと、見かけだけ精密になります。

### Pairwise

Prompt v1 と v2 の出力を比較できます。ただし順序を入れ替えて判定が変わらないかを試します。

## Referenceを使うか

期待出力や専門家の裁定があるケースでは、Judge へ reference を渡せます。reference がない場合は、設問、ルーブリック、入力、アプリ出力だけで評価します。

自由記述採点では、模範解答だけでなく、ルーブリックの各論点と許容表現を渡したほうが、何を評価したかを説明しやすくなります。

## Judge Promptの初期案

`prompts/judge/v001.md` に、次を含む雛形があります。

- 評価対象
- ルーブリック
- カテゴリ定義
- 境界例
- JSON 出力形式
- 判断不能時の扱い

Judge の理由は `comment` へ残せます。ただし、理由がもっともらしいことと、判定が正しいことは別です。

## 人間との比較

同じ回答に次の二つを付けます。

```text
grading_agreement_human
grading_agreement_judge_v1
```

両方が付いた matched cases で、confusion matrix、カテゴリ別 F1、Cohen's Kappa を確認します。全体一致率だけでなく、`partial_match` をどちらへ誤るかを見ます。

## Biasを小さく試す

本書では少なくとも次の実験を計画します。

1. pairwise の A/B 順序を入れ替える
2. 内容を変えずに回答を冗長化する
3. Judge と同系列モデルの出力かどうかを伏せる
4. Judge Prompt の rubric 順序を変える
5. 境界ケースを人間へエスカレーションする

## Langfuseでの位置づけ

開発中は Dataset / Experiment の結果を Judge で評価し、本番では対象 Observation をサンプリングして評価する、という使い分けが考えられます。

全件評価が常に必要とは限りません。コスト、レイテンシ、対象トラフィック、失敗の重大度でサンプリングを決めます。

## 次章へ

Judge は12件の参照点で校正しました。校正済みの Judge を06章の Experiment に evaluator として差せば、突合は自動になります。しかし本番で会うのは、12件の外側です。次章で「研修開始」を宣言し、流れ続けるトラフィックの上に Judge を常駐させます。本書の最終章、Monitoring です。

## 参考資料

- [LLM-as-a-Judge](https://langfuse.com/docs/evaluation/evaluation-methods/llm-as-a-judge)
- [Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685)
- [G-Eval](https://aclanthology.org/2023.emnlp-main.153/)
- [Large Language Models are not Fair Evaluators](https://arxiv.org/abs/2305.17926)
