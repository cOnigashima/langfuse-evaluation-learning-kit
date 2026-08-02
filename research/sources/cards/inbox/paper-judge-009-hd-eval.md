---
source_id: PAPER-JUDGE-009
title: "HD-Eval: Aligning Large Language Model Evaluators Through Hierarchical Criteria Decomposition"
kind: paper
status: to-review
last_verified_at: 2026-07-31
topics: [llm-as-a-judge, criteria-decomposition, human-alignment]
note: "2026-07-31 に Cowork が一次ソース（arXiv・ACL Anthology）を Web で確認して起草。ID は提案。status/採否の確定は著者。"
---

# 30秒要約

評価基準を階層的（木構造）に分解し、粒度の細かい下位基準ごとに LLM に評価させたうえで、人間の選好データで学習したホワイトボックスな集約器で上位スコアへ統合する手法（Liu ほか、Peking University + Microsoft、ACL 2024）。attribution 分析で寄与の小さい基準を刈り込み、重要な基準はさらに分解する反復で、基準階層そのものを人間選好にアラインさせる。

# この資料が答える問い

- 「どのルーブリック項目が人間とズレるか」を、Judge の設計側からどう扱うか
- LLM 本体に手を入れずに（closed-source モデルのまま）Judge を人間へ寄せる方法はあるか

# 重要な主張

- `[SOURCE]` 階層分解＋人間選好で学習した集約器により、SummEval / Topical-Chat / SFRES・SFHOT の3ドメインで GPT-4 直接評価やUniEval 等を上回る人間相関を報告（SummEval で Pearson 0.617 vs GPT-4 直接評価 0.538）。 `source_id: PAPER-JUDGE-009`
- `[SOURCE]` 集約重みが可視なため、prompt ベース手法より説明可能と主張。 `source_id: PAPER-JUDGE-009`

# 制約・変更されやすい点

- 「木構造に分解する」だけでなく、**人間選好での集約器学習＋刈り込みの反復**が本体。分解だけ真似ても HD-Eval にはならない
- 集約器の学習に人間の選好データが必要（本書の規模＝十数件では成立しない手法）
- 公式実装は未公開（2026-07-31 時点で公開リポジトリを発見できず）
- 主要 LLM ベースラインは「GPT-4 direct evaluation」であり G-Eval そのものではない

# 実践・原稿への適用

- 07章「この分野は動いている」節の深掘り先。「ルーブリックのどの項目が judge 依存か」という方向性の代表例として1行で言及
- 本書では手法自体は再現しない（選好データの規模が前提に合わない）。「criteria の細分化」の理論的な行き先として紹介するにとどめる

# 原典

- URL: https://arxiv.org/abs/2402.15754
- 採録: ACL 2024 Long (pp.7641–7660) https://aclanthology.org/2024.acl-long.413/
- 取得日: 2026-07-31（Web 確認のみ。PDF 本文の精読は未実施）

# 未解決の問い

- 被引用の伸びは緩やか（Semantic Scholar で37件・2026-07-31 時点）。07章で名指しする価値が CheckEval と同等かは著者判断
