---
title: "Langfuseの全体像"
---

<!-- source_ids: LF-DOC-001, LF-EVAL-001, LF-EVAL-002, LF-COOKBOOK-001, LF-YT-002 -->

## Langfuseを機能一覧で覚えない

Langfuse には Tracing、Prompt Management、Evaluation、Dataset、Experiment、Dashboard などがあります。メニュー名だけを順に覚えると、何のために使うのかが見えにくくなります。

本書では、次の改善ループとして捉えます。

```text
Observe
  Trace / Observation / Session
        ↓
Understand
  失敗分析 / 人間レビュー / Feedback
        ↓
Evaluate
  Score / Code Evaluator / LLM-as-a-Judge
        ↓
Build
  Dataset / Dataset item / expected output
        ↓
Experiment
  Prompt / Model / Code variant の比較
        ↓
Deploy and monitor
```

## 共通ケースへの写像

自由記述採点アプリでは、次のように対応します。

| Langfuse の概念 | 採点アプリの例 |
|---|---|
| Trace | 1人・1設問の採点処理全体 |
| Observation | Prompt 構築、LLM 呼び出し、JSON parse、検証 |
| Score | 採点一致、論点網羅、形式妥当性、フィードバック品質 |
| Annotation Queue | 専門家が採点結果を確認する作業列 |
| Dataset item | 設問、回答、ルーブリック、期待結果、metadata |
| Experiment | Prompt v1 と v2、Model A と B の比較 |
| Prompt Management | 採点 Prompt の version と label 管理 |

この表は最初の仮説です。実際に触ると、Trace と Observation の粒度や、Score の置き場所で迷いが出ます。その迷いを後続章で扱います。

## 観測と評価の違い

Trace があるだけでは、品質が良いとは判断できません。Trace は「何が起きたか」を記録し、Score は「その結果をどう評価したか」を記録します。

```text
Trace: model=gpt-..., latency=1.2s, output={score: 3, ...}
Score: grading_agreement=partial_match
```

逆に Score だけがあっても、どの Prompt、Model、入力、処理段階で失敗したかを調べにくくなります。観測と評価を同じ処理へ紐づけることに意味があります。

## Langfuseがすべてを実行する必要はない

評価ロジックを Langfuse 内で動かす方法も、外部パイプラインで計算した Score だけを送る方法もあります。

本書では、次の順で使います。

1. ローカルの決定論的な評価を API キーなしで動かす
2. Langfuse へ Trace を送る
3. Score を付ける
4. Annotation Queue と Dataset を試す
5. Experiment を回す
6. 必要に応じて Langfuse 内の Judge / Code Evaluator を使う

ツールに処理を寄せること自体を目的にしません。

## 画面で確認すること

Langfuse のプロジェクトを作成したら、少なくとも次の入口を探します。

- Traces
- Scores
- Datasets
- Prompts
- Evaluators / Evaluation

UI は変化するため、本書ではボタン位置だけでなく、各オブジェクトの関係を中心に説明します。画面操作を記録するときは確認日を残します。

## 公式動画の使い方

公式 YouTube の Evaluations Deep Dive は、評価機能の全体像を短時間で掴む補助資料にします。ただし、動画公開時と現行 UI が一致するとは限りません。

視聴メモは `research/youtube-index.md` に、次の形で残します。

```text
タイムスタンプ
説明している概念
現在のUIとの差
動画が省略している前提
この本のどの節へ使うか
```

## 次章へ

次は、品質判断の前に必要な Trace を扱います。採点結果がおかしいときに、どの段階で問題が起きたかを追える形を作ります。

## 参考資料

- [Langfuse Overview](https://langfuse.com/docs)
- [Evaluation Overview](https://langfuse.com/docs/evaluation/overview)
- [Langfuse Cookbook](https://langfuse.com/guides/cookbook)
- [Langfuse YouTube](https://www.youtube.com/@langfuse/videos)
