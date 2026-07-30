<!-- 2026-07-27: 再設計反映前の原本。更新版は journeys/ch07.md -->
# ch07 LLM-as-a-Judge — Journey 設計（素材確保・2026-07-24）

> 02-03を詰めている最中に、著者の関心が07へ飛んで金脈が出た回。ここで確保し、実際に07を回すときに使う。

## 中心の問い

「人間評価は遅い。評価もLLMに任せたい。でも LLM評価者(Judge)を信じる前に、何を確かめるべきか」

## ★章の冒頭に置くこと: まずコードで書けないか（2026-07-25 追加）

Judge の実装に入る前に、**一度立ち止まらせる**。

04でコードによる評価者を出してある（`isValidGradingOutput` を Score として送った）。**コードは最も安く・速く・決定論的**で、同じ入力に必ず同じ結果を返す。Judge は返さない。

> **LLMに任せる前に、コードで足りる部分はコードでやる。Judge の仕事は、コードでは書けないものだけである。**

`[SOURCE]` `BLOG-HAMEL-EVAL-FAQ-001`: 人間・LLM・code evaluator の役割は**二者択一ではなくワークフロー**として扱う。

この一段落があると、07の残り全部が「なぜ Judge が要るのか」に答える形になる。無いと「LLMで評価できます」という機能紹介になる。

## 入れ子構造での位置（ONTOLOGY.md 参照）

- 06で立てた「人間の参照点」で、07の評価LLM(Judge)を校正する = 入れ子の最上層。
- Judge は「採点LLM(03,下層)」を評価する「評価する者(上層)」。同じ"LLMが点をつける"が2箇所ある混乱を、ここで完全に解く。

## 核となる枠組み（Eugene Yan / BLOG-EUGENE-EVAL-001）

Judge採用前に決める3つの問い:
1. ベースライン: 何と比較するか（人間同士の一致レベルを目標に）
2. 評価手法: 直接スコアリング / ペアワイズ比較 / 参照ベース（目的で選ぶ）
3. メトリクス: 分類(precision/recall, Cohen's κ; Yan推奨) / 相関(κ, Kendall τ, Spearman ρ)

## 著者の気づき（2026-07-24・自力でたどり着いた）

- **正解データセットを用意できるかが最大の鍵**。→ だから06(人間評価/Dataset育成)が07の前提。
- 基準は最初から言語化できない。回答を見ながら育つ(基準のドリフト)。完璧な数百件を先に作らなくていい。
- 改善ループはモデルごと・タスクごと・ワークフローごとに必要（長さ/位置バイアスはモデル固有）。
- 相関を測った後の改善: Few-shot追加 / 基準の細分化 / CoT / 複数回評価・多数決 / 自己検証 / 最終手段FT。
- 「完全自動のプロンプト最適化」はまだ。半自動(EvalGen等)はある。→ **帰属確定（2026-07-25）**: EvalGen は Shankar et al. "Who Validates the Validators?" (UIST 2024 / `PAPER-EVAL-004`)。**「基準のドリフト」も同論文の概念**（Yan の記事にはこの語は無い）。

## criteria drift の一次出典が判明（2026-07-25）

`PAPER-EVAL-004` Shankar et al. の catch-22:

> **採点するには基準を言語化する必要がある。しかし基準は、実際に採点してみないと定まらない。**

つまり「先に完璧なルーブリックを作ってからアノテーションする」は原理的に不可能。**06章で著者自身が必ず踏む**ので、踏んだ現象に名前が付いていることを07（またはコラム）で回収する。06→07の接続をもう一本強くする材料。

## 手を動かす（07を回すとき）

- 採点LLM(03)の出力に対しJudgeを走らせ、06の人間ラベルとの一致(κ/相関)を measure。
- κ/相関は labs で最小Python(cohen_kappa_score / spearmanr)を自作して [MEASURED]。貼付コード例は破損のため使わない。
- grading_agreement(categorical)にはκ、numericな点差にはSpearman、で当てを試す。

## つまずき / 論点

- categorical(一致カテゴリ)と numeric(点数)でメトリクスが変わる。本書の採点ケースにどう対応させるか。
- 「正解データを育てる」を 06章の adjudicated 生成と一本化する（二重管理しない）。

## ソース導線

- **Core** — `LF-EVAL-003` / `LF-CHANGELOG-001` / `LF-SCORE-003` / `BLOG-EUGENE-EVAL-001` / `PAPER-JUDGE-007`。Judgeの実装、評価対象、妥当性確認、研究上の論点を分けて読む。
- **Deep dive** — `BLOG-HAMEL-JUDGE-001` / `BLOG-EUGENE-EVAL-002` / `JP-GAUDIY-JUDGE-001` / `JP-QIITA-METAEVAL-001` / `JP-CLOUDACE-JUDGE-001` / `PAPER-JUDGE-001` / `PAPER-JUDGE-002` / `PAPER-JUDGE-003` / `PAPER-JUDGE-006`。実装例の掲載値は一般化せず、repoの人手labelで再測定する。
- **探索用の日本語索引** — `JP-TSURUBEE-JUDGE-001` / `JP-AISHIFT-BIAS-001`。主張の根拠には `PAPER-JUDGE-007` または個別一次論文へ戻る。`JP-PHARMAX-JUDGE-001` はprompt改善の検証仮説、`JP-DXC-JUDGE-001` はUI導線と小標本実験のanti-exampleとして使う。
- **Material / targeted viewing** — `LF-YT-003` は英語字幕がローカルにあり、`01:29–03:39` にDatasetへJudgeを付ける設定と変数mappingがまとまる。`LF-YT-002` の `07:59–09:50` もオンラインEvaluator設定の比較材料にする。
- **図・画像候補** — ch02 の三層図を「層2が `grade_answer` Generation を評価する」詳細図へ展開する。`PAPER-JUDGE-007` のFigure 2 / 8 / 13は構造候補として確認し、repoの実験に合わせて再作図する。実際のJudge設定は自分のUIで撮影する。

## Done 条件（07を回した後）

Judgeを1本実装しκで人間と突合 / 3つの問い(ベースライン・手法・メトリクス)を自分のケースで答えた / 入れ子の最上層を実測で閉じた

## 合格ラインの方針（2026-07-24 著者判断・確定）
- 07のJudge合格ライン = 「Judgeと人間評価(06のadjudicated)の相関」。シンプルに保つ。
- 「人間同士κをベースラインにする」というYan氏の精緻な議論はコラムへ逃がし、本筋を複雑にしない（著者: 「理想だけど応用っぽい」）。
- 06からの持ち越し: 人間が割れる事実は06で1例だけ生で見せる（数値化せず）。κ等の統計は07またはコラムで最小限に。

## Judge の評価対象を Observation に絞れる（2026-07-25 / LF-CHANGELOG-001）

2026-02-13 のリリースで、**Judge を Trace 全体ではなく個別 Observation に対して走らせられる**ようになった（以前は Trace 単位のみ）。

本書にとって都合が良い。Judge が評価すべきは**個々の採点（`grade_answer` Generation）であって、提出全体（`grade_submission` Trace）ではない**。設定でこれを直接名指しできる。

- 設定: Evaluation → LLM-as-a-Judge → Set up Evaluator → target を **Live Observations** → `type = "GENERATION" AND name = "grade_answer"` のようにフィルタ
- 要件: JS/TS SDK v4+（OTelベース）。本リポジトリは `@langfuse/client` 5.6.0 で満たす `[MEASURED]`
- 実UI操作は未確認 `[TODO-VERIFY]`
- 02章の二層図（層2が層1のどこを見ているか）に機能上の裏づけを与えられる

## 2026年時点の鮮度補正（2026-07-25 確認）

Yan の記事は2024-08。**3つの問い（ベースライン／手法／メトリクス）の枠組みは今も有効だが、メトリクスの節は最新ではない。**

- correlation vs classification の二択から、**imperfect な judge の sensitivity / specificity を織り込んだ信頼区間つき較正**へ議論が進んでいる
- **item response theory を Judge 自体に適用**し「どのルーブリック項目が曖昧か／judge依存か」を問う方向
- バイアス低減策の体系的比較: `PAPER-JUDGE-006`「Judging the Judges」（2026）
- 本書の方針（合格ライン＝Judgeと人間評価の相関、シンプルに保つ）は**変えない**。ただし章末で「この分野は動いている」と明示し、上記を深掘り先として置く

## プロンプト技法とツールの鮮度（2026-07-24 著者補足）

Yan氏の記事は2024-08公開で、その後さらに進んでいる可能性が高い。07章に**「評価は執筆時点のスナップショット」という注記**を入れる根拠として使う（本書のSo What原則・評価循環の思想と一致するメタな実例）。

- プロンプト技法4種（詳細は BLOG-EUGENE-EVAL-002）: クロス・エグザミネーション（対話で矛盾追及）/ G-Eval（CoT+フォーム、後続研究で優位性に疑義）/ SelfCheckGPT（自己一貫性で幻覚検出）/ PoLL（安価な複数小型モデルの多数決、コスト1/7で高相関）
- `[TODO-VERIFY]` 後続動向（原典未確認・要一次ソース特定）: DeepEval（評価専用フレームワーク、50+メトリクス）/ NII「llm-jp-judge」（日本語特化）/ CheckEval（バイナリチェックリスト化）/ HD-Eval（評価基準の木構造分解）
- 07を実際に書く前に、この4つの後続動向を公式リポジトリ・論文で裏取りしてから registry へ正式追加する
