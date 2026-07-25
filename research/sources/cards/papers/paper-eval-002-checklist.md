---
source_id: PAPER-EVAL-002
title: "Beyond Accuracy: Behavioral Testing of NLP Models with CheckList"
kind: paper
status: reviewed
last_verified_at: 2026-07-25
topics: [evaluation, behavioral-testing, test-cases, failure-analysis]
---

# 30秒要約

held-out accuracy は実性能を過大評価しやすい。テストセットは訓練データと同じバイアスを含みがちで、しかも**単一の集計統計量ではモデルがどこで失敗し、どう直せばよいかが分からない**。そこで「言語的な能力（capabilities）」を行、3種類のテスト（MFT / INV / DIR）を列とする表を作り、能力ごとに失敗を洗い出す方法（CheckList）を提案する。ソフトウェアの振る舞いテストを NLP モデルへ持ち込んだ論文。

# この資料が答える問い

- 精度という1つの数字では何が見えないのか
- 失敗を「型」に分けて列挙すると、何が得られるのか
- 振る舞いテストで扱えない問題は何か

# 重要な主張

- `[SOURCE]` held-out accuracy は実際の性能を過大評価する。テストデータセットは訓練データと同じバイアスを含むことが多く、**単一の集計統計量ではモデルがどこで失敗しどう修正するかが困難になる**。 `source_id: PAPER-EVAL-002`
- `[SOURCE]` 構造は行×列。行＝言語的能力（Vocabulary+POS / Taxonomy / Robustness / NER / Fairness / Temporal / Negation / Coreference / Semantic Role Labeling / Logic など）、列＝3つのテストタイプ。 `source_id: PAPER-EVAL-002`
- `[SOURCE]` **Minimum Functionality test (MFT)**: 特定の振る舞いを狙った単純なテストケース集合。ソフトウェアのユニットテストに相当する。 `source_id: PAPER-EVAL-002`
- `[SOURCE]` **Invariance test (INV)**: ラベルを保つ摂動を入力に加え、モデルの予測が同じままであることを期待する。 `source_id: PAPER-EVAL-002`
- `[SOURCE]` **Directional Expectation test (DIR)**: ラベルが特定の方向に変わることを期待する（例: 否定的な表現を加えたあと、感情スコアが上がらないこと）。 `source_id: PAPER-EVAL-002`
- `[SOURCE]` 商用の感情分析モデルに対し、Microsoft のチームが**5時間のセッションで多数の未知のバグを発見**し、次のモデル反復で修正予定と報告した。 `source_id: PAPER-EVAL-002`
- `[SOURCE]` ユーザー実験（QQP）: テンプレートを併用したユーザーは、支援なしのユーザーに比べ作成テスト数が **13.5 vs 5.8**、テストあたりのケース数が **198.0 vs 7.3**、発見された重要なバグ数が **6.2 vs 2.2**（約3倍）。 `source_id: PAPER-EVAL-002`
- `[SOURCE]` **限界（著者自身の明示）**: CheckList は「データバージョン管理の問題、ラベリングエラー、アノテータバイアス、セキュリティ問題、解釈可能性の欠如」といった**非行動的な問題には直接使えない**。 `source_id: PAPER-EVAL-002`

# 制約・変更されやすい点

- 2020年の論文で、対象は分類・QA など従来型の NLP タスク。生成タスクや LLM アプリへの適用は本書側の解釈になる `[INFERENCE]`。
- 「能力（capability）」の一覧は言語タスク向けであり、採点アプリの失敗モードの分類とは1対1に対応しない。

# 実践・原稿への適用

- **01章の一次出典。** 「集計値ひとつでは改良の中身が見えない」という01の主張は、この論文の「単一の集計統計量では失敗の所在が分からない」と同じことを言っている。
- 01章で失敗モード14個を書き出し、偽陽性／偽陰性の2型に畳めず5種類の名前が必要になった作業は、capability × test type の表を素朴にやり直したものと言える `[INFERENCE]`。
- **限界の記述が本書の構成を裏づける。** アノテータバイアスは CheckList の範囲外だと著者自身が書いている。つまり01で畳めなかった型のうち「人間側の揺れ」は、テストを増やしても埋まらない。**06章（人間の参照点）が別立てで必要になる理由**がここにある `[INFERENCE]`。
- INV（ラベルを保つ摂動で予測が変わらないこと）は、01で見つけた型「再現性の失敗」に対応する `[INFERENCE]`。07章の Judge の揺れでも使える枠組み。

# 原典

- URL: https://aclanthology.org/2020.acl-main.442/
- 本文 PDF: https://homes.cs.washington.edu/~marcotcr/acl20_checklist.pdf
- 取得日: 2026-07-24 / 確認日: 2026-07-25（PDF 本文で全主張を確認）

# 未解決の問い

- DIR（方向づけられた期待）は、採点アプリの何に対応するか。「点を取るための書き方を覚えると点が上がる」は DIR で書けるのか `[TODO-VERIFY]`
- LLM アプリで capability に相当するものは何か（02章の三軸と接続できるか）
