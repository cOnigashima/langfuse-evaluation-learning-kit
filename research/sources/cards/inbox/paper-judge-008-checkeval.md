---
source_id: PAPER-JUDGE-008
title: "CheckEval: A reliable LLM-as-a-Judge framework for evaluating text generation using checklists"
kind: paper
status: to-review
last_verified_at: 2026-07-31
topics: [llm-as-a-judge, checklist, evaluation-stability, meta-evaluation]
note: "2026-07-31 に Cowork が一次ソース（arXiv・ACL Anthology・公式リポジトリ）を Web で確認して起草。ID は提案（PAPER-JUDGE-007 の次番）。status/採否の確定は著者。"
---

# 30秒要約

評価基準（例: fluency）をサブ側面に分解し、各サブ側面を Yes/No で答えられる二値質問のチェックリストへ変換して LLM に回答させ、その集約でスコアを出す手法。Likert 尺度の直接採点が持つ主観性・不安定さを、判断粒度の細かい二値質問に置き換えて抑える。どの質問で落ちたかが残るため、解釈性も得られる。

# この資料が答える問い

- Judge のスコアのブレを、プロンプト構造の側からどう抑えるか
- 「評価者の出力を二値に落とせ」（BLOG-EUGENE-EVAL-001 の実務推奨）の研究側の裏づけはあるか

# 重要な主張

- `[SOURCE]` 評価基準を二値質問のチェックリストに分解・集約することで、評価者モデル間の一致とスコアの安定性が改善する。 `source_id: PAPER-JUDGE-008`
- `[SOURCE]` 初版（2024-03, arXiv:2403.18771）は SummEval で G-Eval と同等以上の相関を報告。EMNLP 2025 採録版では 12 種の評価者モデルで人間評価との強い相関、モデル間一致の改善（平均 +0.45）とスコア分散の低減を報告。 `source_id: PAPER-JUDGE-008`

# 制約・変更されやすい点

- 初版（HEAL@CHI'24 ワークショップ）と EMNLP 2025 採録版でタイトル・著者・実験構成が大きく異なる。**数値を引くときは版を明記する**（混在させない）
- 「G-Eval を上回る」ではなく初版は「同等以上（comparable or superior）」。次元によっては同等
- 後続研究（動的ルーブリック生成系, 例: arXiv:2605.30568）から「評価次元の選定を人間の知識に依存する」点が限界として指摘されている
- 公式実装（https://github.com/yukyunglee/CheckEval）は小規模で「Final version of code will be updated!」表示あり

# 実践・原稿への適用

- 07章「この分野は動いている」節の深掘り先。二値化推奨（BLOG-EUGENE-EVAL-001）と同じ方向の研究側の実例として1行で言及
- 本書の judge-v001 の `grading_agreement`（categorical）を、将来チェックリスト型（criterion ごとの Yes/No）へ寄せる場合の設計参考

# 原典

- URL: https://arxiv.org/abs/2403.18771
- 採録: EMNLP 2025 Main (pp.15771–15798) https://aclanthology.org/2025.emnlp-main.796/
- 公式実装: https://github.com/yukyunglee/CheckEval（MIT）
- 取得日: 2026-07-31（Web 確認のみ。PDF 本文の精読は未実施）

# 未解決の問い

- EMNLP 版 PDF 本文の数値確認（アブストラクト・メタデータまでしか確認していない）
- materials/ へ原文を保存するか（採否と合わせて著者判断)
