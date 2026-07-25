---
source_id: LF-TAGS-001
title: "Tags"
kind: official-docs
status: reviewed
last_verified_at: 2026-07-25
topics: [tags, observability, propagation]
---

# 30秒要約

タグは observation と trace を分類・絞り込むための文字列。**observation に付き、trace 側へ自動集約される。** `propagate_attributes()` でトレース内の観測群へまとめて適用する。**immutable データモデルのため、作成後に UI で追加・編集できない。**

# この資料が答える問い

- タグは何に使えて、何に使えないのか
- いつ・どこで付けるのか。後から直せるのか
- 制限（文字数、無効値の扱い）は

# 重要な主張

- `[SOURCE]` タグは**文字列（各最大200文字）**。1つの observation に複数付けられる。**200文字を超えると破棄される。**
- `[SOURCE]` trace 内の全 observation に付いたタグの集合が、**自動で集約されて trace オブジェクトに載る**。
- `[SOURCE]` **Langfuse は observation について immutable なデータモデルを使っているため、作成後に UI でタグを追加・編集できない。**
- `[SOURCE]` `propagate_attributes()` でコンテキスト内の observation 群へ一括適用する。Python / JS/TS / OpenAI / Langchain 各統合に対応。
- `[SOURCE]` 属性伝播の注意: 値は**200文字以下の文字列**であること、**トレースの早い段階で呼ぶ**こと（そうしないと Langfuse 上のメトリクスが不正確になる）、無効値は警告付きで破棄される。
- `[SOURCE]` 「タグの付いた全 observation を使って **tags レベルのメトリクスを作る**」と明記されている。

# 本書への含意

## タグの役割は「フィルタ」であって「ブレイクダウン」ではない

`LF-METRICS-002` の view別 dimension 一覧では、`tags` は **`traces` view の dimension** としてのみ存在し、**`scores-numeric` view の dimension には無い**。`traces` view にはスコア値の metric が無い。

→ **「採点スコアの平均を case_type 別に割る」はタグでは実現できない。** 05章の設計はこれを踏まえて改訂済み（世代 → model 名、`case_type` → trace 名 or score 名）。

ただしタグは**フィルタとしては確実に効く**ので、UI での手動絞り込み用に併用する価値はある。

## immutable は読者に効く教訓

**後から付け足せない。** 送信時に決め切る必要がある。これは「観測は設計である」という本書の主張（02章: 見えることと分かることは別 / 見るために先に決める）とそのまま重なる。

→ **迷ったら冗長に付けておく**のが実務的な保険 `[OPINION]`。タグ・名前・metadata に重複して持たせるコストは小さく、送り直しのコストは大きい。

`[TODO-VERIFY]` 「tags レベルのメトリクス」という記述は、v2 の `observations` view でタグが dimension になる可能性を示唆する。v1 のドキュメントの observation dimension 一覧にタグは無い。要確認。

# 制約・変更されやすい点

- 200文字上限。超過は**エラーではなく破棄**（気づきにくい）
- `propagate_attributes()` の呼び出し位置がメトリクスの正確さに影響する
- v4 / v2 API 周辺で挙動が変化中

# 実践・原稿への適用

- 03章: Trace 送信時にタグを付ける実装。「後から直せない」ことを先に言う
- 05章: タグはフィルタ用として使い、ブレイクダウンは model 名 / trace 名 / score 名で行う

# 原典

- URL: https://langfuse.com/docs/observability/features/tags
- 取得日: 2026-07-25（本文を直接取得して確認）
- 関連: `LF-METRICS-002` / `LF-METRICS-001`

# 未解決の問い

- v2 の `observations` view でタグが dimension になるか `[TODO-VERIFY]`
- 「tags レベルのメトリクス」が具体的に何を指すか `[TODO-VERIFY]`
