# ch05 二周目キックオフ — 本文読者テスト（クリーンルーム）

作成 2026-08-06（ch04 二周目セッションの出口で生成。テンプレ=`templates/second-lap-kickoff.md`）。背景の正本は `my_learning_notes/CONTEXT.md`「二周目」節・`AUTHORING.md` §5/§6.6/§7・ADR-0009〜0011。

## セッションの前提（開始時に確認）

- **フォルダを2つ接続**: 執筆リポ `langfuse-evaluation-learning-kit` と実装リポ `langfuse-learning-kit-eval-lab`
- 入力（読者テスト対象）: `books/langfuse-evaluation-notes-draft/05-prompt-management.md`（draft・凍結）
- 出力: `books/langfuse-evaluation-notes/05-prompt-management.md`（本稿）
- プレビュー: `npm run zenn:preview`
- **操作・実行はすべて eval-lab リポジトリで**（ADR-0009。labs/datasets/prompts を執筆側で直接編集しない）
- **ch04 のクローズ残件が済んでいるか先に確認**: ①answer-check の実行結果（コンソール全文）が本稿04 の「実行結果の見本」に転記済みか ②スクショ確定（冒頭 Scores 一覧の撮影・/images/ch04/ 書き出し）③journal 3行・CONTEXT トラッカー ch04 行。未了ならこのセッションの冒頭で片付ける
- **前章までで揃っている状態**（2026-08-06 ch04 二周目時点）:
  - Langfuse **v4.1.0 フレッシュ**・採点 LLM = `gemma-4-e4b-it-mlx`（ADR-0010）・Trace 名 = A案 `grade_submission:<case_id>`・environment 3層（default / probe-* / sdk-experiment）
  - **ch04 の実測で増えたもの（すべて default）**: Score Config `human_grade`（NUMERIC 0–5・作成後変更不可）／human_grade の Score（it-http-003 に 0=Annotate 直付け・it-http-002 に 1=Queue 経由。どちらも grade_answer の Observation 側）／Annotation Queue `grading-review`（human_grade のみ紐付け・1 item 処理済み）／`score_absolute_error` 36件（**Claude Code セッションで完了予定・件数は要確認**。スクリプト=`lab:answer-check`）
  - **v4 の UI 経路（2026-08-04〜06 実測）**: Annotate は Trace 詳細右上・パネルは Observation Scores / Trace Scores の2欄／Score Config は Settings → Scores Configs（Annotate パネルの Manage score configs からも）／Queue は Human Annotation → New queue・完了は Mark Completed／Corrected Output は item プレビューの Output の下に健在
  - **v4 公開 API の移行（2026-08-06 実測・重要）**: `GET /api/public/traces`（一覧）=404／`GET /api/public/v2/scores`=404（→v3 指示）／v3/scores のページングは page パラメータ拒否（正仕様は Claude Code セッションの HANDOFF 追記を参照）。**draft 05 に API 経由の読み取りがあれば全部この罠を踏む**
  - AUTHORING §7 の書き方ルール（内部事情・コロン見出し・圧縮語の3件を含む）を最初から適用
  - 用語「参照点」の後継は**保留のまま持ち越し**（gold label 系が有力・一次出典=Pustejovsky & Stubbs 当たり済み。本稿03/04 に TODO(rewrite:term) 設置済み。この章でも仮称「合意して作った正解の点」「人間の点」で通す）

## 章固有ミッション

- **R-20 の判定（最優先・セッション冒頭）**: 04↔05 の章順を入れ替えるか。この読者テスト自体が実測材料——「直す章を先に読んだとき、点の不在がどれだけ痛いか」を著者が読者として体感し、入口で判定する（REVISIONS R-20。2026-08-04 著者仮説「人間はプロンプトを先に変えたがる」）
- **ch04 の手形を落とす**: 「ch04 で付けた人間の点が実際に働く場面（直す前後の誤差比較）を読者が見たか」をこの章のクローズ条件に足す（2026-08-06 著者不安「Annotation つけてどうすんの？が 05/06 で本当に解消されるか」への回答はこの章の実装で示す）
- **draft 05 の古びの筆頭**: 「自分の run を引く手がかりは Tags だけ」の記述は旧設計。現在は Trace 名 A案 `grade_submission:<case_id>`・metadata チップ記法・environment 3層で引ける。該当節を全面更新
- **R-04**: `run-0`〜`run-4` の内部ラベルを読者向けの呼び方（「ガードだけ入れた回」「プロンプトを直した回」等）へ置換
- **別セッション取得済みの著者FB 3件**（`runs/2026-08-01-ch05-author-fb-hands-on.md`）: FB-1 事故の段落は削る／FB-2 操作の再現手順が無い→6点セット／FB-3 文章が多すぎる
- **v4.1.0 で経路を全部再確認**（draft は v3.224.1 時点。Prompts / Playground まわりの画面再編に注意）
- **実測値は旧モデルの数値**: ガード前後の突合表などは gemma-4-e4b-it-mlx で再実測前提（`npm run lab:llm -- --guard` 系。読者テストがそのまま再実測になる）

## ステップ0（環境に変更がある場合のみ）

- 環境の新設は不要
- 走らせるスクリプトの Trace 名・environment を実行前に点検（`run-llm-experiment.mjs` は A案・default 済み。`lab:register-prompts` 等のプロンプト登録系は送信なし＝点検対象外の見込み）

## 目的

著者が `runs/` を開かず、**draft 本文だけを頼りに同じ操作・同じ結果を再現できるか**をテストし、発見を反映した**本稿 ch05 を書き起こす**。

## 役割分担・ルール（全章共通。詳細は CONTEXT「二周目」節）

- 著者: プレビューで draft を読み、本文の手順どおりに操作。詰まりは即口に出す。山場のスクショ担当
- AI: FB を本稿へ反映（draft は編集しない）。6点セット・R-14・R-03 初出定義・R-10 実測表ヘッダ・AUTHORING §7 を最初から。labs 修正は eval-lab 側。`runs/` の先回り参照はしない
- 書く量は R-12（読者が詰まるか）。環境の失敗は eval-lab ドキュメントへ（ハッピーパス方針）

## ch05 の既知の穴（AI 用の答え合わせリスト——**著者はテスト前に読まない**）

<!-- REVISIONS「05 Prompt管理」節 + runs/2026-08-01-ch05-author-fb-hands-on.md + ch04 二周目の発見（2026-08-06 生成時点） -->

- `term` R-04 の発生源が本章（`run-0`〜`run-4`）。draft 通読時に必ず著者が引っかかる
- `hands-on` FB-2: 操作の再現手順が無い。`register-prompts.mjs` は 2026-08-01 に `npm run lab:register-prompts` 化・README 追記済み（器の穴は解消済み・本文への反映が未）
- `density` FB-3: 文章が多すぎる（27.6KB）。R-02 の一般化元
- 素の使い方節は ch05 が実例（AUTHORING §6.6 の型の出どころ）——ただし v3 画面での記述なので v4 経路の再確認が要る
- 「仕組み上当然の挙動を『予想と違った』として演出しない」（AUTHORING §7 2026-08-01 追加)の発覚元が本章の `latest` label の件。書き起こしで同種の演出を再生産しないこと
- ch04 との接続: 04 末尾「次章へ」は「捏造の4点を付けた採点器を直す。良くなったかは人間の点との誤差で言う」と予告している。**05 側でこの受けを書く**（直した後に `lab:answer-check` を再実行して誤差の前後比較を見せる、が最有力の絵）
- 事故段落（FB-1）は削り、教訓だけ残すなら1〜2文へ圧縮（ch04 の「つまずいたら」圧縮と同じ型）

## 出口（この順で閉じる）

1. 6点セットが本稿で埋まったか判定
2. **クローズ判定**: 著者が本稿だけで再現できたか（AUTHORING §5）＋**ch04 の手形**（人間の点が働く場面を見たか）
3. スクショ確定版を `/images/ch05/` へ（素材は `my_learning_notes/assets/ch05/`。命名は内容で付ける——「スクリーンショット …」のまま置かない）
4. journal 3行（著者）＋ CONTEXT 二周目トラッカー ch05 行を1行更新
5. **ch06 kickoff を `templates/second-lap-kickoff.md` から生成**。織り込むこと: R-20 の判定結果／用語保留の持ち越し／Corrected Output→Dataset の接続（04 で予告済み）／v4 API 移行の罠／このセッションの発見
6. 設計変更（labs 修正）が入ったら eval-lab `.authoring/HANDOFF.md` に記録・両リポ `diff -rq labs datasets prompts` クリーン確認
