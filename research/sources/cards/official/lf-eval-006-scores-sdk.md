---
source_id: LF-EVAL-006
title: "Scores via API/SDK"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [scores, sdk, evaluation]
---

# 30秒要約

アプリケーション、バッチ、独自 evaluator から Langfuse へ Score を登録する API/SDK の使い方。Trace、Observation、Session、Dataset Run など、評価対象との関連付けを実装する際に参照する。

# この資料が答える問い

- 独自の評価結果をどう Langfuse に送るか
- Observation Score に必要な識別情報は何か

# 重要な主張

- [OFFICIAL] SDK/API から、Score 名、値、型、コメント、評価対象 ID などを送信できる。 `source_id: LF-EVAL-006`
- [OFFICIAL] Observation へ関連付ける場合は、Trace の文脈も含めて識別する。 `source_id: LF-EVAL-006`

# 制約・変更されやすい点

- メソッド名と parameter 名は SDK major version で変わる。掲載コードは current SDK reference と照合する。

# 実践・原稿への適用

- ローカル metric を item-level Score として送る例

# 原典

- URL: https://langfuse.com/docs/evaluation/evaluation-methods/scores-via-sdk
- 取得日: 2026-07-24
