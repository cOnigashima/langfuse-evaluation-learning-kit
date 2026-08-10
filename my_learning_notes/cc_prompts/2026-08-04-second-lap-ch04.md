# ch04 二周目キックオフ — 本文読者テスト（クリーンルーム）

作成 2026-08-04（ch03 三周目実験セッションの出口で生成）。背景の正本は `my_learning_notes/CONTEXT.md`「二周目」節・`AUTHORING.md` §5/§6.6/§7・ADR-0009〜0011。

## セッションの前提（開始時に確認）

- **フォルダを2つ接続**: 執筆リポ `langfuse-evaluation-learning-kit` と実装リポ `langfuse-learning-kit-eval-lab`
- 入力（読者テスト対象）: `books/langfuse-evaluation-notes-draft/04-human-evaluation.md`（draft・凍結）
- 出力: `books/langfuse-evaluation-notes/04-human-evaluation.md`（本稿）
- プレビュー: `npm run zenn:preview`（著者のターミナル。draft と本稿が並ぶ）
- **操作・実行はすべて eval-lab リポジトリで**（ADR-0009。labs/datasets/prompts を執筆側で直接編集しない）
- **前章までで揃っている状態**（2026-08-04 ch03 三周目時点）:
  - Langfuse **v4.1.0 フレッシュ**（2026-08-04 に volume ごとリセット済み。**DB には 08-04 の main 実行 36 Trace（env=default）・repeat 3周（env=probe-ch03）・疎通9件（env=sdk-experiment）しか無い**。ch04 旧データ＝Score Config・Queue・裁定の記録は v3 時代のもので、この環境には存在しない）
  - 採点 LLM = `gemma-4-e4b-it-mlx`（LM Studio。ADR-0010）
  - **Trace 名 = A案 `grade_submission:<case_id>`**（2026-08-04 著者確定。型はタグ `case_type:` と metadata。教え=「名前には、その画面で一番よく使う軸を置く」。**ch04 以降もこの設計で通す**）
  - **environment 3層**: 読者の本実行=default / 筆者の実験=probe-*（`--environment` 指定）/ 疎通=sdk-experiment（SDK 固定・単数形。`LANGFUSE_TRACING_ENVIRONMENT` は Score だけ分裂するので使わない）
  - **v4 UI の知見**: 検索窓は素の compose では 500（[#15750](https://github.com/langfuse/langfuse/issues/15750)・回避1行は eval-lab `docs/langfuse-setup.md`）／metadata は `metadata.<key>:<値>` チップ記法で引く（素環境で動作確認済み）／フィルタの単独選択は**項目名の文字をクリック**／Widgets の breakdown に metadata は無い（filter は可）・Observation Model Name では割れる
  - **AUTHORING §7 の書き方ルール3件**（2026-08-04 追加。最初から適用）: ①内部事情（一周目・旧モデル・旧環境の話）を読者本文に出さない ②「**◯◯**:」のコロン見出しを多用しない ③説明なしの圧縮語を使わない
  - R-18（LLM 評価を 01 へ前倒しするか・structure）は REVISIONS 起票済み（2026-08-03）・2026-08-04 に実測材料追記（前振り予想=前半回収・後半半分外れ）。**ADR 化は未・判断は保留中**（この章では扱わない。01/02 の前振り調整タスクだけ残っている）

## 章固有ミッション

- **R-14「素の使い方」型で Queue / Score Config 節を点検**（UI が主・スクリプトが従の順になっているか）
- **human_grade Config の運用**（NUMERIC 0–5・Queue にはこれだけを紐付ける。2026-07-29 決定の根拠=共有 Config への入力事故）
- **v4.1.0 で経路を全部再確認**（draft の記述は v3.224.1 時点。左メニューは Evaluation → Scores / Human Annotation に再編されている）
- **実測データの作り直し**: フレッシュ環境に人間の点・裁定・Queue が無いので、読者テストがそのまま「04 の操作を新環境×新 Trace 名でやり直す」ことになる。draft の数値（不一致・κ など）と一致しない前提で回す

## ステップ0（環境に変更がある場合のみ）

- 環境の新設は不要（v4・モデルは ch03 までに完了）
- **ただし送信系スクリプトの Trace 名を先に点検**: `spike-send-scores.mjs` などの ch04 送信系は trace 名が旧設計 `grade_submission:<case_type>` のまま（三周目で意図的に不変更＝歴史記録扱い）。**この章の読者テストで走らせるスクリプトが決まったら、走らせる前に A案 `grade_submission:<case_id>` へ揃える**（eval-lab 側で修正。揃えないと 03 と 04 で一覧の見え方が食い違う）

## 目的

著者が `runs/` を開かず、**draft 本文だけを頼りに同じ操作・同じ結果を再現できるか**をテストし、発見を反映した**本稿 ch04 を書き起こす**。

## 役割分担・ルール（全章共通。詳細は CONTEXT「二周目」節）

- 著者: プレビューで draft を読み、本文の手順どおりに操作。詰まりは即口に出す。山場のスクショ担当（ch04 の山場=Annotation パネル。既存 `/images/ch04/annotate-panel.png` は v3 の画面なので撮り直し判断）
- AI: FB を本稿へ反映（draft は編集しない）。6点セット・R-14・R-03 初出定義・R-10 実測表ヘッダ・AUTHORING §7 の3ルールを最初から。labs 修正は eval-lab 側。`runs/` の先回り参照はしない
- 書く量は R-12（読者が詰まるか）。環境の失敗は eval-lab ドキュメントへ（ハッピーパス方針）

## ch04 の既知の穴（AI 用の答え合わせリスト——**著者はテスト前に読まない**）

<!-- REVISIONS「04 人間評価とScore」節 + CONTEXT 持ち越し + ch03 三周目の発見（2026-08-04 生成時点） -->

- `term` **「参照点」の未定義が最も痛い**（章題の中心語なのに意味が立つのが章末）→ 1文目定義を最初から
- `density` 「判断を残す器 — Score」はほぼ全項が付録 `90-appendix-score-spec.md` と重複（付録自身が重複宣言）。**J5（CONTEXT 持ち越し）: この節を03章末へ前倒しするかは構成判断**——03 三周目で「答え合わせの数字を画面に出すのは04章の主題」と前振りしたので、器の説明を軽くして送信の実務に寄せる線が有力
- `hands-on` **Queue 節に Score Config の作り方と成功判定が無い**。読者が初めて自分の Langfuse で人間の点を付ける節＝6点セットを全部埋める価値が最も高い
- `reader` 「12件の得点は1点も変わりませんでした」が 01 の3者比較表と矛盾して見える（criterion 単位と case 単位の混線）
- 持ち越しの小粒: Queue の role 粒度（配布可否）`[TODO-VERIFY]` ／ B4=「Score の付け先はちょうど1つ」の排他・comment の用途規定の原典確認（docs 再取得で決着）
- ch03 との接続: 03 末尾の「答え合わせの数字は04章で」の受け（score_absolute_error 等を送る場面）と、**TEXT Score はどの集計 view にも現れない**（2026-07-31 実測・04の予告の回収）
- 04 スクリプトの trace 名が旧設計のまま（ステップ0参照）

## 出口（この順で閉じる）

1. 6点セットが本稿で埋まったか判定
2. **クローズ判定**: 著者が本稿だけで再現できたか（AUTHORING §5 本文読者テスト）
3. スクショ確定版を `/images/ch04/` へ（素材は `my_learning_notes/assets/ch04/`）
4. journal 3行（著者）＋ CONTEXT 二周目トラッカー ch04 行を1行更新
5. **ch05 kickoff を `templates/second-lap-kickoff.md` から生成**。織り込むこと: Trace 名 A案とチップ記法で **draft05 の「自分の run を引く手がかりは Tags だけ」の記述が古びた**件／このセッションの発見
6. 設計変更（labs 修正）が入ったら eval-lab `.authoring/HANDOFF.md` に記録・両リポ `diff -rq labs datasets prompts` クリーン確認
