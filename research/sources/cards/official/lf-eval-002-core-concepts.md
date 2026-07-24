---
source_id: LF-EVAL-002
title: "Evaluation Core Concepts"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [evaluation, scores, datasets, experiments, terminology]
---

# 30秒要約

評価の中心は Score（評価結果を入れる共通の器）。人間・LLM Judge・コード・ユーザーフィードバックのいずれが下した判断も、結果は Score になる。offline は固定 Dataset で変更前後を比較、online は本番 Trace を採点。Experiment が「アプリを Dataset に対して走らせ Score を出す」ことでバージョン比較とデプロイ判断を支える。

# この資料が答える問い

- Score とは何か、どんなデータ型があり、何に付くのか
- Dataset / Dataset Item / Task / Experiment Run / Trace はどう繋がるか
- 評価方法5種はそれぞれ何に向くか

# 重要な主張 `source_id: LF-EVAL-002`

- `[OFFICIAL]` Score = "Universal data object for storing evaluation results"。name / value / data type を持つ。
- `[OFFICIAL]` Score のデータ型: NUMERIC / CATEGORICAL / BOOLEAN / TEXT。付く先: trace / observation / session / dataset run。作り手: 人間 / Judge / プログラム / ユーザー。
- `[OFFICIAL]` 評価方法5種: LLM-as-a-Judge（主観評価: tone/正確さ/有用性）、Code Evaluators（決定的チェック・構造検証）、Scores via UI（スポット確認）、Annotation Queues（ground truth 構築・チーム）、Scores via API/SDK（自動パイプライン）。
- `[OFFICIAL]` 関係: Dataset Item（input＋任意の expected）→ Task（アプリコード）→ 出力 → 評価方法 → Score → Experiment Run 同士を比較。
- `[OFFICIAL]` Trace は本番実行の記録、Dataset は一貫測定用のテストケース集合、という役割分担。

# 制約・変更されやすい点

- `[TODO-VERIFY]` Score データ型の指定方法（Score Config）と SDK の score API は version 依存。08〜09章で実機確認。

# 実践・原稿への適用

- 04章「Scores」の中核（器としての Score、4データ型、付く先）。
- 09章「Dataset と Experiment」の用語基盤（Item / Task / Run）。
- ONTOLOGY.md の関係図はこのカードと整合させる。

# 原典

- URL: https://langfuse.com/docs/evaluation/core-concepts
- 取得日: 2026-07-24 / 確認日: 2026-07-24

# 未解決の問い

- 「Task」概念はローカルラボの run-local とどう対応するか（03章で配線時に確認）。
