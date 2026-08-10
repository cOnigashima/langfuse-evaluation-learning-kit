# ch04 answer-check スクリプトの完成 — Claude Code 用（eval-lab リポジトリで実行）

作成 2026-08-06（二周目 ch04 セッションから切り出し）。対象リポジトリ: `langfuse-learning-kit-eval-lab`。

## ゴール

`npm run lab:answer-check`（`labs/grading-assistant/src/send-answer-check-scores.mjs`）が、ローカルの Langfuse v4.1.0 に対して最後まで通るようにする。スクリプトの目的・構造・コメントはファイル冒頭に書いてあるとおりで、**変えるのは API の呼び方だけ**。設計（既存 Trace への後付け送信・決定的 ID・environment=default 限定）は変えない。

## ここまでに分かっていること（2026-08-06 実測。この調査をやり直さない）

- このインスタンスは **v4.1.0 の events_only モード**。`.env` の `LANGFUSE_BASE_URL` ほか3変数で届く
- `GET /api/public/traces`（一覧）→ **404**（v4 で削除。[移行 FAQ](https://langfuse.com/faq/all/deprecated-api-migration)）
- `GET /api/public/v2/observations?filter=[name=grade_answer, environment=default]&fields=core,basic,trace_context&fromStartTime=…&toStartTime=…&limit=100` → **200。36件取得できた**（filter の environment 列も有効）。`traceName` / `tags` が行に付くかは本文コード参照（そのまま動いている前提だが未検分）
- `GET /api/public/v2/scores` → **404**（deprecation メッセージが `GET /api/public/v3/scores` を指示）
- `GET /api/public/v3/scores?name=grade_score&limit=100&page=1` → **400**: `{"code":"unrecognized_keys","keys":["page"]}`。**v3/scores のページングは page ではない**（cursor 方式の可能性が高い）。正しいパラメータ仕様が未確定 ← **ここで止まっている**
- `POST /api/public/ingestion`（score-create batch）は v4 でも有効（本セッションの他スクリプトで実績あり）

## やること

1. v3/scores の正しいクエリ仕様を確定する。当てずっぽうにせず、一次情報で確認する:
   - ローカルインスタンスの OpenAPI 定義（`GET $LANGFUSE_BASE_URL/generated/api/openapi.yml` か、Langfuse リポジトリの v4.1.0 タグの API 定義）
   - または https://api.reference.langfuse.com/ の v3 scores セクション
2. `send-answer-check-scores.mjs` のセクション3（v3/scores のページングループ）だけを直す。ついでにセクション2の cursor フィールド名（`meta.nextCursor` の当て推量）も OpenAPI で答え合わせして正す
3. `npm run lab:answer-check` を実行して通す。**2回連続で実行**し、2回目でも Score が増殖しないこと（決定的 ID の上書き）を確認する
4. Langfuse UI の Scores 一覧（Environment=default・Name=score_absolute_error）に **36件**あることを確認する
5. 結果を報告する。報告に必ず含めるもの:
   - 最終的なコンソール出力の**全文**（case×世代の表と世代別 MAE。本稿04 の「実行結果の見本」に貼るため）
   - v3/scores の正しいパラメータ仕様（何で確認したか付き）
   - 変更したファイルと変更点の要約

## やらないこと

- 既存 Trace・既存スクリプト（`run-llm-experiment.mjs`・`spike-*` など）への変更
- probe-* / sdk-experiment / setup-check 環境への書き込み
- スクリプトの設計変更（読み: v2 observations + v3 scores / 書き: ingestion / 対象: default のみ）

## 終わったら

- `.authoring/HANDOFF.md` の「2026-08-06 ch04二周目」エントリに追記する: v4 API の移行実測（traces 一覧=404 / v2 scores=404 / v3 scores のページング仕様）と確かめ方。**この実測は「実践では今どう設計するか」（学習側 REVISIONS R-19）の材料になる**
- コンソール出力全文を、実行した日時とともに報告の末尾に貼る（執筆側セッションが本稿04へ転記する）
