# 2026-08-04 Langfuse v4 検索窓 500（events.all）— 診断・回避・上流 issue ドラフト

きっかけ: `cc_prompts/2026-08-04-search500-claude-code.md`。三周目の実験中に、Tracing の検索窓へ
`it-http-003` と入れると `Internal Server Error / Path: events.all` が出た。

## 何だったか

[MEASURED] `langfuse-web` のログに ClickHouse の例外:

```
Enable the setting 'enable_full_text_index' to use function hasAllTokens (Code: 344, SUPPORT_IS_DISABLED)
```

v4 の全文検索は `events_full` に対して `hasAllTokens(...)` のトークン前置フィルタを組み立てるが、
ClickHouse 25.12 でこの関数を使うのに要る `enable_full_text_index = 1` が送られていなかった。

[MEASURED] ClickHouse に直接叩いて確認: 設定なしで同じ例外、`SETTINGS enable_full_text_index = 1`
を付けると正常終了。

[SOURCE: langfuse/langfuse `packages/shared/src/server/clickhouse/client.ts` v4.1.0 L34-40, L103-121]
設定を送るのは `getServiceClickhouseSettings()` の中で、条件は
`preferredClickhouseService === "EventsReadOnly"` **かつ** `isEventsTableReadPathEnabled()`。
後者は `LANGFUSE_ENABLE_EVENTS_TABLE_*` など5つの opt-in env のどれかが文字列 `"true"` であることを要求する。

[MEASURED] `docker compose exec langfuse-web env | grep EVENTS_TABLE` は空。公式 compose はこれらを渡さない。
一方で v4 は既定で `events_full` を読む（#14812 で既定値が反転）。**読み取り先だけ切り替わって、
設定を送るゲートが古い opt-in env のまま取り残されている**のが原因。

[MEASURED] v4.1.0 / v4.2.0 / v4.3.0 / v4.3.1 で当該コードは同一。
`git diff v4.1.0 v4.3.1 -- packages/shared/src/server/clickhouse/client.ts packages/shared/src/server/queries/clickhouse-sql/`
が空。**バージョンを上げても直らない。**

[MEASURED] GitHub issues を `enable_full_text_index` / `hasAllTokens` / `events.all` で検索したが、
この症状の既存 issue は無し。

## どう直したか

[MEASURED] `~/Documents/GitHub/langfuse/docker-compose.override.yml`（追跡外の新規ファイル。
本体コードと `docker-compose.yml` は無変更）:

```yaml
services:
  langfuse-web:
    environment:
      LANGFUSE_ENABLE_EVENTS_TABLE_UI: "true"
  langfuse-worker:
    environment:
      LANGFUSE_ENABLE_EVENTS_TABLE_UI: "true"
```

`docker compose up -d` 後、検索は 500 を出さなくなった。

## この env の影響範囲（あとから追い直した）

[MEASURED] v4.1.0 のタグを全ファイル `git grep`（テストと md を除く）した結果、
`LANGFUSE_ENABLE_EVENTS_TABLE_UI` を読む場所は2箇所だけ。

1. `packages/shared/src/server/clickhouse/client.ts:36` — `process.env[key]` を直接読む。**効くのはこちら**
2. `web/src/features/web-callouts/server/targetValidation.ts:351` — `env.LANGFUSE_ENABLE_EVENTS_TABLE_UI === "true"`

[MEASURED] **2 は動かない。** この変数は `web/src/env.mjs` の schema にも `runtimeEnv` にも
一切登場しない（v4.1.0 / v4.3.1 / main いずれも `grep EVENTS_TABLE` が空）。t3-env が返す
オブジェクトは宣言済みキーしか持たないので、`env.LANGFUSE_ENABLE_EVENTS_TABLE_UI` は
process.env に何を入れても `undefined` のまま。web-callouts のフォールバック分岐には届かない。

[MEASURED] `isEventsTableReadPathEnabled()` の呼び出し元も client.ts の1箇所のみ。
読み取り先テーブルの選択には関与しない（テーブル選択は別経路）。

つまり実効は **ClickHouse クエリに `enable_full_text_index: 1` を足すことだけ**。
この設定は text index 系関数の使用を許可するゲートで、Langfuse 自身がマイグレーション DDL で
同じ `SETTINGS enable_full_text_index = 1` を使っている。データにも schema にも触らない。
今回の作業も web / worker の再起動のみで、ClickHouse / postgres は起動したまま。

worker にも入れたのは、worker 側の `EventsReadOnly` クエリも同じ shared パッケージを通るため。
こちらは「直る側」でリスクではない。

残るリスク:

- 上流がこのフラグに新しい意味を持たせた場合、アップグレード時に一緒に有効化される。
  現状は main でも参照2箇所・env schema 未宣言なので当面は無害だが、**バージョンを上げるときに再確認する**
- 上流が正しく直したら、この override は無害な no-op になる。放置しても壊れない
- [INFERENCE] 「設定を有効にしてもクエリ結果の意味は変わらない」は、これが許可ゲートであることからの推論。
  ClickHouse の挙動を網羅的に試したわけではない
- [TODO-VERIFY] 確認したのは Tracing の検索だけ。Sessions / Scores / Observations も同じ
  `EventsReadOnly` 経路なので同様に直っているはずだが、未確認

## 検索窓が見ている範囲（500 とは別の話）

[SOURCE: `packages/shared/src/server/queries/clickhouse-sql/search.ts` L50-115]
検索窓が見るのは **id / name / user_id と input / output だけ**。metadata は含まれない。

[MEASURED] だから `it-http-003` は 0 件が正しい（ClickHouse 上でも input/output/name には存在せず、
metadata にのみ存在）。復旧確認は input に含まれる `http-idempotency` で行い 6 件ヒット。
metadata を引くときは **`metadata.external_case_id:it-http-003`** 記法を使う → 9 件ヒットし、
`grade_submission:empty` が並ぶ。検索窓がフィルタチップに変換してくれる。

## 記録した先

- eval-lab `docs/langfuse-setup.md` の「うまくいかないとき」表に1行追加（症状・原因・対処・回避策）
- 上流 issue は著者が cOnigashima アカウントで投稿する（gh は onishi-precena で入っているため CLI は使わない）
- **投稿済み（2026-08-04）: [langfuse/langfuse#15750](https://github.com/langfuse/langfuse/issues/15750)**
- 追記（2026-08-04・Cowork セッション実測）: `metadata.<key>:<値>` のチップ記法は **override を外した素の v4.1.0 でも動作**（`EVENTS_TABLE` 系 env 0件の状態でフィルタ URL が Total 9 を返すことを確認）。チップは `hasAllTokens` を通らないため、読者の素環境でも成立する動線

## 上流 issue ドラフト

投稿先: https://github.com/langfuse/langfuse/issues/new?template=bug_report.yml

### Title

```
bug: self-hosted v4 UI search returns 500 on events.all — enable_full_text_index is never sent to ClickHouse
```

### Describe the bug

On a self-hosted v4 deployment brought up with the official `docker-compose.yml`, typing anything into
the Tracing page search box fails. The UI shows an `Internal Server Error` toast with `Path: events.all`
and the table renders empty.

`langfuse-web` logs the underlying ClickHouse error:

```
ClickHouse query failed with non-retryable error: Enable the setting 'enable_full_text_index'
to use function hasAllTokens: In scope SELECT e.span_id AS id, ... FROM events_full AS e
WHERE (e.project_id = '...') AND ...
```

(ClickHouse `Code: 344 ... (SUPPORT_IS_DISABLED)`.)

The v4 search path builds a `hasAllTokens(...)` token prefilter against `events_full`, but the
`enable_full_text_index = 1` setting that ClickHouse 25.12 requires for that function is never sent,
so every content search fails.

Expected: the search box returns matching traces.

### Steps to reproduce

1. Start the stack with the stock compose file, adding only the `LANGFUSE_INIT_*` variables to `.env`
   (no other env overrides):

   ```bash
   docker compose up -d
   ```

2. Send any trace to the project so the table is not empty.
3. Open **Tracing** and type any string into the search box (default search types `id` + `content`),
   press Enter.
4. An `Internal Server Error` / `Path: events.all` toast appears and the list is empty.
5. `docker compose logs langfuse-web | grep hasAllTokens` shows the ClickHouse exception above.

The same failure reproduces directly against ClickHouse:

```sql
-- fails: Code 344, SUPPORT_IS_DISABLED
SELECT count() FROM events_full
WHERE project_id = '<project>'
  AND hasAllTokens(lower(input), arraySlice(arrayDistinct(tokens(lower('foo'))), 1, 64));

-- succeeds
SELECT count() FROM events_full
WHERE project_id = '<project>'
  AND hasAllTokens(lower(input), arraySlice(arrayDistinct(tokens(lower('foo'))), 1, 64))
SETTINGS enable_full_text_index = 1;
```

### Langfuse Cloud or self-hosted?

Self-hosted

### If self-hosted, what version are you running?

v4.1.0 (`langfuse/langfuse:4`, `langfuse/langfuse-worker:4`). The relevant code is unchanged in v4.2.0,
v4.3.0 and v4.3.1 — `git diff v4.1.0 v4.3.1 -- packages/shared/src/server/clickhouse/client.ts
packages/shared/src/server/queries/clickhouse-sql/` is empty — so upgrading does not help.

### SDK and integration versions

Not SDK related — this is the web/server read path. Stack, all from the stock compose file:

- clickhouse/clickhouse-server:25.12 (reports 25.12.11.4)
- postgres:17, redis:7, cgr.dev/chainguard/minio
- Docker Desktop on macOS, linux/arm64 images

### Additional information

**Root cause.** `ClickHouseClientManager.getServiceClickhouseSettings()` only adds
`enable_full_text_index: 1` when the preferred service is `EventsReadOnly` **and**
`isEventsTableReadPathEnabled()` returns true (`packages/shared/src/server/clickhouse/client.ts`,
L103–121 at v4.1.0):

```ts
const eventROSettings: ServiceClickhouseSettings =
  preferredClickhouseService === "EventsReadOnly" && this.isEventsTableReadPathEnabled()
    ? { enable_full_text_index: 1 }
    : {};
```

`isEventsTableReadPathEnabled()` requires one of these env vars to be literally `"true"` (L34–40):

```ts
const EVENTS_TABLE_READ_PATH_ENV_KEYS = [
  "LANGFUSE_ENABLE_EVENTS_TABLE_OBSERVATIONS",
  "LANGFUSE_ENABLE_EVENTS_TABLE_UI",
  "LANGFUSE_ENABLE_EVENTS_TABLE_FLAGS",
  "LANGFUSE_ENABLE_EVENTS_TABLE_V2_APIS",
  "LANGFUSE_MIGRATION_V4_ALLOW_PREVIEW_OPT_IN",
] as const;
```

The official `docker-compose.yml` passes none of these (`docker compose exec langfuse-web env |
grep EVENTS_TABLE` returns nothing), yet the read path still queries `events_full` — in v4 the events
tables are read by default (those env defaults were flipped in #14812). So the query targets the events
tables and uses `hasAllTokens`, while the
setting that makes `hasAllTokens` usable is withheld — the gate and the actual read path have drifted
apart. Any stock self-hosted v4 install should hit this the first time a user types into the search box.

**Workaround.** Setting one of the opt-in flags restores search. Verified with a compose override:

```yaml
services:
  langfuse-web:
    environment:
      LANGFUSE_ENABLE_EVENTS_TABLE_UI: "true"
  langfuse-worker:
    environment:
      LANGFUSE_ENABLE_EVENTS_TABLE_UI: "true"
```

After `docker compose up -d`, searching returns results and no error is logged. (Metadata lookups can
also use the `metadata.<key>:<value>` filter syntax, which does not go through `hasAllTokens`.)

**Suggested fix.** Decouple the ClickHouse setting from the legacy opt-in env flags: send
`enable_full_text_index: 1` whenever the query actually targets the events tables (i.e. for the
`EventsReadOnly` service), since in v4 that read path is on by default. Adding the flag to the shipped
compose file would also unbreak fresh installs, but only papers over the mismatch.

### Are you interested in contributing a fix for this bug?

Yes

## 投稿後にやること

- ~~issue 番号をこのファイルと eval-lab の `docs/langfuse-setup.md` の該当行に追記する~~ → 済（2026-08-04・#15750 を両ファイルに追記）
- 03章で検索窓に触れる箇所があれば、「metadata は検索窓では引けない」を本文の注意に反映するか判断する → 三周目実験セッションで本稿03の :::message 差し替えと合わせて反映中
