# ch06 二周目キックオフ — 契約ベース書き起こし（Dataset & Experiment）

作成 2026-08-10（ch05 セッションの出口で生成）。**規範は AUTHORING §0 章契約（ADR-0012）が最上位**——テンプレ: 困りごと→できること→操作→組み込むなら→埋め方（任意）→深掘り（任意）。分量の判定は「読者の関心・ワクワクが続くか」（目安1万字）。実測は舞台裏の保証。旧 draft は**通読しない**（採石場としてのみ引く）。

## セッションの前提（開始時に確認）

- **フォルダを2つ接続**: 執筆リポ `langfuse-evaluation-learning-kit` と実装リポ `langfuse-learning-kit-eval-lab`
- 出力: `books/langfuse-evaluation-notes/06-datasets-and-experiments.md`（現在は placeholder）
- 採石場（通読禁止・実測値／コマンド／画面パス／表のみ引く）: `archive/langfuse-evaluation-notes-draft/06-datasets-and-experiments.md`・`runs/2026-07-31-ch06-datasets-experiments.md`（§9 に著者素材・§11 に裁定後の再計算）・`runs/2026-08-02-ch06-review.md`・`runs/2026-08-02-ch06-author-rewrite-map.md`
- 操作・実行はすべて eval-lab リポで（ADR-0009）。labs/datasets/prompts を執筆側で直接編集しない
- **CONTEXT / AUTHORING / REVISIONS へ書き戻す前に、必ず現物をその場で読み直す**（並行セッションの上書き事故防止・2026-08-02 教訓）
- 環境: Langfuse v4.1.0 フレッシュ・採点 LLM = `gemma-4-e4b-it-mlx`（ADR-0010）・Trace 名 A案 `grade_submission:<case_id>`・environment 3層（default / probe-* / sdk-experiment）

## 章順の前提（ADR-0013・2026-08-10 確定）

新順序は **03 Trace → 04 Prompt管理 → 05 人間評価とScore → 06 Dataset & Experiment → 07 Judge → 08 Monitoring**（著者の弧: 直したい → 本当に良くなってるのか → テスト環境を作る → 自動化する）。

- ファイル名・章タイトル番号の付け替えは**未実施**（一括パス=ADR-0013 段階2・R-07 と同時。いつやるかは著者と決める）
- **本文の他章参照は番号でなく章名で書く**（「Prompt管理の章」「人間評価の章」等。ch05 本稿で実施済みの流儀）
- この章の入口が受ける動機は二重: ①Prompt管理章の突合表が**手作業**（「同じ条件で比べたのか」に自信が持てない） ②人間評価章で点は入ったが、**毎回同じ条件で比べる場**がまだ無い。この章は著者の弧の「テスト環境を作る」に当たる

## 章固有ミッション

- **ルーブリック改訂パートの編入**（FB-10。素材=`runs/2026-07-30-ch05-prompt-management.md` §7-8）: Prompt管理章で「物差しの側の宿題」として持ち越した2件（`it-password-003`・`it-http-002`）をここで直す。「物差しを直すと、直す前の点と比べてよいのか問題が起きる」の回収
- **Corrected Output → Dataset の接続**（人間評価章で予告済み）: Queue で残した修正済み回答を Dataset の期待値へ流す筋
- 用語の初出定義（R-03）: Golden set・regression・holdout・split。「人間の点」仮称は続行（「参照点」後継は保留のまま持ち越し）
- R-04: `run-0/1/2` 等の内部ラベルを本文に出さない
- **v4 公開 API の罠**（eval-lab `.authoring/HANDOFF.md` 2026-08-06 参照）: 読み取りは v3/scores=cursor 方式＋`fields=subject`・run 級 Score は v2＋`datasetRunId`。draft の API 記述は全部この罠を踏む
- **実測値は全部旧モデル**（draft は v3.224.1×gemma-4-26b）。v4.1.0×gemma-4-e4b-it-mlx で再実測前提。**it-sql-003 は 2026-08-01 に裁定済（人間5点・参照点7件）**で、draft 06 の集計値が変わっている（`runs/…ch06…` §11・R-11「6件時点の値」問題）
- Experiment の Score 原則3つ（evaluator Score は root Span に付く／run 級 Score の取得経路／environment を持てない）は、**契約基準「読者の次の行動が変わるか」で取捨**——全部は載せない
- 山場スクショ: Dataset Run 比較画面（v4.1.0 で撮影・`/images/ch06/`。素材は `assets/ch06/`）
- hosted Dataset 命名（`it-training-regression-v0.1`・Item id=case_id）は「組み込むなら」の素材

## ch05 からの持ち越し（冒頭で状況確認）

- ch05 の実測転記2箇所（ガード run の見本・突合表の run 3列）が済んでいるか。未なら、この章の実測（同じ regression 9件を使う）とまとめて片付けるのが効率的
- ch04 の残（スクショ確定版・journal 3行）と ch05 のスクショ確定版・journal 3行
- 契約×FB台帳の突合検証（著者が ch05 セッションに依頼済み・未実施なら結果をこの章の書き方に織り込む）

## 出口（この順で閉じる）

1. 契約基準のクローズ判定: 著者が本稿だけで再現でき、読んで関心が続いたか
2. スクショ確定版を `/images/ch06/` へ（命名は内容で）
3. journal 3行（著者）＋ CONTEXT 二周目トラッカー ch06 行を1行更新（**書き戻し前に現物を読み直す**）
4. ch07 kickoff を本ファイルを原型に生成（契約ベース。Judge 章＝著者の弧「自動化する」の前半）
5. labs 修正が入ったら eval-lab `.authoring/HANDOFF.md` に記録
6. 番号付け替え一括パス（ADR-0013 段階2＋R-07）の実施タイミングを著者と決める
