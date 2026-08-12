# ch05+ch06 クリーン再走 手順書（実測転記の一括パス）

作成 2026-08-10（ch06 書き起こしセッションの出口で生成）。目的: **本稿05 の【実測待ち】2箇所と本稿06 の【実測待ち】全表を、v4.1.0 × gemma-4-e4b-it-mlx の1回のクリーン再走で埋める**。同じ regression 9件を使うため一括が効率的（ch06 kickoff の指摘どおり）。

- 実行環境: eval-lab リポジトリ（ADR-0009。labs/datasets/prompts を触るのは eval-lab 側のみ）
- 前提: Langfuse v4.1.0 起動（フレッシュ or 既存）・LM Studio に `gemma-4-e4b-it-mlx`・`.env` 設定済み
- 転記先: `books/langfuse-evaluation-notes/05-prompt-management.md`（マーカー2箇所）/ `books/langfuse-evaluation-notes/06-datasets-and-experiments.md`（マーカー6箇所）
- **CONTEXT / AUTHORING / REVISIONS へ書き戻す前に、必ず現物をその場で読み直す**（並行セッション事故防止）

## 0. 先に著者判断が要ること（2件）

1. **it-sql-003 の出荷状態**: 本稿06 は「割れたまま（A=5/B=3・未裁定）→ 章内で読者が裁定 → 集計が動く」という設計。しかし現在の `datasets/adjudicated/it-training-v0.1.jsonl` は it-sql-003 が**裁定済み（人間5点・decided_at 2026-08-01）**で出荷されている。案: **v004 を `prompts/grading/reference/` に移したのと同型**で、出荷状態は「未裁定」に戻し、裁定後の完成形は reference 相当の場所（または本文の指示）に置く。読者は ch06 の該当節で裁定を自分で適用する。→ 採否を決めてから手順2を実行
2. **裁定適用の導線**: 読者に JSONL を手で編集させるか、`lab:apply-adjudication` 的な小スクリプトを足すか。足すなら eval-lab 側の実装課題（HANDOFF に記録してから）

## 1. 状態リセット（クリーンな読者経路の再現）

- hosted プロンプト `it-training-grader` を削除（UI: Prompts → 削除。著者環境には旧4版が登録済みのため）
- `prompts/grading/v004.md` が**無い**ことを確認（reference/ にあるのが正。読者は章内で自作する）
- Langfuse 上の Dataset `it-training-regression-*` / `it-training-holdout-*` が残っていれば削除
- 手順0-1 を採る場合: `datasets/adjudicated/it-training-v0.1.jsonl` の it-sql-003 を未裁定状態に戻す（git 履歴 2026-08-01 以前の同 item を参照）

## 2. ch05 パート（本稿05 の【実測待ち】2箇所）

本稿05 の「やってみる」ブロックのコマンドをそのまま順に実行する:

1. `npm run lab:register-prompts` → `-- --set-label production --version 3`（3版登録・production=v3）
2. **ガード run**: `npm run lab:llm -- --generations gen3 --prompt prompts/grading/v003.md --guard --label my-guard-run --dataset datasets/regression/it-training-regression-v0.1.jsonl`
   - → コンソール出力の抜粋を **本稿05 L114 の【実測待ち】**（実行結果の見本）へ転記
   - → スクショ: ガードの Trace 詳細（grade_score 0 / answer_nonempty 0 / model=ガード名）
3. v004 を作成（reference/v004.md を prompts/grading/ へコピー＝読者の自作に相当）→ `npm run lab:register-prompts` → production=v4
4. **hosted run**: 本稿05 ブロックどおり `--prompt-source hosted --prompt-label production --label my-fixed-run`
5. 3列（変えない/ガードだけ/プロンプトを直した）の点数を **本稿05 L154 の【実測待ち】**（突合表）へ転記
   - 注意: 「変えない(v003)」列の run はガード無しの素 v003。1本目として `--label my-baseline-run`（--guard 無し）を先に流すこと（本稿05 の表の3列に対応）
6. スクショ確定版の書き出し: assets/ch05 の②③＋新規④⑤ → `/images/ch05/`（FB 台帳末尾の一覧表参照）

## 3. ch06 パート（本稿06 の【実測待ち】全表）

1. **登録（n=6 状態で）**: `npm run lab:register-dataset -- --dataset datasets/regression/it-training-regression-v0.1.jsonl --name it-training-regression-v0.1 --dataset-version 0.1.0` → コンソールの参照点表（usable 6/9）を確認
2. **6 run**: 本稿06 ブロックどおり gen1-keyword / gen2-composite / v003 / v004-1 / v004-2 / v004-3
3. `npm run lab:compare` → run 級・case 級の表を **本稿06「で、どっちが良くなったのか？」** へ転記（n=6 明記）。読み筋4つ（平均点1位・v003/v004 区別できない・動く行は分母外・反復のブレ）が再現するか判定。**崩れたら本文の物語を直す**
4. **裁定適用**: it-sql-003 に裁定（人間5点）を反映 → `lab:register-dataset` 再実行（upsert で metadata 更新）→ `npm run lab:compare` 再実行 → **n=6 / n=7 対比表**を転記。「割れ方は版ではなく回」が再現するか確認
5. **ルーブリック改訂**: v0.3 登録 + `v004-rubric-v03` run → it-http-002 / it-password-003 の行を転記（旧実測では2件とも参照点と初めて揃った）
6. **holdout**: 登録（--reference-policy expected-only）+ hold-gen2 / hold-v003 / hold-v004 → `npm run lab:compare -- --dataset-file datasets/holdout/it-training-holdout-v0.1.jsonl --reference-policy expected-only --prefix hold-`（フラグは要動作確認）→ 2表を転記。**予想（下がるはず）の判定文**を確定（旧実測では逆に上がった）
7. **検証つまみ**: ①root Span への Score 紐付き（本稿06 の「仕組みの癖」）を v4.1.0 の Trace 詳細で確認 → [MEASURED] 付与 ②公式ドキュメント3リンクの URL 生存確認 ③素の使い方（UI で New dataset → New item）を実機一巡してフォーム項目名と確認日を本文へ
8. スクショ: ①Runs 比較6本（山場）②実験 Trace の Score 構図 ③holdout 比較 ④sandbox-qa の item 一覧 → 原本 `my_learning_notes/assets/ch06/`・確定版 `/images/ch06/`

## 4. 出口

- 本稿05 の status 行から「実測転記待ち」を外す / 本稿06 の status 行を更新
- journal 3行（ch05 / ch06。著者のみ）
- CONTEXT 二周目トラッカーの 05・06 行を更新（**書き戻し前に現物を読み直す**）
- labs/データに変更が入ったら eval-lab `.authoring/HANDOFF.md` へ（it-sql-003 出荷状態の決定を含む）
