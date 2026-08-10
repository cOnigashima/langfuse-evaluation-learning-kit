# ch03 三周目の前提実験 — Trace 設計・環境分離・残スクショ（単体で新セッションに渡せる）

作成 2026-08-04（ch03 二周目セッションの出口で生成）。背景の正本は `my_learning_notes/CONTEXT.md`「二周目」節。本稿 ch03（`books/langfuse-evaluation-notes/03-tracing.md`）は rough-draft v2.1 で、本文に `TODO(rewrite:…)` マーカーとして残件が埋めてある（`npm run revisions:list -- --chapter 03` で一覧）。このセッションはその残件を実験で潰す。**章の読み物を書くセッションではない。実験して、確定したことを本稿の TODO と差し替えるセッション。**

## 前提

- フォルダを2つ接続: 執筆リポ `langfuse-evaluation-learning-kit` + 実装リポ `langfuse-learning-kit-eval-lab`（labs/コードの修正は必ず eval-lab 側。ADR-0009）
- 環境: Langfuse v4.1.0（localhost:3000・INIT キーは `.env` に固定済み）/ LM Studio + `gemma-4-e4b-it-mlx` / eval-lab `.env` 設定済み
- 実測の運転は著者。AI は実装変更・記録・本稿の TODO 差し替えを担当

## 実験リスト（優先順）

### 1. v4 で「集計の軸」に何が使えるかを再検証する（他の全部の前提）

Trace 名の設計は「名前しか集計軸に使えない」という**旧環境（v3）の検証結果**に依存している。v4 で制約が残っているかを先に確かめる。

- Dashboards → Widgets → New Widget で、Metric に Score（score_absolute_error の平均）、Dimension の選択肢に何が並ぶかを記録する（model / trace name / tags / metadata / environment が選べるか）
- 判定: **metadata かタグが Dimension に使えるなら、実験2の A案が成立**。使えないなら現行設計（名前=型）継続の根拠が現在形で取れる
- どちらでも、確定した手順を本稿03の `TODO(rewrite:hands-on): Widgets…` と差し替える

### 2. Trace 名の再設計（著者要望 2026-08-04「case ID で引きたい」）

- A案: trace 名 = `grade_submission:<case_id>`（例 `grade_submission:it-http-003`）。回答の型はタグ `case_type:<型>` と metadata に残す
- 変更箇所: eval-lab `labs/grading-assistant/src/run-llm-experiment.mjs` の trace 名生成（`grade_submission:${case_type}` の箇所）
- 手順: 実装変更 → `npm run lab:llm`（約2分）→ UI で①case_id で引けるか（Trace Name フィルタ）②「型別の平均」が実験1で確認した軸で割れるか
- 判定: 両立すれば A案 採用で本稿03「Trace の名前は、なぜ case ID ではないのか」節を書き換え。両立しなければトレードオフを著者判断へ
- 注意: 名前は集計・比較の要なので、**決めたら ch04 以降も同じ設計で通す**（章ごとに変えると比較が壊れる）

### 3. 疎通（smoke）の environment 分離（著者違和感 2026-08-03「environment 別れてない」）

- `run-langfuse-experiment.ts`（smoke-check）は SDK が environment=`sdk-experiments` を強制している
- `LANGFUSE_TRACING_ENVIRONMENT=setup-check` を script 側で設定して上書きできるか実験。できなければ「疎通は sdk-experiments に入る」を docs/langfuse-setup.md に1行明記して終了（実害はない）

### 4. Tracing 一覧の全景スクショ

- Environment フィルタと検索窓が写る構図で1枚 → `my_learning_notes/assets/ch03/` → 確定版 `/images/ch03/`
- 本稿03の `TODO(rewrite:figure): Tracing 一覧の全体スクショ` と差し替え

### 5. 捏造の再現率（repeat 測定）

- `npm run lab:llm -- --repeat 3`（オプション名は `--help` で確認）で12件×3周
- 空回答（it-http-003）に何回目で・何回、非0点が付くか。点数のブレも記録
- 本稿03の :::message「毎回は起きない」に実測の数字を入れ、`TODO(rewrite:hands-on): 再現率の測定` を差し替え

### 6. OTel のホスト情報露出の扱い（2026-08-04 発見）

- Trace の metadata（resourceAttributes）にホスト名・ユーザー名・実行パスが載る。マスキングの注意を本稿03に1行戻すか著者判断。戻すなら「実業務では resourceAttributes も含めて送信前にマスキング方針を決める」の形で

## 出口

1. 実験結果を本稿03の該当 TODO マーカーと差し替え（確定しなかったものはマーカー更新）
2. 設計変更（実験2・3）が入ったら: eval-lab `.authoring/HANDOFF.md` に記録・両リポ diff クリーン確認
3. `CONTEXT.md` 二周目トラッカーの ch03 行に結果を1行追記
4. 検索500が未解決なら `cc_prompts/2026-08-04-search500-claude-code.md`（別プロンプト）の結果と合流させる
5. **ch04 の kickoff を `templates/second-lap-kickoff.md` から生成する**（このセッションで決めた Trace 名の設計・v4 UI の知見・AUTHORING §7 の書き方ルール3件（内部事情・コロン見出し・圧縮語）を「前章までで揃っている状態」に織り込む。R-18 の ADR 起票状況も1行）
