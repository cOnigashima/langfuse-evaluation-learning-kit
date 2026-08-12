# ch07 共作ラップ再開 — 「まず素の形」以降の書き換え＋校正の再実測

作成 2026-08-12（共作ラップ第1セッションの出口で生成）。**規範は AUTHORING §0 章契約（ADR-0012）が最上位**。モード＝共作ラップ: **著者が UI・terminal を操作し、AI は道案内・その場の本文修正・裏取り**（検品ゲートを著者に求めない）。

## 最初に読むもの（この順・書き始める前）

1. `my_learning_notes/STYLE-FEEDBACK.md`（文体NG＋構成FB。**ハッピーパス主軸・異常系はコラム／「いつ・どこで・どうやって見るのか」を必ず書く**、を含む。2026-08-12 に Cowork メモリからリポへ移設＝Claude Code でも読める）。Cowork セッションなら `authoring-retrospective.md`（周回の思想）も参照。最小の弧の決定は本ファイル「決定済みの構成」に転記済み
2. `my_learning_notes/runs/2026-08-12-ch07-ui-evaluators.md` — **UI ハンズオンの台本**（実測13項目・スクショ13枚の本文/コラム振り分け・読了ライン）
3. `.claude/skills/ja-style/SKILL.md` と AUTHORING §7。納品前に型照合パス（文単位）
4. 本稿 `books/langfuse-evaluation-notes/07-llm-as-a-judge.md`（冒頭は 2026-08-12 FB反映済み。「まず素の形」以降が書き換え対象）
5. 隣接章の現行本文を実際に開く: **ch06 v5.4 の「次章へ」**（3つの仕事・run 6本・Evaluators への指差し）と整合を取ること。契約ベース執筆は他章を読んでいない＝ズレの前科あり（2026-08-12 FB）

## 前提の変更（最重要・本文の根拠が変わった）

- **LLM connection はローカル LLM で開通済み**（2026-08-11 著者作業。`LANGFUSE_LLM_CONNECTION_WHITELISTED_HOST` を `docker-compose.override.yml` で web/worker に注入。base URL `http://host.docker.internal:1234/v1`。手順は eval-lab `docs/langfuse-setup.md`、経緯は eval-lab `.authoring/HANDOFF.md` 2026-08-11 項）
- したがって v1 の骨格「UI に機能はある→SSRF で繋げない→だからスクリプト」は**失効**。素の compose では今も Blocked hostname detected で止まるので、「止まる→セットアップ手順の許可設定で開ける」の1〜2文＋参照だけ残す
- **スクリプト経路の必然性の新しい柱＝校正が UI に無い**（0〜1指示に 3.00 / 500.00 が素通りで記録された実測つき。詳細はコラムへ）

## 決定済みの構成（2026-08-12 著者合意・最小の弧）

1. 冒頭: 目で読む仕事が残っている（済・触らない）
2. **まず素の形: UI で Evaluator を作る→勝手に走る→Scores で見る→トグルで止める**（ハッピーパス。台本= runs 2026-08-12。「いつ・どこで・どうやって見るのか」を明記: 仕込むのは1回／新着が届くたび自動／見るのは Evaluation → Scores と Trace 詳細の2箇所）
3. **この判定を信じていいか→参照点のある7件で1回だけ答え合わせ**（校正は1文定義のみ。1コマンド1表。κ は脚注まで）
4. **holdout の h-password-101**（山場: Judge は match・危険は拾わない。任せられるのはルーブリックの内側だけ）
5. **組み込むなら**（常駐の置き所・サンプリングは Monitoring の章へ送る）
- 深掘り/コラムへ降ろす: 揺れ・バイアス45判定・捏造・モデル交換・κ 詳細・差し込み2経路・範囲外スコア(500)・Execute の ERROR。実測値は `runs/2026-08-01-ch07-judge.md` と runs 2026-08-12 に生きている
- **章の So What＝「全部読む」が「不一致だけ読む」に変わる**。自動になったのは判定であって信用ではない。mismatch の行を読む→裁定→参照点が増える→次の周回が楽になる。だからまた回す

## セッションの進め方（案）

1. 「まず素の形」の書き換え骨組みを提示→著者OK→本文化（スクショは assets/ch07/ の13枚。本文候補5枚: evaluators-get-started → create-evaluator-llm-connection → variable-mapping-correctness-template → trace-correctness-score-on-generation（山場）→ scores-correctness-from-ui）
2. **校正の再実測を「読みながら実走」**（著者は校正節から先が未読＝読者テストと再実測を同時に）:
   - `npm run lab:register-prompts -- --dir prompts/judge --name it-training-grading-judge`
   - `node --env-file=.env labs/grading-assistant/src/run-judge.mjs --candidate-run v004-r1 --judge-run judge-v001-r1`
   - `python3 labs/grading-assistant/src/judge-agreement.py reports/experiments/generated/<出力>.json`
   - **注意: 新環境の v004-r1 は it-sql-003 に 3（人間5）**→「7/7 全一致」は崩れる前提。崩れたら「不一致が出た→その行を読む」へ物語を書き換える（実測前に結論を書かない）
3. holdout 最終1回（`--candidate-run hold-v004 --reference-policy expected-only --judge-run judge-v001-hold`）→ 節4の実測
4. 深掘り・コラムの降ろし込み→型照合パス→著者通し読み

## セッションの前提（毎回同じ）

- フォルダ2つ接続（執筆リポ＋eval-lab）。labs/prompts の編集は eval-lab 側のみ（ADR-0009）。git commit は著者がターミナルで（ブリッジ経由は不可）
- CONTEXT / AUTHORING / REVISIONS へ書く前に必ず現物を再読（並行セッション事故の前科）
- 他章参照は番号でなく章名で（ADR-0013 の付け替えパス未実施）
- UI 常駐 Evaluator `Correctness from ui` は**停止済み（トグルOFF）**。再実測のノイズにはならない。環境フィルタは any of `default` に設定してある

## 出口

1. 契約基準のクローズ判定（著者が本稿だけで再現・関心が続いたか）
2. journal 3行（著者のみ。素材候補: 「一周したら、もう一周して繋がって見る」「周回を繰り返すことが大事」＝2026-08-12 の著者の言葉）
3. CONTEXT 二周目トラッカー ch07 行を更新（現物再読の上）
4. ch06 の残（Playwright 一括撮り直し等）と混ぜない。ch07 の図版もそのパスに乗る（手撮りダーク→ライト統一）
5. **ch08 共作ラップ＋再実測の kickoff を生成する**（2026-08-12 追記）: 2026-08-11 の ch08 kickoff は書き起こし用で消費済み（本文 v1 は書き起こし済み）。**その kickoff の「SSRF ガードで登録不可」前提は失効している**——LLM connection はローカルで開通済み（本ファイル「前提の変更」参照）。新 kickoff には、再送信前の検証2項目（締切値を p90 に再設計・空ルーブリック応答確認）と、この章で確定した Judge 校正の実測値を織り込む
