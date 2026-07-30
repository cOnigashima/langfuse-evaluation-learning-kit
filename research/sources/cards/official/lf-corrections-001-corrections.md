---
source_id: LF-CORRECTIONS-001
title: "Corrections"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-29
topics: [corrections, scores, human-evaluation, datasets]
---

# 30秒要約

「モデルが本来出すべきだった出力」を Trace / Observation に残す仕組み。実体は **`dataType: "CORRECTION"` / `name: "output"` の Score**。UI の「Corrected Output」欄（diff 表示・JSON 検証モードあり）または SDK の score 作成メソッドで書く。**1つの Trace / Observation につき corrected output は最大1つ**。

# この資料が答える問い

- 点数でもラベルでもない「正しい答えはこうだ」をどこに残すか
- 修正した出力をどう再利用するか（Dataset 化）

# 重要な主張

- `[SOURCE]` Corrections は `dataType: "CORRECTION"`・`name: "output"` の Score として実装される。 `source_id: LF-CORRECTIONS-001`
- `[SOURCE]` **corrected output は Trace / Observation あたり最大1つ**。 `source_id: LF-CORRECTIONS-001`
- `[SOURCE]` 「元の入力と並べて corrected output をエクスポートし、高品質な学習データを作れる」と用途が明記されている。Annotation Queue での human-in-the-loop が主要ユースケースの一つ。 `source_id: LF-CORRECTIONS-001`
- `[SOURCE]` SDK からの**取得**は "coming soon"。取得は HTTP API `/scores?dataType=CORRECTION` で行う。 `source_id: LF-CORRECTIONS-001`

# 本書への含意

- **04章本文には持ち込まない**（journey「やらないこと」）。CORRECTION の仕様の癖（value 常に 0・stringValue に修正内容・Config が作れない型 = configId 必須の例外、いずれも `runs/2026-07-26-ch04-scores-send.md` で実測済み `[MEASURED]`）は **`90-appendix-score-spec.md` に集約**
- 06章（Dataset）で効く: adjudicated / 学習データの供給源として「裁定済みラベル」と「corrected output」は別ルートであることを区別する
- 「1つまで」の制約は、裁定（複数意見→1つの決定）の器として使う場合はむしろ都合がよい `[INFERENCE]`

# 制約・変更されやすい点

- SDK 取得サポートが "coming soon" — API 表面が近く変わる可能性が高い
- UI の diff / JSON 検証は変わりやすい

# 原典

- URL: https://langfuse.com/docs/observability/features/corrections
- 取得日: 2026-07-29（本文を取得して確認）
- 関連: `LF-SCORE-002` / `LF-EVAL-005` / `runs/2026-07-26-ch04-scores-send.md`

# 未解決の問い

- 自前ホスト v3.224.1 の UI に Corrected Output 欄が出るか（Queue 実操作時に確認）`[TODO-VERIFY]`
