---
source_id: PAPER-EVAL-004
title: "Who Validates the Validators? Aligning LLM-Assisted Evaluation of LLM Outputs with Human Preferences"
kind: paper
status: reviewed
last_verified_at: 2026-07-25
topics: [criteria-drift, human-alignment, evalgen, annotation, dataset]
---

# 30秒要約

**criteria drift** の一次出典（Shankar et al., UIST 2024）。「出力を採点するには基準が要るが、基準は出力を採点してみないと定まらない」という循環を名付けた。事前に独立して定義できない基準が実在すると指摘し、基準の生成と assertion 実装を支援する EvalGen を提案・評価している。

# この資料が答える問い

- 評価基準は、出力を見る前に確定できるのか
- LLM による評価を人間の好みへ揃えるとき、何が起きるのか
- 基準づくりを道具で支援すると、どこまで進むのか

# 重要な主張

- `[SOURCE]` **criteria drift の定義**: "users need criteria to grade outputs, but grading outputs helps users define criteria"（出力を採点するには基準が必要だが、出力を採点することが基準の定義を助ける）という循環。 `source_id: PAPER-EVAL-004`
- `[SOURCE]` "some criteria appears dependent on the specific LLM outputs observed (rather than independent criteria that can be defined a priori)"——観察された具体的な出力に依存する基準が存在し、**事前に独立して定義できるとは限らない**。 `source_id: PAPER-EVAL-004`
- `[SOURCE]` EvalGen は評価基準の生成と assertion の実装（Python 関数または LLM 採点プロンプトの候補）を支援し、ユーザーに出力の部分的な採点を求め、その grade により一致する実装を選定する。 `source_id: PAPER-EVAL-004`
- `[SOURCE]` 定性研究では EvalGen は概ね支持されたが、**整合（alignment）が主観的で反復的なプロセスであること**が浮き彫りになった。 `source_id: PAPER-EVAL-004`

# 制約・変更されやすい点

- 2024年（UIST）。EvalGen 自体はツールであり、本書で使うわけではない。使うのは criteria drift という概念。
- ユーザー研究は定性的で規模が小さい。数値的な一般化はしない。

# 実践・原稿への適用

- **01章の So What の裏づけ。** 「評価とは、基準や正解が分かれる中で、間違いの種類を理解すること」`[OPINION]` と書いたが、「基準が事前に定義できない」という部分は一次資料が支持している。
- **01章の閾値 0.025 の扱いに直結。** 評価に使う12件に最も当たるよう閾値を選んだ——これは手元の出力を見て基準を決めたということで、criteria drift の実例そのもの `[INFERENCE]`。「レガシーの由来としていかにも現実的」という判断の理由づけになる。
- 01章で見つけた型「物差しの欠陥」（設問がおかしい／ルーブリックがおかしい）の一次出典。
- **06章で著者自身が必ず踏む。** 人間の参照点を作る過程で、採点しながら基準が変わる。踏んだことを記録する。
- 09章（Dataset & Experiment）: holdout がない状態で基準を決めることの問題と接続する。
- `BLOG-EUGENE-EVAL-001` のカードに混入していた criteria drift の記述の帰属先はここ（2026-07-25 に是正済み）。

# 原典

- URL: https://arxiv.org/abs/2404.12272
- 会議版: https://dl.acm.org/doi/10.1145/3654777.3676450
- 著者版 PDF: https://people.eecs.berkeley.edu/~bjoern/papers/shankar-validators-uist2024.pdf
- 取得日: 2026-07-25 / 確認日: 2026-07-25（abstract と概要で主張を確認）

# 未解決の問い

- criteria drift が起きたことを、記録として残す方法はあるか（Langfuse の Score config や Prompt の版で追えるか）`[TODO-VERIFY]`
- 本文 PDF 全体（手法・研究デザインの詳細）は未読。06章を書く前に読む `[TODO-VERIFY]`
