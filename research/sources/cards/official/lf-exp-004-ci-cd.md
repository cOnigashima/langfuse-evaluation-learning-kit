---
source_id: LF-EXP-004
title: "Experiments in CI/CD"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [experiments, ci-cd, regression]
---

# 30秒要約

Dataset Experiment を CI/CD へ組み込み、品質回帰をデプロイ前に検出する公式ガイド。平均 Score 一本ではなく、重大ケースや非決定性を含む gate 設計を考える起点にする。

# この資料が答える問い

- Experiment を自動テストとしてどう起動するか
- 閾値未達を CI failure へどう接続するか

# 重要な主張

- [OFFICIAL] SDK Experiment と evaluator の結果を用いて、CI/CD で品質条件を確認できる。 `source_id: LF-EXP-004`

# 制約・変更されやすい点

- サンプル workflow と SDK API は更新される。非決定的な Judge の一回の値だけで gate を作らない。

# 実践・原稿への適用

- regression set、critical guardrail、cost guardrail

# 原典

- URL: https://langfuse.com/docs/evaluation/experiments/experiments-ci-cd
- 取得日: 2026-07-24
