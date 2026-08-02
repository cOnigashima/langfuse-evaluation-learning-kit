# 実測: 08章 事前スパイク — 過去日付 timestamp の送信可否

- 指示: journeys/ch08.md「★回す前に必ず検証 `[TODO-VERIFY]`」（最優先。結果が章の実装方式を左右する）
- 実行日: 2026-08-01（JST 夕方）
- 実行者: Cowork セッション（Desktop Commander 経由で著者 Mac 上のローカル環境を直接実行）。ch07 実測と同方式
- 対象環境: 自前ホスト Langfuse **v3.224.1 OSS**（`http://localhost:48721`）/ ClickHouse 25.8 固定
- スクリプト: `langfuse-learning-kit-eval-lab/labs/grading-assistant/src/spike-timestamp-probe.mjs`（使い捨てスパイク。捨てるときはこの1本）
- 隔離: `environment=probe-ch08-timestamp` / tag `spike:timestamp-probe`。UI の Environment フィルタで除外・削除できる
- 実行: `node --env-file=../langfuse-evaluation-learning-kit/.env labs/grading-assistant/src/spike-timestamp-probe.mjs`

## 1. 先に結論

**過去日付は通る。08章は「実日付で n 日分の合成トラフィック」方式で実装できる** `[MEASURED]`。

1. **trace-create の `body.timestamp` に過去日付（2026-07-05〜07）を指定して送信 → 指定値そのままで保存された**。Trace API（`GET /api/public/traces/{id}`）の `timestamp` が `2026-07-05T03:00:00.000Z` 等を返す
2. **generation-create の `startTime` / `endTime` も過去日付が保存される**
3. **Score も過去日付になる。しかも2経路とも**: ScoreBody に `timestamp` を明示した変種（`probe_ts_body`）も、body に書かず ingestion イベントの envelope `timestamp` だけ過去にした変種（`probe_ts_envelope`）も、v2 scores API の読み出しで指定した過去日付を返した
4. **Metrics API v1 の日次バケツ（`timeDimension: {granularity: "day"}`）に過去日として乗る**。traces count が 7/05・7/06・7/07 に各1件、scores avg が日別に 5 → 1 → 3 と、送った値どおりに再現した
5. 空バケツ（7/03・04・08・09）は `count 0` / `avg 0` で返る——**2026-07-25 スパイクの「空の時間バケツは avg 0」を時間軸の外側（過去区間）でも再確認** `[MEASURED]`

## 2. 手順（要旨）

過去3日（2026-07-05 / 06 / 07。プロジェクト開始 7/24 より前で実データと混ざらない）× 各1 trace を Ingestion API（`POST /api/public/ingestion`）で一括送信。1 trace = trace-create + generation-create + score-create ×2変種（body timestamp あり/なし）の4イベント、計12イベント。日ごとに score 値を 5 / 1 / 3 と変え、日次バケツの平均が識別できるようにした。

- ingestion 応答: **207 / 12件すべて 201**・errors 0
- 非同期取り込みは **6秒**で読めるようになった（3秒間隔ポーリング）

## 3. 生データ（読み出し結果）

```text
A/B trace+observation: traceTimestamp=2026-07-05T03:00:00.000Z obsStart=同 obsEnd=+42s（06・07 も同様）
C probe_ts_body:     value=5/1/3 timestamp=2026-07-05/06/07T03:00:00.000Z
C probe_ts_envelope: value=5/1/3 timestamp=2026-07-05/06/07T03:00:00.000Z
D traces count × day:  07-03:0 07-04:0 07-05:1 07-06:1 07-07:1 07-08:0 07-09:0
D scores avg × day:    07-03:0 07-04:0 07-05:5 07-06:1 07-07:3 07-08:0 07-09:0（body/envelope 両変種で同一）
```

## 4. 08章の実装への含意

1. **journey の代替案（実時間で数日流す/metadata の日ラベルで時系列風に集計）は不要**。合成トラフィックは生成した瞬間に n 日分へ過去日付で撒ける。「合成データを n 日分として送信した」と本文に明記する方針はそのまま
2. Score の timestamp は **envelope 経由でも過去になる**ため、既存の送信スクリプトの流儀（body に timestamp を書かない）を変えずに済む。ただし**明示する方が読み手に親切**なので、本実装では body に書くことを推奨 `[OPINION]`
3. **未検証のまま残るもの（kickoff に送る）**: Online Evaluation（Live Observations）に常駐させた Judge が、**過去日付で backfill した Trace にも発火するか**。evaluator の対象判定が「取り込み時刻」基準なら発火する（過去日付でも新規取り込みではある）。発火しないなら、backfill 分の Judge Score はスクリプト経路（run-judge 方式）で付け、常駐は「当日」分で見せる二段構えになる。**事件の日の設計に効くので、合成トラフィックを本送信する前に小さく確かめる**
4. クリーンアップ: probe データは `probe-ch08-timestamp` に隔離済み。本送信の environment 設計（本番相当をどの environment に置くか）は kickoff で決める

## 5. 事故と後始末

なし（一発で完走。ポーリング1回目で取り込み確認）。
