---
source_id: LF-DATA-001
title: "Datasets"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [datasets, experiments]
---

# 30秒要約

Dataset を入力と期待出力の再利用可能なテストケース集合として扱い、本番 Trace や合成データから育てる方法を説明する。

# この資料が答える問い

- Dataset item に何を入れるか
- 本番失敗をどうテストケースへ戻すか

# 重要な主張

- [OFFICIAL] Dataset は UI / SDK Experiment の共通基盤になる。 `source_id: LF-DATA-001`
- [OFFICIAL] 本番 Trace からケースを追加し、チームで単一のテストデータ源として管理できる。 `source_id: LF-DATA-001`

# 制約・変更されやすい点

- 期待出力が一意でないケースでは rubric、metadata、reference status を設計する。

# 実践ケースへの適用

- 第7章
- 候補セットから regression set へ育てる説明

# 原典

- URL: https://langfuse.com/docs/evaluation/experiments/datasets
- 取得日: 2026-07-24

# 未解決の問い

- 実機または追加資料で確認すべき点を、このカードへ追記する。
