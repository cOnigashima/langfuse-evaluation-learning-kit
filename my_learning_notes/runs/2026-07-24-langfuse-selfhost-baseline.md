# Experiment report: 自前ホスト Langfuse へ baseline を送信

- Date: 2026-07-24
- Env: self-hosted Langfuse v3.224.1（Docker Compose, local, web=`http://localhost:48721`）
- Task: `labs/grading-assistant/src/run-langfuse-experiment.ts`（keyword baseline v0.1）
- Dataset: `datasets/regression/it-training-regression-v0.1.jsonl`（架空・9件）
- Project: `grading-assistant` / Org: `learning-kit`（headless init）

## 目的

`lab:langfuse` が自前ホストへ Trace と Score を実際に送れるかを確認し、ローカル集計
（`lab:local`）と一致するかを見る。

## 集計（SDK 出力）

- score_absolute_error（平均）: 2.111 → `lab:local` の MAE 2.111 と一致
- format_valid（平均）: 1.000
- mean_absolute_error（run 級）: 2.111

## 実測で見つかった不具合（重要）

`[MEASURED]` いずれもこのリポジトリの実行で確認。

### 1. boolean score が取り込み時に拒否される

`format_valid` evaluator が生の boolean を返していたため、score 取り込み API が
`expected number/string, received boolean`（ZodError）で拒否。ClickHouse の
`format_valid` は 0 件だった。

- 修正: `value: valid ? 1 : 0` ＋ `dataType: "BOOLEAN"` を返す（Langfuse の BOOLEAN
  score は 0/1 の number で表現する）。

### 2. 終了時に score が取りこぼされる

`finally` で `otelSdk.shutdown()`（Trace 用）しかしておらず、Score を送る
`LangfuseClient` のバッチキューを flush せずにプロセス終了していた。結果、9件中5件
しか取り込まれない非決定的な欠落が発生。

- 修正: `await langfuse.flush()` を shutdown 前に追加。

### 検証（ClickHouse 直接カウント）

| 状態             |  traces | format_valid | score_absolute_error |
| ---------------- | ------: | -----------: | -------------------: |
| 修正前ラン後     |      18 |            5 |                   10 |
| flush 修正ラン後 | 27 (+9) |      14 (+9) |              19 (+9) |

flush 修正後のランは item 級 score を 9件ずつ完全に取り込んだ（差分 +9）。

## 未解決

- `[TODO-VERIFY]` public API `GET /api/public/scores` が 0 を返す一方、ClickHouse には
  score 行が存在する読み取り不整合。UI（ClickHouse 読み）での表示は別途確認する。
- local data 実験は Trace/Score を作るが、Langfuse-hosted Dataset の run 比較画面は
  作らない（SDK の Note どおり）。dataset 同期は後続。

## 次

- UI（`:48721`）で Trace と Score、Score Config の見え方を確認（04-scores の未解決点）。
- 上記2修正後の grader/metrics は不変。`npm run test` で回帰確認。
