# ADR-0005: ゼロベース再設計（カーネル優先の構造へ）

- Renumbered: 元 ADR-0004 は既存の別文書(source-materials-ontology-context-harness)と番号衝突していたため 0005 へ改番（2026-07-24）

- Status: proposed（著者レビュー待ち）
- Date: 2026-07-24
- 決定者: 著者（Cowork セッションでの議論に基づく）

## 決定事項（大方針）

1. リポジトリを「毎日触るカーネル」中心に再設計する。工場設備（harness、学習パケット機構、案内文書群）は `archive/` へ凍結し、更新義務を外す。
2. 題材（架空のIT研修採点データセット）とローカルラボは**続投**。まずこれでLangfuseへ送って一周し、限界を実感してから差し替えを判断する。
3. 役割分担: **Cowork = 司令塔・議論・文書化 / Claude Code = 実働（コード・実行・コミット） / リポジトリ = 決定の着地点**。
4. 移行は機械的作業として**半日の時間箱**で行う。超えたら残りは archive 凍結のまま打ち切り、学習に戻る。

## 背景・問題

構造が理解に先行した。232ファイル、ソース台帳58件、harness、hooks、状態遷移——学習成果がまだ「下書き章＋決定論ラボ1回」の段階で、生産設備だけが完成している。毎回の作業が設備への義務（registry更新、packet生成、check通過）に絡め取られ、本来の目的「Langfuseを触って理解する」が進まない。これはこのリポジトリ自身が警告する「AI臭さ」（滑らかな成果物が実践に先行する）の構造版である。

## 新構造

### カーネル（毎日触る）

| パス | 役割 | 備考 |
|---|---|---|
| `books/` `articles/` | Zenn 正本 | Zenn CLI 規約により名前・位置固定 |
| `datasets/` `labs/` `prompts/` | 動く実験系 | 続投。位置も現状維持（参照を壊さない） |
| `my_learning_notes/` ★新設 | 学習の心臓部 | 下記3点を統合 |
| `my_learning_notes/journal/` | 日々の驚き・失敗・疑問（YYYY-MM-DD.md） | 旧 reports/learning 相当 |
| `my_learning_notes/runs/` | 実測の記録（実行結果・画面確認） | 旧 reports/experiments 相当 |
| `my_learning_notes/decisions/` | ADR | 旧 authoring/decisions + reports/decisions を統合 |
| `sources/` | ソース台帳＋カード | 旧 research/sources を改名・縮退。更新義務なし。引用時の辞書 |
| `CLAUDE.md` `README.md` | 入口文書 | 小さく書き直し |

### archive/（凍結。削除しない・更新義務なし・check対象外）

- `harness/` 全部（AI作業の評価装置）
- `research/topics/`、`research/generated/`、`research/reading-path.md`（学習パケット機構）
- `manuscript/`（商業書の受け皿。フェーズ到来まで凍結）
- `authoring/` の大半（project-charter、book-scaling-strategy、learning-first-workflow、content-state-machine、chapter-template、backlog 等）
  - ただし style-guide-ja / anti-ai-smell-checklist / definition-of-done の3枚は要点を `my_learning_notes/AUTHORING.md` 1枚に統合してカーネルへ残す
- `START_HERE.md` `REPOSITORY_MAP.md` `VERIFICATION.md`（要点は README へ吸収）

## npm scripts の変更

- 削除: `harness:check`、`harness:scenario`、`topic:packet`
- 維持: `zenn:check`、`datasets:check`、`lab:local`、`sources:check`、`sources:index`（対象パスを `sources/` へ変更）
- 修正: `check:base` から harness と hooks の検査を外す。`references:check` は `archive/` を走査対象から除外

## 移行手順（Claude Code 向け・フェーズ制、各フェーズで commit）

- **P1 移動（〜30分）**: `mkdir -p my_learning_notes/{journal,runs,decisions} archive`。`git mv` で上表のとおり移動。reports/ の実在ファイル（learning-log テンプレ、local-baseline-v0.1.md 等）は my_learning_notes/ 対応先へ。
- **P2 スクリプト緑化（〜60分）**: package.json と scripts/ を上記のとおり修正し、`npm run check:base` を通す。
- **P3 参照修正（〜60分）**: `npm run references:check` の指摘を潰す。既知の破損候補: 章本文中の `research/topics/...` 参照、CLAUDE.md / AGENTS.md 内のコマンド・パス言及、.claude/ の skills が指す旧パス。
- **P4 入口文書（〜60分）**: README.md と CLAUDE.md を新構造で書き直し（それぞれ1画面程度に圧縮）。VERIFICATION の「実行済み/未実行」区別は README 内の短い節として存続させる。
- **打ち切り条件**: 合計半日を超えたら停止し、残作業をこの ADR に追記して学習へ戻る。

## 却下した代替案

- **凍結のみ（ファイル移動なし・義務だけ外す）**: 移行コスト最小だが、視界のノイズが残り司令塔の思考を削るため著者が却下。
- **完全なゼロからの作り直し**: books / datasets / labs は既に良質で、捨てる理由がない。再設計の対象は「容れ物と義務」であり「中身」ではない。

## この決定で変わる日々のリズム

```
Langfuseを触る
  → my_learning_notes/journal/ に驚き・失敗を書く
  → Cowork で議論し、決定を my_learning_notes/decisions/ に落とす
  → Claude Code が実装・実行する
  → my_learning_notes/runs/ に実測が残る
  → books/ の原稿へ反映する
```

構成（10章）や題材の正しさは、この循環を最低一周してから再判定する。それまで既存の章構成は「仮説」として扱う。

## 残る問い

- `.claude/` の skills / hooks のうち、新構造で意味を失うものの整理（P3 で棚卸し、判断は別 ADR でよい）
- sources/ の台帳58件を「引用実績のあるものだけ」に絞るか（急がない）
- archive の中身を商業書フェーズでどう復活させるか（その時に決める）

## 著者レビューによる修正（2026-07-24・本文より優先）

1. `notes/` は `my_learning_notes/` に改名（本文は置換済み）。
2. `research/topics/`・`research/generated/`・`research/reading-path.md` は **archive 対象から除外**。適宜参考にするため現位置に残す（更新義務はなし）。archive 行きは harness、manuscript、authoring の大半、START_HERE / REPOSITORY_MAP / VERIFICATION のみ。
3. authoring 統合文書はルートの `AUTHORING.md` として作成済み（CLAUDE.md へは統合しない）。
4. Zenn 第1版から **CI/CD 章（10章）を削除し9章構成**とする。P1 で `archive/books/langfuse-evaluation-notes-draft/10-cicd-and-production.md` を archive へ移し、config.yaml から除外すること。CI/CD は商業書フェーズの backlog へ。
5. 実LLMの導入時期は **A-2（早期導入）** を採用。採点アプリ本体を早い段階で実LLM化する。キーワード採点は削除せず「安価な自動評価の失敗例」= baseline として維持する。
6. 学習の進め方は `my_learning_notes/GUIDE.md`（著者用学習ガイド）を正とする。

追記（2026-07-24）: attic は名称が直感的でないため `archive/` に改名した。CLAUDE.md はルーター版へ書き換え済みのため、P4 の残作業は README.md の圧縮のみ。
