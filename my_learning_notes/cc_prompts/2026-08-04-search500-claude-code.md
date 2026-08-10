# Claude Code 用プロンプト: Langfuse v4 検索窓の 500（events.all）を診断して直す

以下を Claude Code にそのまま貼る。作業ディレクトリは **Langfuse を clone したディレクトリ**（docker compose が動いている場所）で起動すること。

---

ローカルの Langfuse 自前ホスト環境で、UI の検索が壊れている。診断して、可能なら直してほしい。

## 状況

- Langfuse v4.1.0 を公式 docker compose で運用中（http://localhost:3000、このディレクトリに compose がある）
- postgres はホスト側 5433 に変更済み。DB は INIT キーで再現可能（`.env` に LANGFUSE_INIT_* あり）なので、コンテナの再作成は安全。ただし **`docker compose down -v` はしない**（Trace データを残したい）
- 症状: Tracing 画面上部の検索窓に `it-http-003` と入力すると、右上に「Internal Server Error / Path: events.all」のトーストが出て一覧が空になる（2026-08-04 に確認）
- 関連しそうな既知 issue: langfuse/langfuse#14496（scores.all の 500）、#11245（Tracing タブ 500）、#14480（Scores ページ 500）。いずれも自前ホスト+ClickHouse 系。events.all ぴったりの issue は見つかっていない

## やってほしいこと（順に）

1. **エラーの実体を取る**: ブラウザで再現してもらう代わりに、まず `docker compose logs --since 30m langfuse-web | grep -i -B2 -A15 "events.all\|TRPCError\|error"` でスタックトレースを取る。足りなければ worker と clickhouse のログも見る
2. **原因を特定する**: ClickHouse のクエリ失敗（テーブル/カラム不存在・マイグレーション未完・メモリ）か、アプリのバグかを切り分ける。ClickHouse に入るなら `docker compose exec clickhouse clickhouse-client` でエラーに出たクエリを手で叩いてよい
3. **既知の修正を探す**: エラーメッセージで langfuse/langfuse の GitHub issues と v4.1.x〜v4.2.0 のリリースノートを検索する。修正済みなら、`docker compose pull && docker compose up -d`（`:4` タグの範囲で）を試す。`:4` がまだ 4.1.0 を指していて修正が 4.2.0 にある場合だけ、compose の image を `langfuse/langfuse:4.2.0` / `langfuse-worker:4.2.0` に**一時的に**固定して検証し、結果を報告（恒久固定にするかは私が決める）
4. **再テスト**: UI の検索窓で `it-http-003` を検索し、`grade_submission:empty` の Trace（metadata の external_case_id=it-http-003）がヒットするか確認
5. **記録**: 原因と対処を、eval-lab リポジトリ（`~/Documents/GitHub/cOnigashima/langfuse-learning-kit-eval-lab`）の `docs/langfuse-setup.md` の「うまくいかないとき」表に1行で追記。直らなかった場合も「原因・上流 issue へのリンク・回避策（Filters を使う）」を書く

## 制約

- `docker compose down -v` 禁止（データ消える）。`stop` / `up -d` / `restart` は可
- Langfuse リポジトリ本体のコードは書き換えない（compose の image タグ変更のみ可）
- 最後に、①原因 ②やったこと ③検索が使えるようになったか ④setup 文書に何を書いたか、を短く報告して
