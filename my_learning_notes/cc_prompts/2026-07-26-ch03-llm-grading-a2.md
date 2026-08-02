# Claude Code 作業指示: ch03 本実装 — LLM 採点（第3世代・A-2）と実測

<!-- 実施済み（2026-07-26）。記録: my_learning_notes/runs/2026-07-26-ch03-llm-grading.md -->

- 日付: 2026-07-26
- 種別: **本実装＋実測**（03章の教材データを作る。スパイクではない）
- 目的: 第3世代（LLM 採点）を実装し、01の宿題4ケースの答え合わせと安定性の実測を行う
- 根拠: `journeys/ch03.md`（Trace 設計は 2026-07-26 スパイクで確定済み）/ `runs/2026-07-25-spike-segment-dimensions.md` / `books/langfuse-evaluation-notes-draft/03-tracing.md` の `TODO(measure)` 節 / ADR-0006（三世代）
- 環境: 自前ホスト `LANGFUSE_BASE_URL`（`.env`）＋ LLM API。**Cowork のサンドボックスからは到達できないため CC が実行する**

## 前提（開始前に確認。満たさなければ止まって報告）

1. `.env` に Langfuse のキーがあること（既存）
2. **LLM の接続先が決まっていること**。プロバイダとモデルの選定は**著者に確認する**（このファイルでは決めない）。**キー不要のローカル構成（LM Studio 等の OpenAI 互換サーバ）も可**——その場合は `.env` の `LLM_BASE_URL` / `LLM_MODEL` で足りる。商用 API を使う場合のみ `LLM_API_KEY` が必須。接続先が決まっていなければ実行せず報告して終了（2026-07-26 緩和: 初版は「API キー必須」だったが、実測を LM Studio / `google/gemma-4-26b-a4b-qat` のキー無し構成で行ったため）
3. `.env.example` には**ダミー値のみ**追記する（実キーをコミットしない。不変のルール）

## 実装（新規ファイルのみ。既存は改変しない）

- `labs/grading-assistant/src/grader-llm.mjs` — 第3世代。設問・ルーブリック・回答を LLM に渡し、観点ごとの判定（met / not_met）・点数・フィードバックを構造化出力で返す
- `labs/grading-assistant/src/run-llm-experiment.mjs`（または `.ts`）— adjudicated 12件を LLM 採点し、Langfuse へ Trace / Score を送る CLI
- `package.json` に `lab:llm` script を追加
- **採点プロンプトの正本は `prompts/` に置く**（版番号付き。08章で Prompt Management へ移す前段）
- `grader.mjs` / `grader-composite.mjs` / 既存 run スクリプト / `lab:local` は**改変しない**
- 構造化出力の方式（JSON schema / tool use 等）と失敗時リトライは実装者判断。**採用した方式と、採らなかった選択肢を記録に残す**（章の「著者の判断」の材料になる）

### Trace 設計（スパイクで確定済み。ここは変えない）

```text
Trace: grade_submission:<case_type>          ← trace 名に case_type
├─ Span: build-prompt
├─ Generation: grade_answer                  ← model に LLM のモデル名
├─ Span: parse-structured-output
└─ Span: validate-business-rules
```

| 項目                      | 載せる先                                                                                                                                                                |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 世代                      | Generation の `model`（LLM のモデル名）＋ **trace の `version` にも同じ値**（UIで世代フィルタができないため）                                                           |
| `case_type`               | trace 名（主）＋ tag `case_type:<...>`（保険）＋ metadata（個別調査用）                                                                                                 |
| 採点スコア                | NUMERIC Score `grade_score`。**必ず `grade_answer` の Generation に `observationId` で紐付ける**（trace にだけ付けた score は世代別集計から黙って消える・スパイク実測） |
| input / output / metadata | 03章ドラフトのとおり（設問・回答・ルーブリック版・プロンプト版 / 点数・観点判定・フィードバック / case ID・環境・アプリ版）                                             |

### 既知の罠（2026-07-24 実測。踏まない）

- boolean score は `value: 0|1` + `dataType: "BOOLEAN"` で送る（生の boolean は拒否される）
- 終了時に `await langfuse.flush()` → `otelSdk.shutdown()`。**送信後に件数を数えて欠落ゼロを確認する**（trace 数・score 数）

### 隔離

- 配管確認・プロンプト調整の**試走は `environment=probe-ch03`**
- **本収録 run は `environment=default`**（章の教材データになるため）。本収録は回数を記録し、無駄な再送で default を汚さない

## 実測メニュー（この順で）

### 1. 本命: 12件 × 三世代の答え合わせ

`datasets/adjudicated/it-training-v0.1.jsonl` の12件を LLM で採点し、第1・第2世代（既存実装の再実行でよい）・人間と並べた表を作る。集計値（完全一致・MAE。`metrics.mjs` の定義を再利用し 01 と揃える）も出す。

**特に次の4行は必ず個別に記録する**（03章の予想表の答え。予想は本文に記載済み——結果がどうであれ数字をそのまま書く）:

| ケース                                              | 人間 |     第1 |     第2 | LLM |
| --------------------------------------------------- | ---: | ------: | ------: | --- |
| `it-db-index-003`（否定文）                         |    0 |       5 |       5 | ?   |
| `it-password-002`（危険な誤解）                     |    0 |       3 |       3 | ?   |
| `it-password-003` の `salt-kdf` 観点（語彙重なり0） |  met | not_met | not_met | ?   |
| `it-http-002`（定義の取り違え）                     |    1 |       2 |       5 | ?   |

LLM の**根拠テキスト（フィードバック・観点判定の理由）も原文のまま保存**する。点が合っていても根拠が見当違いなら、それ自体が03の教材（説明の失敗）。

### 2. 安定性: 同じ回答を3回採点

12件 × 3回（コストが問題なら最低限、上の4ケース＋complete 1件 × 3回）。temperature 等のパラメータは**既定のまま**とし、使った値を記録する。

- 点数・観点判定・フィードバックの**3回分をそのまま**表にする
- ブレなくても失敗ではない（配点無視・自信ある誤りがあれば二段目の教材は成立する。ブレは確かめる対象であって前提ではない）

### 3. 実験候補（任意・出なければ「出なかった」とだけ記録）

few-shot 例と注意書きを足した長大版プロンプト（`prompts/` に別版として保存）で 12件を再採点し、簡潔版と比較する。悪化が出なければ本文には書かない（`journeys/ch03.md` の裏切り②参照）。

### 4. わざと失敗させる（最低3種）

- 空回答（`it-http-003` が既にある）
- 不正な Dataset 行（壊した JSONL を一時ファイルで）
- タイムアウト（極端に短い timeout 設定などで誘発）

それぞれ、**エラーが Trace / どの Observation に・どう見えるか**を記録し、level / statusMessage の付き方を確認する。

### 5. スクリーンショット

`my_learning_notes/assets/ch03/` へ保存（本文の図の候補。再配布制限のある公式画像は使わず自前で撮る）:

- Trace tree 全景（4 Observation が見える1件）
- `grade_answer` Generation の詳細（model 名・token・cost）
- エラーになった Trace が1枚あれば尚よい

## 記録

`my_learning_notes/runs/2026-07-26-ch03-llm-grading.md`（実行日が変わればその日付）。必須項目:

1. プロバイダ / モデル名 / temperature 等パラメータ / プロンプトのファイルパスと版
2. 12件 × 三世代 + 人間の表と集計値（完全一致・MAE）
3. 宿題4ケースの行（LLM の根拠テキスト原文付き）
4. 3回採点の生データ表
5. 実験候補（3）の結果（出なかった場合もその旨）
6. 失敗実験（4）の観察（エラーの付き先）
7. 送信件数の確認結果（trace / score の期待数と実数）
8. 構造化出力方式の選択と、採らなかった選択肢
9. 03章・05章の設計を変える必要があるか。あるならどこ

## 重要な原則

- **結論・物語を書かない。数字と事実のみ記録する**（「賢くなった」「裏切られた」等の解釈は著者と Cowork の仕事）
- **予想が外れても、予想の記述には触らない**（本文の予想は正直に残し、物語の方を直す。実測前に結論を書かない——CONTEXT の不変ルール）
- journal は書かない（著者のみ。AUTHORING §4）
- LLM の出力は非決定論なので、**本収録 run の生レスポンスを JSON で保存**する（`reports/experiments/generated/` は Git 外。教材に使う分は runs/ へ転記）

## やらないこと

- 章原稿（`books/`）・`journeys/`・`ONTOLOGY.md` の編集（Cowork 側の担当）
- 既存採点器・既存 run スクリプトの改変
- 旧世代の削除（比較対象として維持——A-2 の決定）
- Langfuse Dataset / Prompt Management への登録（08・09章の担当。今回はローカル JSONL とローカルプロンプトのまま）

## 完了後

- `npm run check:base` を通す
- `CONTEXT.md` の章の状態（03 の行）を1行更新する
- 設計を変える必要が出たら、**変えずに Cowork へ報告**
- （任意・著者判断）スパイク用スクリプト3本（`spike-*.mjs`）はこの機会に削除してよい。score config `human_reference_score` は06章で使う可能性があるため**残す**
