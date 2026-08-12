# Claude Code project instructions

## このリポジトリ

Langfuse と LLM 評価を「触って理解し」、Zenn 本（8章+付録）へ育てるプロジェクト。将来は商業書へ再編集する。

**リポジトリは2つ**（ADR-0009）: ここは執筆・学習用。実装・実行は別リポジトリ `langfuse-learning-kit-eval-lab`（読者が clone する側。`~/Documents/GitHub/cOnigashima/langfuse-learning-kit-eval-lab`。その README が各章「手を動かす」節の原型）。**labs/datasets/prompts の編集・実行は eval-lab 側**——このリポジトリ内の同名ディレクトリは参照専用の写し。

**現在は二周目（契約ベース書き起こし。2026-08-07 プロセス改訂＝ADR-0012）**: 章は **`AUTHORING.md` §0 章契約**（最上位規範）＋著者の言葉から本稿（`books/langfuse-evaluation-notes/`）へ前向きに書き起こす。**旧 AI draft は `archive/langfuse-evaluation-notes-draft/` にあり、通読しない**——実測値・コマンド・画面・表を引く採石場としてのみ使う（歴史参照に残る `books/…-draft/` パスはここを指すと読み替える）。**第2部の章順は ADR-0013 で「04 Prompt管理 → 05 人間評価」に確定**（ファイル名・番号の付け替えは一括パス待ち。それまで config の並びと本文の前後参照は一致しない）。ルールと進捗は `CONTEXT.md` の「二周目」節。

## ルーティング（どのセッションでも、まずここから該当先だけ読む）

| 知りたいこと                         | 読むファイル                                                                          |
| ------------------------------------ | ------------------------------------------------------------------------------------- |
| 現在地・決定ログ                     | `my_learning_notes/CONTEXT.md`                                                        |
| 直近セッションの記録                 | `my_learning_notes/handoffs/`（記録のみ。次にやることは `CONTEXT.md` の「次の一手」） |
| 用語と関係の定義                     | `my_learning_notes/ONTOLOGY.md`                                                       |
| 学習の進め方（正）                   | `my_learning_notes/GUIDE.md`                                                          |
| 各章の詳細設計                       | `my_learning_notes/journeys/`（該当章のファイル）                                     |
| 執筆方針・章テンプレ・DoD            | `AUTHORING.md`（**§0 章契約が最上位規範**・2026-08-07）                               |
| 構造に関する決定                     | `my_learning_notes/decisions/`（最新: **ADR-0013 04↔05 章順入れ替え** / **ADR-0012 目的再定義・章契約・draft非読化**。ADR-0011 draft/本稿分離・v4 基準 / ADR-0009 2リポ構成 / ADR-0010 16GBモデル）  |
| 旧 AI draft（採石場・通読禁止）      | `archive/langfuse-evaluation-notes-draft/`（2026-08-07 移動・ADR-0012。収蔵記録は `archive/README.md`） |
| 二周目（本文読者テスト）の回し方     | `CONTEXT.md`「二周目」節 + `cc_prompts/` の該当章 kickoff（章ごとに1セッション。**kickoff が無い章は `my_learning_notes/templates/second-lap-kickoff.md` から生成**——前章セッションの出口で作るのが正） |
| 記事ネタの種                         | `my_learning_notes/SEEDS.md`（単体でブログ1本になる種。章の気づきは journal/）        |
| Zenn本と商業書の範囲・目的・ギャップ | `my_learning_notes/SCOPE.md`（未カバー機能の棚卸しと17章案を含む）                    |
| Claude Code へ渡す作業指示           | `my_learning_notes/cc_prompts/`                                                       |
| 集めた資料の台帳・要約カード         | `research/sources/`（registry.json + cards/。読むだけでなく、新発見はここへ登録）     |

## セッション種別ごとの読み込み規則

- **章の学習セッション**: `CONTEXT.md` + 該当章の journeys ファイルのみ。他は指示があるまで読まない。
- **二周目（本文読者テスト）セッション**: `cc_prompts/` の該当章 kickoff + `CONTEXT.md`「二周目」節。**著者には `runs/` を見せない**（クリーンルーム）。出力は本稿ブック。
- **実装・移行セッション**: `cc_prompts/` の該当プロンプト + 参照先の ADR。
- **執筆・レビューセッション**: `AUTHORING.md` + 対象章 + 該当章の journeys ファイル。
- セッション終了時、状態が変わったら `CONTEXT.md` の現在地を1行更新する。

## 作業場所の1行ルール

決定と設計は `my_learning_notes/`、公開物は `books/` と `articles/`、**動くものは eval-lab リポジトリ**（ADR-0009。このリポジトリの `labs/` `datasets/` `prompts/` は参照専用の写し）。これ以外に新しい置き場を作らない。

## Working language

- ユーザー向け文章・学習ノート・Zenn 原稿は日本語。コード識別子と機械可読フィールドは英語。専門用語は初出で英語併記可。

## Source hierarchy（下位で上位を上書きしない）

1. Langfuse 公式ドキュメント・SDK リファレンス・公式 GitHub
2. 公式 Academy / Workshop / Cookbook / Blog / YouTube
3. 原論文・一次研究
4. 実務ブログ・日本語記事
5. 個人の要約・SNS

## Evidence labels

`[SOURCE]` 資料本文で確認（**公式・非公式を問わず。Source ID をインラインで併記する**） / `[MEASURED]` 実行・画面操作で確認 / `[INFERENCE]` 推論 / `[OPINION]` 著者判断 / `[TODO-VERIFY]` 未検証

**`[OFFICIAL]` は廃止（2026-07-25 著者判断）。** 公式かどうかはラベルではなく Source ID が示す。ラベルを分けると「公式が言っていないことに `[OFFICIAL]` が付く」誤りが起きる（02章の査読で実際に3件出た）。**本文からは全消去済み**（2026-07-25。02章14件 / 03章4件 / 04章13件 / README 1件を変換）。

## 不変のルール

- 実行記録（`my_learning_notes/runs/` 等）がないのに「実際に試した」と書かない。体験談を捏造しない。
- 公開領域には架空データのみ。`.env`・秘密情報・実データをコミットしない。
- 依頼範囲を超えた章構成の大改造をしない。
- 既存ラベル・ルーブリックを無言で変更しない。
- 並行セッションで同一ファイルを同時に編集しない（特に CONTEXT / REVISIONS / AUTHORING と本稿章）。共有台帳へ書く直前に必ず現物を読み直し、書き込みは変更検知ガード付きで行う（2026-08-02 上書き事故2件の教訓）。
- 調査で見つけた新ソースは research/sources/registry.json へ登録する（id / url / kind / authority / status / topics / retrieved_at）。登録後は npm run sources:check で整合を確認。

## Commands

```bash
npm run check:base
npm run lab:local
npm run zenn:check
npm run references:check
```
