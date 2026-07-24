# Langfuse Evaluation Learning Kit

Langfuse と LLM アプリケーション評価を、**調査・実践・執筆を往復しながら理解するためのモノレポ**です。

最初の成果物は Zenn 本です。ただし、Zenn の Markdown だけを置くのではなく、次の段階まで育てられる構造にしています。

1. 公式ドキュメント、公式 YouTube、Cookbook、論文、国内外の記事を収集する
2. 原文、字幕、抽出、翻訳を公開範囲別のコーパスとして保持する
3. Claim、Concept、Relationへ構造化し、記事ごとのContext Packを作る
4. 架空の「社内 IT 研修の自由記述採点」を題材に、ローカルでデータと評価処理を動かす
5. 実験結果、判断、失敗を執筆ハーネスで監査し、Zenn原稿や将来の実践書へ反映する

> このリポジトリは完成原稿ではなく、理解と執筆を生み出す作業場です。AI は代筆者ではなく、司書・調査員・査読者・実験補助者として使います。

まずは **`START_HERE.md`** を開いてください。構造の全体図は **`REPOSITORY_MAP.md`**、作成時点の実行確認は **`VERIFICATION.md`** にあります。

## 現在のスコープ

Zenn 第1版は次の7章を中心に進めます。

1. 評価が必要な理由
2. Langfuse の全体像
3. Trace
4. Scores
5. 人間評価
6. LLM-as-a-Judge
7. Dataset と Experiment

17章程度への拡張候補は `archive/authoring/backlog.md` に置いてあります。最終構成はまだ固定しません。

## 設計方針

- **公開原稿と作業素材を分離する**: `books/` と `articles/` は Zenn 公開物、`research/`・`datasets/`・`reports/` は制作素材です。
- **原典を追跡できる**: 重要な主張は `source_id` で `research/sources/registry.json` へ辿れます。
- **原文を研究資産にする**: 原文、字幕、抽出、翻訳を `research/sources/materials/<SOURCE_ID>/` で保持します。
- **全文を執筆入力にしない**: `research/ontology/` のClaim・Concept・Relationから、問いに必要なContext Packだけを組み立てます。
- **Golden set を早まって名乗らない**: `raw → candidates → annotated → adjudicated → regression/holdout` の段階を区別します。
- **実験と判断を残す**: 数値だけでなく、仮説・結果・採否・次の実験を `reports/` に記録します。
- **AI臭さを文体だけで誤魔化さない**: 実際の操作、コード、失敗、判断、不確実性を本文へ入れます。

## 必要環境

- Git
- Node.js 20 以上
- npm 10 以上を推奨
- Zenn の GitHub 連携アカウント（公開時のみ）
- Langfuse Cloud または self-hosted Langfuse（オンライン実験時のみ）
- Claude Code（任意。`.claude/` にプロジェクト設定を同梱）

ローカルの決定論的な採点ラボとリポジトリ検証は、API キーなしで動きます。

## 最初の10分

```bash
# 1. リポジトリ名は自由に変更してよい
cd langfuse-evaluation-learning-kit

# 2. 依存関係なしで動く基礎検証
npm run check:base
# 文書中のローカル参照だけを個別確認
npm run references:check

# 3. 架空データを使ったローカル実験
npm run lab:local

# 4. Node 依存関係を導入
npm install

# 5. Zenn プレビュー
npm run zenn:preview
```

Langfuse と接続する場合:

```bash
cp .env.example .env
# .env に Langfuse のキーを設定
npm run lab:langfuse
```

`LANGFUSE_BASE_URL` は利用リージョンに合わせて変更してください。日本リージョンの例は `.env.example` にあります。

## 日常の進め方

1トピックを次の順で進めます。

```text
問いを決める
  ↓
ソースを登録する
  ↓
Source ID別のmanifestを作り、原文・字幕・翻訳の保存範囲を決める
  ↓
Claim・Concept・Relationを更新する
  ↓
章別パケットとContext Packを生成する
  ↓
原典の重要箇所を確認する
  ↓
ローカルまたは Langfuse UI で試す
  ↓
学習ログと意思決定を書く
  ↓
自分の言葉で Zenn 原稿を書く
  ↓
AI に事実・論理・根拠だけを査読させる
```

コマンド例:

```bash
npm run sources:check
npm run materials:check
npm run ontology:check
npm run contexts:check
npm run sources:index
npm run topic:packet -- scores
npm run context:build -- scores-foundation
npm run zenn:check
npm run datasets:check
npm run harness:check
```

## ディレクトリ

| パス | 役割 |
|---|---|
| `books/` | Zenn 本。公開原稿の正本 |
| `articles/` | Zenn 記事。告知、章外の検証記事など |
| `research/` | ソース台帳、ソースカード、章別学習パケット |
| `research/sources/materials/` | Source IDごとの原文、字幕、抽出、翻訳 |
| `research/ontology/` | 根拠付きのClaim、Concept、Relation |
| `research/contexts/` | 記事単位のContext Pack定義。生成物はGit管理外 |
| `datasets/` | 架空の IT 研修データとライフサイクル管理 |
| `prompts/` | ローカル版プロンプト、変更履歴、Langfuse 移行前の正本 |
| `labs/` | 手元で動かす採点アプリと実験コード |
| `experiments/` | 実験定義。実行結果は `reports/experiments/` |
| `reports/` | 学習ログ、実験結果、意思決定記録 |
| `authoring/` | 読者、文体、完成条件、将来の商業書化方針 |
| `manuscript/` | 商業書へ再編集するときの受け皿。今は空に近い |
| `harness/` | AI 作業と原稿の品質を反復検証するシナリオ・ルーブリック |
| `.claude/` | Claude Code の Skills、Subagents、Hooks、設定 |
| `scripts/` | 純粋な Node.js で動く検証・索引生成ツール |
| `START_HERE.md` | 初回90分の具体的な進め方 |
| `REPOSITORY_MAP.md` | 情報・Dataset・Prompt・Experimentの正本と流れ |
| `VERIFICATION.md` | 実行済み検証と未実行項目 |

詳細は各ディレクトリの `README.md` を参照してください。

## ソースの扱い

`research/sources/registry.json` は、2026-07-24 時点で確認した次の種類を含みます。

- Langfuse 公式ドキュメント
- Langfuse 公式 Academy / Workshop / Cookbook / Blog / GitHub
- Langfuse 公式 YouTube
- LLM-as-a-Judge の主要論文
- 日本語の実践記事
- Zenn CLI 公式ガイド
- Claude Code 公式ドキュメント
登録済みだから正しいとは限りません。`authority`、`status`、`last_verified_at` を見てください。特に UI、SDK、料金、制約は変化しやすいため、公開前に再検証します。

## Claude Code

Claude Code はルートの `CLAUDE.md` を読みます。主な Skill は次のとおりです。

```text
/ingest-source
/research-topic
/build-learning-packet
/write-zenn-chapter
/review-zenn-chapter
/run-grading-lab
/record-experiment
/audit-evidence
```

設定と使い方は `.claude/README.md` にあります。危険な削除・履歴破壊や秘密情報のコミットを防ぐ軽い Hooks も同梱しています。

## 何をコミットしないか

- `.env`、API キー、認証情報
- 会社・顧客・研修受講者の実データ
- `private` に分類した原文、字幕、PDF、抽出、翻訳
- 再配布・翻訳公開の根拠が未確認の公開Source material
- `datasets/raw/private/` の素材
- 著者が公開許可を確認していないスクリーンショット
- Langfuse からエクスポートした機密 Trace

## ライセンス

- コード: `LICENSE-CODE`（MIT）
- 執筆物・調査ノート: `LICENSE-CONTENT.md` を参照
- 外部資料: 各権利者に帰属。保存範囲と判断根拠は各Source materialのmanifestに記録します

## 次の一手

最初は `research/topics/scores/` と `books/langfuse-evaluation-notes/04-scores.md` を使い、**資料収集 → 操作 → 自分の説明 → 根拠監査**の一周を完成させてください。その後、同じ型を人間評価、LLM-as-a-Judge、Dataset / Experiment へ横展開します。
