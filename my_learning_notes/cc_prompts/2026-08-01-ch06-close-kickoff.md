# ch06 を締める — journal → review → author-rewrite（次セッション用 kickoff・2026-08-01 起草）

このセッションでやること: **06章（Dataset & Experiment）を rough-draft v2 まで持っていく。** 05章（2026-08-01）と同じ会話駆動方式——Cowork が小さい問いを1つずつ出す→著者が雑に答える→Cowork がファイルに転記——で進めてよい（著者が「何をやればいいかわからない」と言ったらこの方式に切り替える）。

## 最初に読むもの

1. `my_learning_notes/CONTEXT.md`（章の状態表の06行・次の一手1と2）
2. `books/langfuse-evaluation-notes-draft/06-datasets-and-experiments.md`（対象。rough-draft・TODO(author) 1箇所）
3. `my_learning_notes/runs/2026-07-31-ch06-datasets-experiments.md`（実測の正。§9 に journal 素材列挙・§11 に裁定後の再計算）
4. `my_learning_notes/runs/2026-08-01-ch05-author-fb-hands-on.md`（**FB-1〜17。06 に効く決定が多数**）
5. `AUTHORING.md`（§6.5 スクショ3〜5枚・§6.6 6点セット・§7 禁止パターン2つ追加済み・§8 章テンプレ）
6. `my_learning_notes/journeys/ch06.md` / `REVISIONS.md`（R-03/R-04/R-06/R-11）

## 手順（この順で）

### 0. 著者の前提決定2つ（journal より先。どちらも著者のみ）

- **holdout 6件の `expected_output` 通読確定**: 現在 `provenance.adjudication_status: "pending-author"`。著者が明示確認したのは `h-password-101` のみ。1件ずつ見せて確定を取る
- **R-11 の決着**: it-sql-003 裁定（人間5点・2026-08-01）で06の公表値が動いた（採点は1点も動いていないのに集計が動く。gen1 MAE 1.833→1.857 / gen2 1.833→1.571 / v003-r1・v004-r1 0.714 / v004-r2/r3 0.571。再計算= runs §11）。**本文の数値を「6件時点の値」と明記するか、取り直すか**。明記側に決まれば 07章側も1文で閉じる（07 review N-2 と連動）

### 1. journal（`journal/2026-07-31-ch06.md` を新規作成）

- Cowork は**問いの枠だけ**作る（`templates/journal-chapter.md` 準拠。答えの形まで指定・実測の数字を問いに埋め込む・1つだけ選ばせる・最後に「まだ説明できないこと」）。答えは著者のみ
- 素材: runs §9 の列挙 + 候補: TEXT Score がどの集計にも出なかった件 / evaluator の Score が root Span に付いて世代軸が全滅した件 / holdout を最後まで焼かなかった件 / 「Golden set は存在しない」と書いた件 / it-sql-003 裁定で集計だけ動いた件（R-11 の実感）
- 過去 journal の予想の書き換え枠を忘れない（ch05 journal 追記が前回分）

### 2. 機械査読（ch07 方式・3系統）

- chapter-reviewer / evidence-auditor / `node scripts/check-zenn.mjs` を実施し、**`runs/2026-08-02-ch06-review.md`（実施日で）に保存**（保存しない査読は査読に数えない）
- 入力に含める: 本文 / runs（§11 の再計算含む）/ journal（手順1の回答済みのもの）/ ch05 review の水準（B-1〜9 の種別）/ AUTHORING の新規約2つ（スクショ3〜5枚・**「仕組み上当然の挙動を『予想と違った』として演出しない」**——06 の「予想と違ったこと」は発見7つがぶら下がっており、この観点での選別が要る）
- evidence-auditor は [MEASURED] 全数を runs と1つずつ突合（ch07 review の突合表の形式）

### 3. rewrite マップ → 著者 rewrite（rough-draft v2 へ）

ch05 マップ（`runs/2026-08-01-ch05-author-rewrite-map.md`）の形式で。**05 から持ち込む決定を必ず反映**:

- **FB-10（最重要）: ルーブリック改訂パートの編入。** 改訂A/B の表・「参照点が旧物差しの下」の2つの注記・アンカー例混入（holdout 論点の入口）・**第2の So What（物差しを変えると過去の記録は比較できるから並べられるだけに落ちる）**を06へ。素材: `runs/2026-07-30-ch05-prompt-management.md` §7-8、文面は旧05本文（git 履歴）と `cc_prompts/2026-08-01-ch05-rewrite-draft.md` の v2 初版にある。dataset v0.1→v0.2→v0.3 の実演として「dataset version の規律」の実例に使う。criteria drift 逆像の接続 TODO も一緒に移送済み（著者が `runs/2026-07-29-ch04-annotation.md` を再読してから採否判断）
- **FB-11: 「素の使い方」節**——UI で Dataset を1個作る／Experiment を1個回す、を本書の流儀（スクリプト）より先に置くか。著者は「各章でやりたいかも」（05 で好評だった型: Name 等の具体値を指定・Create 後に何が見えるかまで書く・「やっていること」1行をコマンドに添える）
- **FB-15: 構成順の実験**——データ・仮説を「使う直前」に置く（05 で採用。効くか06でも試す）
- **R-04: 内部ラベル排除**（`run-0/1/2` は06が発生源。内容で呼ぶ）/ **R-03: 用語の初出定義**（Golden set・regression・holdout・split・evaluator・Dataset Run——見出しで初出の語は節の1文目で定義）/ **R-06: 章またぎ再掲**（05 の突合表・01 の閾値等を指示語で引かない）
- **威力チェック（FB-4 の教訓）**: 「Dataset & Experiment の威力が伝わるか」を著者に最初に聞く。05 は「操作が主・記録が従」への転換が効いた。06 の威力候補:「同じ条件で比べられるようになる」（05 の it-sql-003 ブレの回収）——著者の言葉で確定させる
- スクショ: 3〜5枚。既存候補と「素の使い方」分を合わせて選定

### 4. 締め

- books/ へ反映 → `zenn:check` → CONTEXT.md の06行・次の一手を更新（07 の残作業=So What・journal・スクショ・差分査読が次、と書く）
- 06 で解消しない論点は捨てずに записать: FB-8（改善ループの動線→08）/ FB-16（正本どこ問題の一般形→08 or まとめ）/ 仮説2素通り型（→08）

## 作法（不変）

- journal・So What・[OPINION]・体験談は著者のみ。AI は枠と叩き台
- 実測前に結論を書かない。数値は runs と1対1で突合。指摘は runs/ に保存
- AUTHORING.md の編集はこのセッションに寄せる（並走セッションと競合実績あり——2026-08-01 に上書き事故1回）
