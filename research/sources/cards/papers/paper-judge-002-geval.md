---
source_id: PAPER-JUDGE-002
title: "G-Eval: NLG Evaluation using GPT-4 with Better Human Alignment"
kind: paper
status: reviewed
last_verified_at: 2026-07-24
topics: [llm-as-a-judge, rubric, correlation]
---

# 30秒要約

評価基準と段階的推論、structured form を使って NLG 出力を評価する G-Eval の枠組み。

# この資料が答える問い

- ルーブリックをどう Judge prompt へ落とすか
- 人間相関をどう見るか

# 重要な主張

- [SOURCE] 明示的な評価基準と structured scoring が人間判断との対応改善に寄与する。 `source_id: PAPER-JUDGE-002`

# 制約・変更されやすい点

- 対象タスクとモデルが異なるため、自由記述採点で再検証する。

# 実践ケースへの適用

- Judge prompt の設計参考
- Numeric score の慎重な扱い

# 原典

- URL: https://aclanthology.org/2023.emnlp-main.153/
- 取得日: 2026-07-24

# 未解決の問い

- 実機または追加資料で確認すべき点を、このカードへ追記する。
