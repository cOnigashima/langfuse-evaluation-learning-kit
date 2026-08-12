# ch07 二周目キックオフ — 契約ベース書き起こし（LLM-as-a-Judge）

作成 2026-08-10（ch06 セッションの出口で生成）。**規範は AUTHORING §0 章契約（ADR-0012）が最上位**。テンプレ: 困りごと → できること → 操作 → 組み込むなら → 埋め方（任意）→ 深掘り（任意）。分量の判定は「読者の関心・ワクワクが続くか」（目安1万字）。実測は舞台裏の保証。旧 draft は**通読しない**（採石場としてのみ引く）。

## 文体（ch06 で2度事故った。最初に読む）

- **書く前に `.claude/skills/ja-style/SKILL.md` と AUTHORING §7 を読む。納品前に型照合パス（文単位）を必ず実行する**
- ダーシ（——）原則禁止・決め台詞/タメの前置き禁止・妙な抽象語禁止・簡潔優先。基準サンプル＝著者の書き直し例（`runs/2026-08-10-ch06-author-fb-style.md`）
- 用語の呼び分けを冒頭で定義する。この章は3者が並ぶので特に丁寧に: **採点器**（答案に点を付ける側。キーワード関数も LLM も）／**evaluator**（採点器の出力を参照点と突き合わせる答え合わせ役）／**Judge**（採点そのものを評価する LLM）。ch06 で「採点器」の初出定義漏れと evaluator との衝突 FB があった

## 構成方針（ch06 の著者FBからの昇格・最重要）

**UI 主軸で書く**: 「Langfuse の UI でできることを先に全部見せ、足りない部分だけスクリプトで埋める」（著者FB 2026-08-10「Lab の CLI が主役になっている。Langfuse 上でできることはないのか」→ ch06 v4 再構成と同じ型）。

この章では具体的にこう効く:

- v4.1.0 の左メニュー **Evaluators** に「Get Started with LLM-as-a-Judge Evaluations／Create Evaluator」が常設（2026-08-10 画面確認済み）。**素の使い方＝UI で Evaluator を1個作ってみる**から入る
- ただし UI の Evaluator 常駐には project の **LLM connection** が要り、**ローカル LM Studio は SSRF ガードで登録不可**の実測がある（`runs/2026-08-01-ch08-monitoring.md` `[MEASURED]`。読者基準=16GB ローカル）。この確認をこの章の実測に含め、**「UI に機能はある。読者環境では繋げない。だから本書は Judge をスクリプトで回す」**の順で必然性を出す
- UI 棚卸しの残り（Create Evaluator のテンプレ一覧・Select evaluators の中身・Run experiment ダイアログ）が未消化なら、この章の実測で消化する（`cc_prompts/2026-08-10-ch06-ui-inventory.md` の項目3を含む）

## セッションの前提

- フォルダ2つ接続（執筆リポ＋eval-lab）。操作・実行・labs 編集は eval-lab 側（ADR-0009）
- 出力: `books/langfuse-evaluation-notes/07-llm-as-a-judge.md`（現在 placeholder）
- CONTEXT / AUTHORING / REVISIONS へ書き戻す前に必ず現物を再読
- 環境: Langfuse v4.1.0・採点 LLM=`gemma-4-e4b-it-mlx`（ADR-0010）・trace 名 `grade_submission:<case_id>`
- 章順 ADR-0013: この章は第3部「自動で二周目を回す」の前半。前章=Dataset & Experiment。他章参照は番号でなく章名で

## 採石場（通読禁止・実測値/コマンド/画面/表のみ）

- `runs/2026-08-01-ch07-judge.md`: judge-v001 校正 7/7・κ=1.0(n=7)／揺れ+bias 45判定不動（reason 文面は毎回変わる）／捏造型2条件とも検出／gpt-oss 比較で境界2件が動く／Experiment 差し込み（judge_error 1件）／holdout 最終1回 6/6／hosted Judge 常駐の前提=LLM connection（§10）／v002 の種2つ（§12）
- `archive/langfuse-evaluation-notes-draft/07-llm-as-a-judge.md`
- 確定済みの著者判断: **§1 は name で割る A案**（2026-08-01 承認）・Judge版の記録=comment タグ+metadata
- **実測値は全部旧モデル（gemma-4-26b×v3.224.1）。v4.1.0×gemma-4-e4b-it-mlx で再実測前提**

## ch06 から受け取る入口（この順で効く）

1. 実験が拾えない3つ（ch06「次章へ」）: 点が合っていても理由が壊れている採点／分母の外に置いたもの／**不一致の行を目で読む作業**
2. **新実測（2026-08-10）: holdout の `h-password-101` でだけ v003 と v004 が割れた**（v003=5 / v004=3・正解3）。「目で読む対象」の実物がある。regression 上では2本は完全同点＝目で読まないと違いが存在しないことすら分からない
3. 「書かれていない危険」（ルーブリック外の判断）はコードでも参照点でも拾えない。Judge なら拾えるのか、それとも Judge も物差しに書いていないものは拾えないのか
4. 参照点スナップショット問題（どの裁定まで反映した集計か）は Judge の校正記録にも同型で現れるはず
5. eval-lab の新しい道具: `lab:apply-adjudication`・`compare-runs` はいまの参照点で再計算・`register-dataset --item-id-prefix`

## 章固有ミッション

- 中心の問い（案・著者と合意してから）: 「目で読む」を LLM に任せてよいか。任せる前に、その LLM を誰が評価するのか
- **Judge の校正（人間との一致で Judge 自身を検収してから使う）**を体験の中心に。三層図（層2）の回収
- 用語初出: LLM-as-a-Judge・校正（calibration）・κ（一致度）。R-03 の型で1文定義
- Judge の Score の付け先・名前の規約は付録と整合させる
- スクショ 3〜5枚（v4.1.0 で撮影・`/images/ch07/`・素材は `assets/ch07/`）。候補: Evaluators の Create Evaluator 画面（素の使い方）／Judge の Score が並ぶ Trace／holdout 不一致行
- 分量: 1万字目安。校正の統計に深入りしない（κ の定義は1文＋脚注まで）

## 出口

1. 契約基準のクローズ判定（著者が本稿だけで再現・関心が続いたか）
2. journal 3行（著者のみ）＋ CONTEXT 二周目トラッカー ch07 行を更新（現物再読の上）
3. ch08 kickoff を本ファイルを原型に生成（FB-8: 改善ループは ch08 で閉じる。`runs/2026-08-01-ch05-author-fb-hands-on.md` FB-8 と `handoffs/2026-08-02-ch08-session.md` を素材に）
4. labs 修正が入ったら eval-lab `.authoring/HANDOFF.md` へ
5. ch06 の残（スクショ4枚・journal・UI 棚卸し残り）と混ぜない。別の手番として管理
