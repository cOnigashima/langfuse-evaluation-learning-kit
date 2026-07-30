# CONTEXT — 章セッション開始時に読む1枚

## このプロジェクト

Langfuse と LLM 評価を「触って理解し」、Zenn 本（はじめに＋8章＋付録）に育てる。題材は架空の社内IT研修・自由記述採点アプリ。
進め方は GUIDE.md（LearningJourney）を正とする。範囲と商業書とのギャップは SCOPE.md。**章構成と新旧対応は `handoffs/2026-07-27-eight-chapter-redesign.md` が正**（2026-07-27 に問題発生順へ再設計。旧番号は runs/journal 内に歴史記録として残る）。

## 用語と関係

ONTOLOGY.md を参照（このファイルでは重複させない）。

## いまどの段階か

**第2段階（章を回す）。01・02 は一周完了、03 は実測完了・本文 rough-draft。04 は 2026-07-29 に実測を一周し（不一致・裁定・criteria drift・Annotation Queue）、本文を rough-draft 化した。残りは著者の journal → `/review-zenn-chapter` → author-rewrite。その後 05 へ。**

（第1=全章の設計を固める → 第2=章を回す → 第3=執筆。GUIDE.md 参照。章ごとの回し方は handoff §7.1: journey → AI下書き → ラボ実践 → 穴埋め → author-rewrite）

## 章の状態

| 章 | journey | 実測 | 状態 |
| --- | --- | --- | --- |
| 00 はじめに | — | — | rough-draft |
| 01 なぜ評価 | あり（厚い） | **三世代の比較まで実測済** | **author-rewrite（8フェーズ一周完了）** |
| 02 全体像 | あり（三軸＋7段階） | 操作しない章 | rough-draft 完了（残るは author-rewrite。圧縮判断は08後に再訪） |
| 03 Trace | あり | **済（A-2 実装＋4種の実測＋捏造の発見）** | rough-draft（2026-07-27 参照更新・ローカルLLM計測をコラム化。author-rewrite 待ち） |
| 04 人間評価とScore | あり（07-29 に「折衷の決定」追記） | **済**（送信系=`runs/2026-07-26-ch04-scores-send.md` / 不一致・裁定・drift・Queue=`runs/2026-07-29-ch04-annotation.md`） | **rough-draft**（全節。TODO(author) 3箇所=体験の言い回し・スクショ・実体験段落。journal・review・author-rewrite 待ち） |
| 05 Prompt管理 | あり（旧ch08を移植） | 未 | scaffold。調整は **regression 9件のみ**（holdout を焼かない） |
| 06 Dataset & Experiment | あり（旧ch09を移植） | 未 | scaffold。v003同一＋3回ブレの実測を入口教材に受領 |
| 07 Judge | あり（再設計反映済） | 未 | scaffold。configId 決着・Judgeプロンプト版管理・Experiment差し込みを実地課題に設定 |
| 08 Monitoring | **新設（旧ch05を再設計）** | 未 | scaffold。**最優先 TODO-VERIFY: 過去日付 timestamp で送信できるか**（章の実装方式を左右） |
| 付録 Score仕様ノート | — | 済（集約） | reference 完成（`90-appendix-score-spec.md`） |

## 次の一手

1. **04 を締める（著者のみ）**: journal（`templates/journal-chapter.md`）→ `/review-zenn-chapter` → author-rewrite。素材はすべて `runs/2026-07-29-ch04-annotation.md` にある
2. 05 を回す（ガード実装 → v002。**regression 9件のみ**）
3. 06 → 07 → 08 の順に直列で。08 の前に timestamp 検証
4. 持ち越しの小粒: Queue の role 粒度（配布可否）`[TODO-VERIFY]` / partial 条件の明文化（rubric_version と dataset version を上げてから round-002）

## 押さえておく決定（詳細は decisions/ と handoffs/）

- **構成は8章+付録・問題発生順**（2026-07-27）: 01なぜ評価 / 02全体像 / 03Trace / 04人間評価とScore / 05Prompt管理 / 06Dataset&Experiment / 07Judge / 08Monitoring / 付録Score仕様ノート。部構成: 第1部「見る」01–03 / 第2部「手で一周回す」04–06 / 第3部「自動で二周目を回す」07–08
- **舞台**: 二段の不信。採点器は**三世代**（第1=キーワード辞書 / 第2=`composite-baseline-v0.2` キーワード OR 語彙類似度 / 第3=LLM・03章）。ADR-0006
- **本書の核**: 入れ子の三層。層1=採点するLLM（03で作り第2部で改良）/ 層2=評価するLLM＝Judge（07）/ 層3=人間の参照点（04）。図: `assets/ch02-loop-and-layers.svg`
- **01の答えは二段構え**（2026-07-25 確定）。問いへの直答＝「間違い方には種類があり、平均はその種類を覆い隠すから」／章を超える定義＝「**評価とは、基準や正解が分かれる中で、間違いの種類を理解すること**」`[OPINION]`
- **評価には二重性がある**（著者の言葉・2026-07-25）。回答の評価と、その評価の評価。
- **失敗は2型では足りない**（2026-07-25）。5類型の回収先（新番号）: 物差しの欠陥→**05** / 人間側の揺れ→**04** / 説明の失敗→03・04 / 再現性の失敗→07 / 測定の妥当性→範囲外。記録: `reports/learning/2026-07-25-ch01-failure-modes.md`
- **一次出典が5類型を裏づけた**: CheckList（`PAPER-EVAL-002`）はアノテータバイアスを範囲外と明記 → 04章（人間評価）が別立てで要る理由。criteria drift（`PAPER-EVAL-004`）→ 04章で著者が踏む
- **執筆分担**（2026-07-25 変更）: AI が下書き、著者が `author-rewrite`。ただし **journal・So What の言語化・`[OPINION]` 判断・体験談は著者のみ**。AUTHORING.md §4
- **集計軸の置き場**: 世代=`observationModelName` / `case_type`=`traceName` / 評価者=**`source` では切れない**（コードとアプリ送信は同じ `API` に潰れる。2026-07-26 実測）/ プロンプト版=`observationPromptName`。**metadata は breakdown 次元に使えない**（フィルタは可）。**タグは集合単位でしか割れない**ためフィルタ用。仕様の癖の集約先は `90-appendix-score-spec.md`
- **実測前に結論を書かない**。仮説と違う結果が出たら物語の方を直す
- 03は山場として減量しない。代わりに01・02を厚くした
- **読者が clone するリポジトリは別に切り出す**（実施は一周後。ADR-0008）
- **draft と本稿はファイルを分けない**。`zenn:check` が内部語を検出。`published: true` は error で落ちる
- **読者向けのラベル凡例は `00-preface.md` が正**。各章では重複させない
- **ADR-0007 は採番競合に注意**: 旧予約（プロンプト正本問題・05章）と再設計の ADR 化のどちらに割るかは著者判断。作成時に最新採番を確認
- 旧章ファイル5本は解体・移送済み。原本は `archive/books-superseded-2026-07-27/` へ退避（2026-07-29。各ファイル冒頭に移送先マップあり）。`.fuse_hidden*` は `_to_delete/` へ退避済み＝フォルダごと削除してよい
- **UI 操作の書き方を規約化**（2026-07-29 著者方針）: 経路はテキスト（概念名が主・バージョンと確認日を明記）/ スクショは章の山場のみ1〜3枚 / UI 節の出口は「ここからこうできる」の1文。AUTHORING.md §6.5「UI 操作の書き方」
- **人間向け Score Config は名前も尺度も分ける**（2026-07-29 決定）: `human_grade`（NUMERIC 0–5）を新設し Queue にはそれだけを紐付ける。根拠は共有 Config への入力事故（0–1 被覆率に人間が「1」=満点を記録）。journeys/ch04.md「折衷の決定」
- **ClickHouse は compose で 25.8 に固定**（2026-07-29）: フローティングタグで 26.7.1 に上がり `scores.all` 500 →固定で解消。`scores.countAll` は 500 が残存（一覧は出るが件数表示が出ない）。事故と復旧の顛末は `runs/2026-07-29-ch04-annotation.md` §7。**送信スクリプトの決定的 ID のおかげで再送=復旧だった**

## 履歴

日次の詳細は `handoffs/YYYY-MM-DD-<scope>.md`（記録のみ。`handoffs/README.md` 参照）。このファイルには時系列ログを積まない。
