# Langfuse Evaluation Learning Kit

Langfuse と LLM アプリ評価を、**触って・記録して・書く**往復で理解するためのモノレポ。最初の成果物は Zenn 本（9章）で、架空の「社内 IT 研修の自由記述採点」を題材にローカルと自前ホスト Langfuse で一周する。

> 完成原稿ではなく、理解と執筆を生む作業場。AI は代筆者ではなく司書・実験補助・査読者として使う。構造の詳細方針は `my_learning_notes/decisions/ADR-0005-zero-base-restructure.md`。

## 構造（カーネルと凍結）

毎日触るカーネルだけを軽く保ち、AI 作業の評価装置や案内文書は `archive/` へ凍結（更新義務なし・check 対象外）。

| パス                                          | 役割                                                                                           |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `books/` `articles/`                          | Zenn 公開原稿の正本（9章）                                                                     |
| `datasets/` `labs/` `prompts/` `experiments/` | 動く実験系。架空データと採点ラボ                                                               |
| `my_learning_notes/`                          | 学習の心臓部。`journal/`(驚き・失敗) `runs/`(実測) `decisions/`(ADR) `templates/`              |
| `research/`                                   | ソース台帳・カード・materials・ontology・contexts（引用時の辞書。更新義務は緩い）              |
| `AUTHORING.md`                                | 文体・AI臭さ対策・完成条件の要点1枚                                                            |
| `CLAUDE.md` `.claude/`                        | Claude Code 設定（ルーター版）とスキル・フック                                                 |
| `scripts/`                                    | 依存なしで動く検証・索引ツール                                                                 |
| `archive/`                                    | 凍結: harness / manuscript / 旧 authoring / START_HERE・REPOSITORY_MAP・VERIFICATION / CI-CD章 |

## 最初の数コマンド（依存なしで動く）

```bash
npm run check:base        # 台帳・章構成・データ・参照の構造検証
npm run references:check  # ローカルパス参照の整合
npm run lab:local         # 架空データをキーワード baseline で採点（負の対照）
```

依存導入後・Langfuse 接続時:

```bash
npm install
npm run typecheck && npm run test && npm run zenn:preview
cp .env.example .env      # Langfuse キーと BASE_URL を設定（.env は commit しない）
npm run lab:langfuse      # Trace / Score を Langfuse へ送信
```

自前ホスト Langfuse の起動手順は `infra/langfuse-local/README.md`。

## 日々のリズム

```text
Langfuse を触る → my_learning_notes/journal/ に驚き・失敗を書く
→ 決定を my_learning_notes/decisions/ に落とす → Claude Code が実装・実行
→ my_learning_notes/runs/ に実測が残る → books/ の原稿へ反映
```

構成（9章）や題材の正しさは、この循環を最低一周してから再判定する。それまで章構成は「仮説」。

## 検証状況（2026-07-24 時点）

**実行済み**: `check:base` / `references:check` / `lab:local`（Exact 33.3%・Critical 0.0%＝意図した負の対照）/ `npm install` / `typecheck` / `test`(5/5) / 自前ホスト Langfuse で `lab:langfuse` 送信・UI で Trace 表示確認。実測は `my_learning_notes/runs/` 参照。

**未確認（測定レポートなし）**: Score Config / Annotation Queue / Prompt Management / hosted Dataset Run 比較 / Score Analytics。試したら確認日・手順・予想との差を `my_learning_notes/` に残す。

## 何をコミットしないか

`.env`・API キー・認証情報／会社・顧客・受講者の実データ／`private` 区分の原文・翻訳・スクショ／`datasets/raw/private/`／機密 Trace。公開 Dataset はすべて架空。`golden` は裁定手順が定まるまで名乗らない。

## ライセンス

コード: `LICENSE-CODE`(MIT)／執筆物: `LICENSE-CONTENT.md`／外部資料: 各権利者に帰属（保存範囲は各 material の manifest に記録）。
