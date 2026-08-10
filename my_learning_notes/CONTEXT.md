# CONTEXT — 章セッション開始時に読む1枚

## このプロジェクト

Langfuse と LLM 評価を「触って理解し」、Zenn 本（はじめに＋8章＋付録）に育てる。題材は架空の社内IT研修・自由記述採点アプリ。
進め方は GUIDE.md（LearningJourney）を正とする。範囲と商業書とのギャップは SCOPE.md。**章構成と新旧対応は `handoffs/2026-07-27-eight-chapter-redesign.md` が正**（2026-07-27 に問題発生順へ再設計。旧番号は runs/journal 内に歴史記録として残る）。

## 用語と関係

ONTOLOGY.md を参照（このファイルでは重複させない）。

## いまどの段階か

**第2段階（章を回す）。01・02 は一周完了、03 は実測完了・本文 rough-draft。04 は author-rewrite 済でクローズ。05 は 2026-07-30 に実測を一周し rough-draft、06 は 2026-07-31 に実測を一周し rough-draft。第2部（04–06）の実測はこれで全部そろった。** 残るは 05・06 の著者作業（journal → `/review-zenn-chapter` → author-rewrite）と、第3部（07–08）。

（第1=全章の設計を固める → 第2=章を回す → 第3=執筆。GUIDE.md 参照。章ごとの回し方は handoff §7.1: journey → AI下書き → ラボ実践 → 穴埋め → author-rewrite）

## 章の状態

| 章                      | journey                    | 実測                                                                                                                     | 状態                                                                                                                                                                                                                                                                                           |
| ----------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 00 はじめに             | —                          | —                                                                                                                        | **本稿 rough-draft（2026-08-02 二周目済・著者FB反映。draft は凍結）**                                                                                                                                                                                                                          |
| 01 なぜ評価             | あり（厚い）               | **三世代の比較まで実測済**                                                                                               | **author-rewrite（8フェーズ一周完了）→ 本稿 rough-draft（2026-08-02 二周目済・読者テストクローズ。draft は凍結）**                                                                                                                                                                                                                                                        |
| 02 全体像               | あり（三軸＋7段階）        | 操作しない章                                                                                                             | rough-draft 完了（残るは author-rewrite。圧縮判断は08後に再訪）                                                                                                                                                                                                                                |
| 03 Trace                | あり                       | **済（A-2 実装＋4種の実測＋捏造の発見。2026-08-04 に gemma-4-e4b-it-mlx×v4.1.0 で全数値再実測——「全指標単調改善」不成立・空回答捏造が1周目で再現）** | **本稿 rough-draft v2.1（2026-08-04 二周目済・三周目実験前提。draft は凍結）**。表題「LLMで採点し、Traceで観察する」。残件は本文 TODO マーカー + `cc_prompts/2026-08-04-ch03-third-lap-experiments.md`（Trace 名再設計ほか6実験）                                                              |
| 04 人間評価とScore      | あり（07-30 完了記録済）   | **済**（送信系=`runs/2026-07-26-ch04-scores-send.md` / 不一致・裁定・drift・Queue=`runs/2026-07-29-ch04-annotation.md`） | **author-rewrite 済（2026-07-30 クローズ）**。スクショ=`/images/ch04/annotate-panel.png`。持ち越しは J5（節2を03へ前倒しする構成の問い）のみ                                                                                                                                                   |
| 05 Prompt管理           | あり（旧ch08を移植）       | **済**（`runs/2026-07-30-ch05-prompt-management.md`。run-0〜4・hosted登録・label・ロールバック・ルーブリック改訂2種＋08-01 ハンズオン Step1〜5）    | **rough-draft v2（2026-08-01 全面再構成・著者承認済み）**。review 済（`runs/2026-08-01-ch05-review.md`・B-1〜9 反映済み）。**「操作が主・記録が従」に転換（FB-4）・冒頭=怖さ型・素の使い方（UI）→スクリプトの順・やってみるブロック5個実機確認済み**。**ルーブリック改訂パート（改訂A/B・第2のSoWhat）は06へ移送（FB-10）**。FB は `runs/2026-08-01-ch05-author-fb-hands-on.md` に FB-1〜17。残り（本原稿時）: スクショ④⑤撮影+②③書き出し（FB末尾の一覧表）・Block 1' 検証run・author-rewrite 本体 |
| 06 Dataset & Experiment | あり（旧ch09を移植）       | **済**（`runs/2026-07-31-ch06-datasets-experiments.md`。hosted Dataset 2本・run 9本・holdout 新規6件）                   | **rough-draft**（全節。TODO(author) 1箇所。journal・review・author-rewrite 待ち）                                                                                                                                                                                                              |
| 07 Judge                | あり（再設計反映済）       | **済（2026-08-01: judge-v001 校正 7/7・κ=1.0(n=7)／揺れ+bias 45判定不動（reason 文面は毎回変わる）／捏造型2条件とも検出／gpt-oss 比較で境界2件が動く／Experiment 差し込み（judge_error 1件）／holdout 最終1回 6/6）** | **rough-draft**（記録: `runs/2026-08-01-ch07-judge.md`）。§1 は **name で割る A案に確定**（2026-08-01 著者承認）。Judge版の記録=comment タグ+metadata。残: So What・journal・スクショ3枚・`/review-zenn-chapter` → author-rewrite。v002 の種2つは runs §12 |
| 08 Monitoring           | **新設（旧ch05を再設計）** | **済（2026-08-01 深夜: timestamp スパイク→合成104件を7日分の過去日付で実送信（environment=production・採点タイムアウト23件が母数から消える実測込み）／Judge 20%サンプリング20件（素通り型捏造をまた捕捉=2敗目）／LLM connection は SSRF ガードで登録不可 `[MEASURED]`→常駐はスクリプト経路に確定／モデル乗り換えプローブ=runs §8.5）** | **rough-draft**（記録: `runs/2026-08-01-ch08-monitoring.md`）。事件の日は著者が Dashboards で発見済（journal 素材あり・種明かし=runs §9）。**本文は ADR-0011 により `books/langfuse-evaluation-notes-draft/08-monitoring.md`**（本稿側は placeholder に戻した）。「素の使い方（Widget）」「探す」「ループを閉じる」まで反映済み・AI 査読済（`runs/2026-08-02-ch08-review.md`・blocking 1件修正）。残: スクショ3〜5枚＋UI文言確定→journal→author-rewrite（**手順・journal の問い・チャット退避分は `handoffs/2026-08-02-ch08-session.md`**）。eval-lab README §6(Judge) は stub。数値は一周目（gemma）——ADR-0010 の二周目で差し替え |
| 付録 Score仕様ノート    | —                          | 済（集約）                                                                                                               | reference 完成（`90-appendix-score-spec.md`）                                                                                                                                                                                                                                                  |

## 次の一手

**00（2026-08-07・最優先）**: **目的を再定義し章契約を制定**（ADR-0012・AUTHORING §0。起点＝著者FB「学んでて全然おもんない」「いらんことが多すぎる」）。本の正体＝ガイド付きの砂場・スコープ＝一周のみ・draft非読化。~~次は ch05 の契約ベース書き起こし~~ → **2026-08-10 済（実測転記2箇所待ち）**。**章順は入れ替えで確定（R-20 → ADR-0013。著者の弧「直したい→良くなってるか→テスト環境→自動化」＝04 Prompt管理→05 人間評価→06 Dataset&Experiment→07/08）**。番号・slug・相互参照の付け替えは一括パス（ADR-0013 段階2・R-07 と同時）＝未実施。**次は ch06**（契約ベース kickoff=`cc_prompts/2026-08-10-second-lap-ch06.md` 生成済み・別セッションで）。以下の項目は契約に照らして読み替える（「予想と違ったこと」等の旧テンプレ前提の残作業は契約が優先）。

**0（2026-08-04 改・最優先）**: **00・01 は 2026-08-02、02 は 2026-08-03、03 は 2026-08-04 に済（本稿反映。02・03 は三周目再訪前提）。①②は 2026-08-04 に済**（①検索500=原因特定・[langfuse#15750](https://github.com/langfuse/langfuse/issues/15750) 起票・回避策は eval-lab `docs/langfuse-setup.md`／②三周目実験=**Trace 名 A案 `grade_submission:<case_id>` 確定**・lab:llm 既定 env=default・本稿03 v3。詳細は eval-lab `.authoring/HANDOFF.md` 2026-08-04 と下の二周目トラッカー03行。journal は二周目分で兼ねる=著者判断 2026-08-04）。**次は ③ch04 二周目**（kickoff=`cc_prompts/2026-08-04-second-lap-ch04.md` **生成済み**）。章ごとに新セッション・**両リポジトリのフォルダを接続**（執筆リポ＋eval-lab）。モデル切替（ADR-0010）と Langfuse v4 フレッシュ導入（ADR-0011）は **2026-08-04 に完了**（v4.1.0 共存・gemma-4-e4b-it-mlx・1件6〜11秒・疎通 MAE 2.111 一致。手順は eval-lab `docs/langfuse-setup.md` を「手順1〜5」型に全面改稿済み）。**ADR-0010 への追加材料（2026-08-02 ch08 セッション実測）**: 同一条件でモデルだけ替えると採点数字が動く実物＝gemma exact 1.000 vs gpt-oss-20b 0.778・速度5倍・整数配点に4.5点の癖（`runs/2026-08-01-ch08-monitoring.md` §8.5。ADR-0010 帰結2の裏付け）。**新モデル検証に ch08 固有の2項目を足すこと**: ①合成トラフィックのタイムアウト値を新モデルの p90 に合わせて再設計（合わないと 08 の母数教材が消える）②空ルーブリック（backup 設問）への応答確認（事件のシグナルがモデル依存の可能性）。

1. **06 を締める（著者のみ）**: holdout 6件の `expected_output` を通読して確定（現在 `provenance.adjudication_status: "pending-author"`。著者が明示確認したのは `h-password-101` の扱いのみ）→ journal（`journal/2026-07-31-ch06.md`）→ `/review-zenn-chapter` → author-rewrite。素材は `runs/2026-07-31-ch06-datasets-experiments.md` §9 に列挙
2. ~~05 を締める~~ → **2026-08-01 rough-draft v2 で決着**（review 反映＋全面再構成を著者承認。会話駆動で実施、記録は `runs/2026-08-01-ch05-author-fb-hands-on.md` FB-1〜17 と `runs/2026-08-01-ch05-author-rewrite-map.md`）。**06 rewrite 時にルーブリック改訂パートを編入すること（FB-10）**。持ち越し（本原稿時）: スクショ残作業（FB 末尾の一覧表）／Block 1' 検証 run／author-rewrite 本体／ADR-0007 文面 rewrite。**新しい章横断の議論候補: ①改善ループの動線はどこで閉じるか（FB-8→08章）②正本どこ問題の一般形——Prompt/Dataset/Experiment を UI・ローカル・hosted のどこで回すのが実務か（FB-16→08 or まとめ）③「素の使い方を先に」型を 06/07 にも適用（FB-11）④構成順の実験: データ・仮説を「使う直前」に置く（FB-15。効けばテンプレ改訂）**
3. ~~07 を回す~~ → **2026-08-01 実測済み・rough-draft**（残りはレビュー+著者作業）。~~08 を回す~~ → **2026-08-01 深夜〜08-02 未明に実測一周・rough-draft**（`runs/2026-08-01-ch08-monitoring.md`。事件の日は著者が Dashboards で発見済）。**08 の残り著者手番: スクショ3〜5枚＋journal → author-rewrite**（「ループを閉じる」執筆と AI 査読は 08-02 に済。手順とチャット退避分= `handoffs/2026-08-02-ch08-session.md`。ループ一周の締めは二周目 ch08 と合流も可）。**07 実測で判明: hosted Judge の常駐（Live Observations）は project の LLM connection（function calling 対応）の登録が前提**（`runs/2026-08-01-ch07-judge.md` §10）。仮説2の「素通り型捏造」は未検証のまま 08 の監視題材へ
4. ~~`it-sql-003` の裁定~~ → **2026-08-01 に07章セッションで裁定済み（人間5点）**。これで参照点は 6件 → **7件**。**副作用として06の実測値が変わった**——採点結果は1点も動いていないのに集計値が動く（gen1 の MAE 1.833→1.857 / gen2 1.833→1.571 / v003-r1 と v004-r1 が 0.714、v004-r2/r3 が 0.571）。再計算は `runs/2026-07-31-ch06-datasets-experiments.md` §11。**06 本文の該当数値は「6件時点の値」であることを明記するか取り直すか、著者判断**（REVISIONS R-11）
5. 持ち越しの小粒: Queue の role 粒度（配布可否）`[TODO-VERIFY]` / partial 条件の明文化（rubric_version と dataset version を上げてから round-002）/ ~~case_id を Langfuse から辿れない~~ → **06 で Dataset 側は解決**（Dataset Item の id に case_id を使用）。**Trace 側も解決（2026-08-04 三周目・A案）**: trace 名を `grade_submission:<case_id>` に変更（型はタグ `case_type:`+metadata へ。起点は 2026-08-01 の取り違え実害）/ B4 の原典文言確認（「Score の付け先はちょうど1つ」の排他・comment の用途規定。docs 再取得で決着）/ **J5: 「Score の器」（04 節2）を03章末へ前倒しするか**（journeys/ch04「分量の見張り」と合わせて再訪）/ **新 case_type 2つ（`verbose-off-topic` / `dangerous-but-rubric-positive`）を ONTOLOGY に載せるか**

## 2つのループと2つのリポジトリ（2026-08-01 新設・ADR-0009）

```text
実装ループ   langfuse-learning-kit-eval-lab（~/Documents/GitHub/cOnigashima/langfuse-learning-kit-eval-lab）
             触って確かめる。Langfuse も docker compose 同梱で単体起動する
             README が章の「手を動かす」節の原型

学習・執筆   langfuse-evaluation-learning-kit（このリポジトリ）
ループ       books/ my_learning_notes/ research/ reports/
```

- **ADR と CONTEXT の正本はこちら（学習側）。** 実装側の `docs/decisions/` と `docs/ONTOLOGY.md` は一方向コピーで、直しても学習側は変わらない
- **実装側で分かったことは `docs/HANDOFF.md` に溜め、学習側の `runs/` へ移してから消す**
- **labs/ datasets/ prompts/ を編集するのは eval-lab 側**（ADR-0009 帰結3「実装側が正・執筆側は参照専用」）。**2026-08-01 に違反を実測**: 分離後の 07 セッションが執筆側を直接編集していた（run-judge の null 安全化・judge-v001 の status 昇格ほか6本）。diff → fast-forward コピーで同期済み（衝突なし）。**章 kickoff プロンプトに毎回この1行を明記する**
- **並行セッションで CONTEXT / AUTHORING / REVISIONS を同時に編集しない**（2026-08-02 教訓）: 05 セッションが古いコピーを土台に書き戻し、同日の別セッションの追記（二周目節・R-15 ほか）を消した。編集する直前に必ず現物を読み直す。消えた分は 2026-08-02 に再マージ済み
- **07章以降は、実測より先に実装リポジトリの README を書き、章はそこから起こす**（`runs/` は根拠の置き場であって章の下書き元ではない）
- 執筆側の `labs/` `datasets/` `prompts/` `infra/` は**まだ消さない**（ADR-0009 の移行手順・段階4。07・08 を書き切ってから）
- 起点となった実測: **このリポジトリを clone しても Langfuse は動かなかった**（`infra/langfuse-local/README.md` が著者環境の別 clone とポート 48721 に依存していた）

## 書き直しフェーズの準備（2026-08-01 新設）

一周（01〜08 の rough-draft）を走り切ってから、全体と詳細を書き直すフェーズに入る。**そこで直すことは `my_learning_notes/REVISIONS.md` に積む。**

- 章横断の方針問題と章ごとの構造問題 → `REVISIONS.md`（R-01〜R-10）
- 行単位の直し → 本文に `<!-- TODO(rewrite:種別): … -->` を埋める。一覧は **`npm run revisions:list`**（`-- --chapter 03` / `-- --category hands-on` / `-- --markdown` で絞れる）
- 種別: `hands-on` / `term` / `density` / `structure` / `reader` / `figure`
- 方針そのものが決まったら `AUTHORING.md` へ（REVISIONS は「直す作業」の置き場であって方針の置き場ではない）

2026-08-01 時点で本文マーカーは48件（hands-on 11 / term 11 / density 8 / structure 7 / reader 6 / figure 5）。

## 二周目 — 本文読者テスト（2026-08-01 開始）

書き直しフェーズの実行方法。**1章 = 1セッション**で分離し、読者と同じ通読順で回す。kickoff は `cc_prompts/` に章ごとに置く（初回: `cc_prompts/2026-08-01-second-lap-ch03.md`）。

**ルール**: ①著者は `runs/` を開かず**本文だけを頼りに** terminal と Langfuse UI を操作する（クリーンルーム） ②詰まり・分かりにくさは即FBし、AI が `TODO(rewrite:…)` マーカー化またはその場で本文修正 ③labs の修正は eval-lab 側 ④山場のスクショは現行 UI で撮り直す ⑤出口は AUTHORING §5「本文読者テスト」= 著者が本文だけで再現できたら publish-ready ⑥journal 3行 + 下表を1行更新 ⑦**セッションの出口で次章の kickoff を `templates/second-lap-kickoff.md` から生成する**（kickoff は 00・01・03 のみ先行作成。残りは前章の発見を織り込んで直前に作る——先に全部作ると腐るため）。**1周で publish-ready に届かない章は、列を足して三周目・四周目と回す——周回は工程であって失敗ではない**（著者 2026-08-02「何度でもやろう」）。

**採点 LLM は二周目から読者基準（16GB）のモデルに切り替える**（ADR-0010・REVISIONS R-16）。**Langfuse も v4 を基準にし、フレッシュインストールで入る**（2026-08-02 著者決定・ADR-0011 末尾）。draft の実測値は旧モデル×v3.224.1 の値なので一致しない前提で回し、各章の読者テストがそのまま新環境での再実測を兼ねる。

**出力先は本稿ブック `books/langfuse-evaluation-notes/`**（ADR-0011）。draft（`books/langfuse-evaluation-notes-draft/`）は凍結・読者テストの入力専用。プレビューには両方並ぶ。**FB・決定はその日のうちに REVISIONS / ADR / CONTEXT へ落とし、出所（日付・セッション）を書く**——後から追えないFBは無かったことになる。

**2026-08-07 プロセス改訂（ADR-0012・目的再定義）**: 本の正体＝**ガイド付きの砂場**、スコープ＝一周のみ、と再定義し、**章契約（AUTHORING §0）を最上位規範に制定**。以後の章は draft を通読せず（**採石場**として実測値・コマンド・画面・表のみ引く）、契約＋章の背骨＋著者の言葉から本稿を前向きに書き、著者レビューは短い本稿のみ。旧 draft ブックは `archive/langfuse-evaluation-notes-draft/` へ移動（プレビューから外れる。ADR-0011 の「公開前に archive へ」を前倒し。ディレクトリ改名はしない＝本稿は正式スラッグのまま）。繰り返し FB はその場で契約へ昇格させ、台帳で毎章再審理しない。ch06〜08 は契約ベース kickoff で別セッション執筆。ch01〜04 は次周回で契約適用・著者再読。上記①〜⑦のルールのうち①（クリーンルーム通読）は**契約ベースの書き起こし後の本稿に対して**行う（旧 draft には行わない）。

| 章 | 二周目 | メモ |
|---|---|---|
| 00 | **済（2026-08-02）** | 本稿 00-preface を書き起こし・著者FB反映（想定読者の箇条書き化＋想定外読者3つ＋公式4リンク／所要時間列を廃止し「やること・学べること」列に／筆者環境表 M1・64GB・LM Studio・v4／eval-lab 実URL記載＝公開確認済み）。著者①②③判定パス。順路図・早見表は最終パス TODO。未決:「さっさと触りたい人は3章から」導線（REVISIONS 00） |
| 01 | **済（2026-08-02）** | 本稿 01 書き起こし（課題設定先行へ再構成・設問4＋12件一覧＋JSON構造を冒頭に・critical case / regression / adjudicated / JSONL / ルーブリック初出定義・スイープ2節を大幅圧縮・figure `images/ch01/threshold-sweep.png`・Zenn記法適用・章タイトル番号化）。全数値は 2026-08-02 に公開リポを clone して再実測（モデル非依存）。著者クローズ判定パス（clone→`lab:local` 再現）。**モデル切替は未実施→ch03 へ**。journal=`journal/2026-08-02-ch01.md` |
| 02 | **済（2026-08-03・三周目再訪前提）** | 本稿 02 書き起こし（36KB→約14KB。「全体像・それが何か・どこに当たるか」に一本化——考察節（②③入替・三つの見方・5類型引き取り表・並び順・読者課題・著者の判断・残る問い）を著者判断で削除／①〜⑦番号語彙を全廃し7手法を名前で呼ぶ／対応表の章番号を新構成に検算／ループ図 mermaid 化・三層図 SVG 章番号修正→`images/ch02/loop-and-layers.png` 再書き出し／R-17 実リンク化・runs パス除去／Observability・Observation・Monitoring の区別段落を追加（著者が実際に混同））。**冒頭に「LLMなら救えるのでは」への直答の前振りを新設し、本稿01末尾に予想文を追加**（→R-18）。著者評「ここを書ける知識がまだ無い。一周したら戻る」——**章の答えを自分の言葉で言い直せるかが三周目のクローズ条件**。journal は著者記入待ち |
| 03 | **済（2026-08-04）・三周目実験も同日済** | 本稿 03 v2.1 書き起こし（表題「LLMで採点し、Traceで観察する」・「コマンド→画面→疑問→答え」構成）。v4.1.0 フレッシュ導入＋モデル切替完了・全数値再実測（exact は gen2 に負け MAE で勝つ・配点整合違反3件新出・**空回答捏造が1周目で再現=score 4**）。R-18 実測=前半回収/後半半分外れ（REVISIONS 参照）。書き方の全体ルール3件を AUTHORING §7 に追加（内部事情・コロン見出し・圧縮語）。残件6実験=`cc_prompts/2026-08-04-ch03-third-lap-experiments.md`・検索500=`…-search500-claude-code.md`。journal=`journal/2026-08-04-ch03.md`。**三周目実験 済（同日・6実験消化→本稿 v3）**: Trace 名=A案 `grade_submission:<case_id>`・DB リセット後 main 実行が章の正（観点一致率のみ 76.4% に更新）・捏造4周連続 score4＋点数12件×3周一致・検索500=#15750・チップ記法は素環境可・Widgets=grade_score まで割れる（metadata 次元なし）・resourceAttributes 注意・env 3層（default/probe/sdk-experiment）。残 TODO: reasoning 所在（304）+structure 2件。journal は二周目分の3行目が三周目の目標そのもの＝追記不要（著者判断） |
| 04 | **ほぼ済（2026-08-06）・クローズ判定待ち** | 本稿 04 を構成から再設計（読者の画面起点: 機械の点しかない→UI で human_grade を付ける→割れ・裁定→Queue→答え合わせの数字を送る。draft の「概念→コード→人間」順は著者NG「読者の気持ちになっていない」）。v4.1.0 実測: Annotate=Trace 詳細右上・Config=Settings→Scores Configs・Queue=Mark Completed・**Observation を選んで積めば Queue の点も grade_answer に付く**・Corrected Output は item プレビューの Output 下・**公開 API 移行（traces 一覧=404／v2 scores=404／v3 scores=cursor 方式+fields=subject。読み取り系は全部この罠）**。`lab:answer-check` 新設（既存 Trace へ score_absolute_error 後付け・冪等。MAE: gemma 0.917 / composite 1.167 / keyword 1.583）。**R-20 起票**（04↔05 章順。判定は 05 入口。著者の読者不安「Annotationつけてどうすんの」→本稿に「人間の点は3回働く」で暫定回答）。用語「参照点」後継は**保留**（gold label 系有力・Pustejovsky & Stubbs 当たり済み）。adjudication の一次出典追加。ch03 に Observation/Span/Generation 対応図の TODO 起票。**残: 6節通し読み・スクショ（Scores 一覧撮影・確定版書き出し）・journal 3行**。ch05 kickoff=`cc_prompts/2026-08-06-second-lap-ch05.md` 生成済み |
| 05 | **書き起こし済（2026-08-10）・実測転記待ち** | 契約§0 の初適用で本稿05 を書き起こし（通読FB 台帳を全消化・台帳ブロック削除）。**章順入れ替え（ADR-0013）を反映**: この章は第2部先頭（03 の直後）・人間の点なし・expected とだけ突合し「良くなったと言い切れない」の宙吊りで人間評価章へ渡す。他章参照は番号でなく章名で記述（付け替えパス非依存）。eval-lab 側: v004 を `prompts/grading/reference/` へ移動＝**読者が v004 を自分で作る設計**（HANDOFF 2026-08-06 記載・registry/README 更新済み）。**残: 実測転記2箇所（ガード run の見本・突合表の run 3列。クリーン再走: hosted プロンプト削除→3版登録→production→v3→ガード run→v004 作成→登録→production→v4→hosted run）／スクショ確定版 `/images/ch05/`（素材5枚は assets/ch05/ に 2026-08-06 撮影済み）／journal 3行／契約×FB台帳の突合検証（著者依頼・未実施）** |
| 06 | 未 | rewrite 時に R-14 型と ch05 のルーブリック改訂パート編入（FB-10） |
| 07 | 未 | 一周目の著者作業（So What・journal）も未 |
| 08 | 未 | 二周目ではなく初回実測（kickoff=`cc_prompts/2026-08-01-ch08-kickoff.md`） |

周回後の全体調整（別セッション）: R-02 分量 / R-07 章番号検算 / R-08 通称 / R-03 用語棚卸し。

## 押さえておく決定（詳細は decisions/ と handoffs/）

- **著者FB 2026-08-01（ch06 通読）で執筆方針を4つ変えた**（AUTHORING.md §6・§7・§8）: ①**「手を動かす」節の6点セット**を必須化（前提／コマンド／画面のどこ／コードのどこ／確認方法／つまずいたら）——章テンプレの「操作・実装」を差し替え ②**用語の初出定義**（見出しで初出になる語はその節の1文目で定義。「Golden set って何？」が発端）③**内部ラベルを読者向け本文に出さない**（`run-0`/`run-1` 等。判定基準は「読者が画面で再構成できる表示か」）④**分量の見張り**（1章に主張1つ／器の仕様は付録へ／増やすなら何を削るか同時に決める）。**07・08 は最初からこの方針で書く**

- **Experiment では前章までの Score 原則が3つ崩れる**（2026-07-31 実測。`runs/2026-07-31-ch06-datasets-experiments.md` §3）: ①evaluator の Score は `grade_answer` Generation ではなく `experiment-item-run` root Span に付く → `observationModelName` で割ると全件 null。**比較軸は世代ではなく Dataset Run になる** ②run 級 Score は v1 の `/api/public/scores` に出ない（`/api/public/v2/scores` で `datasetRunId` 付きで取れる） ③`Evaluation` 型に `environment` が無く、probe の Score も `default` に落ちる → **隔離は environment ではなく run 名で**
- **hosted Dataset の命名規約**（2026-07-31）: 名前に自前の dataset version を入れる（`it-training-regression-v0.1`）。Langfuse 側の版はタイムスタンプ版で「いつの状態か」しか固定できない（v3.224.1 で動作確認済み `[MEASURED]`）。**「どの物差しか」は名前で守る**。Dataset Item の **id には case_id をそのまま使う**（API が id で upsert するため冪等・UI で名前引きできる）
- **参照点の穴は分母から外す**（2026-07-31 著者決定）: regression 9件のうち人間の参照点が確定しているのは6件。`split`（it-sql-003）と `unannotated`（it-password-002 / it-http-001）は評価の分母に入れない。判定は `labs/grading-assistant/src/reference-points.mjs` が04章のデータから機械的に出し、Dataset Item の metadata に焼き込む
- **TEXT Score はどの集計 view にも現れない**（2026-07-31 実測）: 同じ観察を TEXT と CATEGORICAL で出したところ、CATEGORICAL は `scores-categorical` に18件、TEXT は `scores-numeric`・`scores-categorical` とも 0件。04章の予告の回収
- **構成は8章+付録・問題発生順**（2026-07-27）: 01なぜ評価 / 02全体像 / 03Trace / 04人間評価とScore / 05Prompt管理 / 06Dataset&Experiment / 07Judge / 08Monitoring / 付録Score仕様ノート。部構成: 第1部「見る」01–03 / 第2部「手で一周回す」04–06 / 第3部「自動で二周目を回す」07–08
- **舞台**: 二段の不信。採点器は**三世代**（第1=キーワード辞書 / 第2=`composite-baseline-v0.2` キーワード OR 語彙類似度 / 第3=LLM・03章）。ADR-0006
- **本書の核**: 入れ子の三層。層1=採点するLLM（03で作り第2部で改良）/ 層2=評価するLLM＝Judge（07）/ 層3=人間の参照点（04）。図: `assets/ch02-loop-and-layers.svg`
- **01の答えは二段構え**（2026-07-25 確定）。問いへの直答＝「間違い方には種類があり、平均はその種類を覆い隠すから」／章を超える定義＝「**評価とは、基準や正解が分かれる中で、間違いの種類を理解すること**」`[OPINION]`
- **評価には二重性がある**（著者の言葉・2026-07-25）。回答の評価と、その評価の評価。
- **失敗は2型では足りない**（2026-07-25）。5類型の回収先（新番号）: 物差しの欠陥→**05** / 人間側の揺れ→**04** / 説明の失敗→03・04 / 再現性の失敗→07 / 測定の妥当性→範囲外。記録: `reports/learning/2026-07-25-ch01-failure-modes.md`
- **一次出典が5類型を裏づけた**: CheckList（`PAPER-EVAL-002`）はアノテータバイアスを範囲外と明記 → 04章（人間評価）が別立てで要る理由。criteria drift（`PAPER-EVAL-004`）→ 04章で著者が踏む
- **執筆分担**（2026-07-25 変更）: AI が下書き、著者が `author-rewrite`。ただし **journal・So What の言語化・`[OPINION]` 判断・体験談は著者のみ**。AUTHORING.md §4
- **集計軸の置き場**: 世代=`observationModelName` / `case_type`=タグ`case_type:`+metadata（**2026-08-04 A案で変更: traceName はラボ=`grade_submission:<case_id>`（1件を引く軸）・ch08 本番シム=topic（割る軸）。「名前には、その画面で一番よく使う軸を置く」**）/ 評価者=**`source` では切れない**（コードとアプリ送信は同じ `API` に潰れる。2026-07-26 実測）/ プロンプト版=`observationPromptName`。**metadata は breakdown 次元に使えない**（フィルタは可。**v4.1.0 の Widgets でも同様・上流 #12614 open**。2026-08-04 実測）。**タグは集合単位でしか割れない**ためフィルタ用。仕様の癖の集約先は `90-appendix-score-spec.md`
- **実測前に結論を書かない**。仮説と違う結果が出たら物語の方を直す
- 03は山場として減量しない。代わりに01・02を厚くした
- **読者が clone するリポジトリは別に切り出す**（実施は一周後。ADR-0008）
- ~~**draft と本稿はファイルを分けない**~~ → **2026-08-02 廃止（ADR-0011）**: 現行ブックは draft として凍結し、本稿は `books/langfuse-evaluation-notes/` に書く。`zenn:check`・`published: false` ガードは両ブックに効く
- **読者向けのラベル凡例は `00-preface.md` が正**。各章では重複させない
- **ADR-0007 は採番競合に注意**: 旧予約（プロンプト正本問題・05章）と再設計の ADR 化のどちらに割るかは著者判断。作成時に最新採番を確認
- 旧章ファイル5本は解体・移送済み。原本は `archive/books-superseded-2026-07-27/` へ退避（2026-07-29。各ファイル冒頭に移送先マップあり）。`.fuse_hidden*` は `_to_delete/` へ退避済み＝フォルダごと削除してよい
- **UI 操作の書き方を規約化**（2026-07-29 著者方針）: 経路はテキスト（概念名が主・バージョンと確認日を明記）/ スクショは章の山場のみ1〜3枚 / UI 節の出口は「ここからこうできる」の1文。AUTHORING.md §6.5「UI 操作の書き方」
- **画像の置き場は `/images/chXX/` に統一**（2026-07-30 訂正）: Zenn CLI はリポジトリ直下の `/images` しか配信しない。素材原本は `my_learning_notes/assets/chXX/`、本文掲載の確定版だけ `/images/chXX/` へ。旧規約 `books/…/images/` は誤りとして AUTHORING §6.5-4 を訂正済み（ch03 の assets→images 書き出しも同じ先へ）
- **人間向け Score Config は名前も尺度も分ける**（2026-07-29 決定）: `human_grade`（NUMERIC 0–5）を新設し Queue にはそれだけを紐付ける。根拠は共有 Config への入力事故（0–1 被覆率に人間が「1」=満点を記録）。journeys/ch04.md「折衷の決定」
- **ClickHouse は compose で 25.8 に固定**（2026-07-29）: フローティングタグで 26.7.1 に上がり `scores.all` 500 →固定で解消。`scores.countAll` は 500 が残存（一覧は出るが件数表示が出ない）。事故と復旧の顛末は `runs/2026-07-29-ch04-annotation.md` §7。**送信スクリプトの決定的 ID のおかげで再送=復旧だった**

## 履歴

日次の詳細は `handoffs/YYYY-MM-DD-<scope>.md`（記録のみ。`handoffs/README.md` 参照）。このファイルには時系列ログを積まない。
