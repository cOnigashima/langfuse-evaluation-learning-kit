# ch04 復旧: ClickHouse 事故後の再送と検証 — セッション開始プロンプト(2026-07-29)

このプロンプトは、著者のマシンで動く Claude Code セッション(localhost に到達できる)に渡すもの。並行して Cowork セッションが repo 側の記録を管理しているので、**担当範囲を越えないこと**(§留意)。

## まず読む(この順で)

1. `my_learning_notes/runs/2026-07-29-ch04-annotation.md` — 今日の裁定記録。§6 が未実施リスト
2. `my_learning_notes/runs/2026-07-26-ch04-scores-send.md` — 冒頭と §8(環境の障害)。今回の事故の前史(ClickHouse フローティングタグで 26.7.1 に上がり `scores.all` が HTTP 500)
3. 必要なら `my_learning_notes/CONTEXT.md`

## 状況(2026-07-29 夕方時点)

- 07-26 実測時から `scores.all` が 500(ClickHouse 26.7.1 と Langfuse v3.224.1 の非互換)
- 本日、著者が `~/Documents/GitHub/langfuse/docker-compose.yml` の clickhouse を **`image: docker.io/clickhouse/clickhouse-server:25.8` に固定**して再起動(`git diff` で確認可)。既存データボリューム(1.1GB)は残したままだが、**Langfuse 上は trace 0件・environment は default のみ**=ClickHouse 内の Langfuse データは実質全損
- ボリュームのバックアップ: `~/langfuse-clickhouse-backup/clickhouse_data_20260729.tar.gz`(429MB)
- **Postgres 側は無傷**(確認済み): プロジェクト `grading-assistant` / Score Config 7本(新設 `human_grade` = NUMERIC 0–5, id `cms5t37e3000qo9073irxqzfe` を含む)/ Annotation Queue `ch04-round-002`(id `cms5rhim0000ao907w4wpifpo`、Config は human_grade のみ紐付け)/ Queue item 3件
- 再送スクリプトの trace ID は決定的(`sha256("ch04|trace|<世代key>|<caseId>")` 先頭32hex)。**再送すれば同じ ID で復活し、Queue item の参照も生き返る**
  - it-http-002 の trace: gen1 = `e119c13b24be6f4824d9d169839829b2` / gen2 = `1dd8a52eefe79d02bbedbd099864468f`
  - Queue item: `cms5rkjbi000c…`(gen2・COMPLETED)/ `cms5rmu5h000e…`(gen2・PENDING=重複追加されたもの)/ `cms5rmu5h000f…`(gen1・PENDING)

## ゴール

1. スタックの健全性確認と、**なぜ「ボリューム無傷なのにデータ0件」になったかの一次調査**(ClickHouse ログ。26.7 が書いた parts を 25.8 が読めない、テーブル再作成、などの仮説を裏取り。深追いはしない — 結論が出なくても観察を記録すれば良い)
2. `--send-only` で trace 24件+コード score を再送し、07-26 実測と同じ数字が返ることを確認
3. **`scores.all` の 500 が 25.8 固定で解消したか**を確認(UI の Scores 一覧)
4. 実測記録を runs に追記
5. 検証がすべて通ったらバックアップ tar.gz を削除(著者許諾済み。1つでも落ちたら残す)

## 手順

1. **前提確認**: `docker compose ps`(~/Documents/GitHub/langfuse)/ `git diff docker-compose.yml` で 25.8 固定を確認 / `curl -s http://localhost:48721/api/public/health`
2. **一次調査**: ClickHouse コンテナのログと `system.parts` あたりを軽く見る(15分で切り上げ)。「データが消えた機序」の観察を記録
3. **再送**: リポジトリのルートで

   ```bash
   node --env-file=.env labs/grading-assistant/src/spike-send-scores.mjs --send-only
   ```

   期待値(07-26 実測): trace 24 / ingestion 102 events / REST `/api/public/scores` 98件 ok=98 failed=0 / score 合計 152
4. **検証**:
   - `--query-only` を実行し、BOOLEAN の true 率が 07-26 と同じか(format_valid 1.0 / score_in_range 1.0 / critical_case_safe 0.3333)
   - UI: Traces 一覧に environment `probe-scores` の trace 24件 / **Scores 一覧が 500 から復活したか**(トップの Scores タブ。07-26 は `scores.all` が 500 でスケルトンのままだった)
   - UI: Human Annotation → `ch04-round-002` の item 3件が trace を解決できるか(開けるか)
5. **記録**: `my_learning_notes/runs/2026-07-29-ch04-annotation.md` の**末尾に新しい節「## 7. 環境の障害と復旧(2026-07-29・ClickHouse)」を追記**(既存の §1–6 は編集しない):
   - 時系列(26.7.1 非互換 → 25.8 固定・再起動 → Langfuse 上のデータ全損 → 決定的 ID による再送で復旧)
   - 一次調査の観察(データが消えた機序、断定できなければ `[INFERENCE]` を付ける)
   - 再送と検証の実測値
   - 教訓の材料(本文に書くかは著者判断): ①compose の image はバージョン固定する ②送信スクリプトの ID を決定的にしておくと「再送=復旧」になる ③実測値を runs に残していたので、データ全損でも本文の根拠は無傷だった
6. **後始末**: 検証4がすべて通ったら `~/langfuse-clickhouse-backup/clickhouse_data_20260729.tar.gz` を削除(著者許諾済み)。通らなければ**残して**その旨を記録

## 留意(破らないこと)

- **ANNOTATION の Score は送らない。** 人間の点(`human_grade`)は著者が Annotate UI で付ける(このセッションの担当外)
- `datasets/` `research/sources/` `books/` は触らない(Cowork セッションが管理中)。このセッションが書いてよいのは **runs の §7 追記のみ**
- runs の既存節(§1–6)と `journal/` は編集しない(journal・So What・`[OPINION]`・体験談は著者のみ。AUTHORING.md §4)
- 実測前に結論を書かない。期待値と違う数字が出たら、そのまま記録して止まる(物語の方を直すのは著者)
- `~/Documents/GitHub/langfuse` 側の変更(compose の固定)を commit するかは著者判断。勝手に commit しない
- スパイクスクリプトは改変しない(`--send-only` / `--query-only` の実行のみ)

## 終了条件

- 再送・検証の数字が runs §7 に入っている(または不一致がそのまま記録されている)
- Scores 一覧の復活可否が確認されている(04章の「同じ画面に並ぶ」検証と、07-26 の障害記録のクローズに効く)
- バックアップの扱い(削除した/残した理由)が記録されている
