# Claude Code project instructions

## Project purpose

Langfuse と LLM アプリケーション評価を、調査・実験・執筆の往復で学ぶためのリポジトリ。現在の公開成果物は Zenn 本だが、将来は実践的な商業書へ再編集する。

## Working language

- ユーザー向け文章、学習ノート、Zenn 原稿は日本語。
- コード識別子と機械可読フィールドは英語。
- 専門用語は初出で英語を併記してよい。

## Source hierarchy

1. Langfuse 公式ドキュメント、SDK リファレンス、公式 GitHub
2. 公式 Academy、Workshop、Cookbook、Blog、YouTube
3. 原論文・一次研究
4. 実務ブログ・日本語記事
5. 個人の要約・SNS

下位ソースで上位ソースを上書きしない。仕様が変わりやすい事実は公開前に再確認する。

## Evidence labels

調査ノートでは必要に応じて次を使う。

- `[OFFICIAL]`: 製品・組織の公式資料で確認
- `[SOURCE]`: 論文・実務記事など、その資料本文で確認
- `[MEASURED]`: このリポジトリの実行・画面操作で確認
- `[INFERENCE]`: 複数根拠からの推論
- `[OPINION]`: 著者の設計判断
- `[TODO-VERIFY]`: 未検証

## Authoring rules

- 章を生成する前に、その章の `research/topics/<topic>/questions.md` と `brief.md` を読む。
- 対応する `research/contexts/definitions/` がある場合は Context Pack を生成し、全文Source materialではなく選択済みのClaimを執筆入力にする。
- 重要な主張には source ID を作業原稿上で付ける。Zenn 公開時の表記へ変換してよいが、根拠を失わない。
- 公式ページの順番を機械的になぞるより、読者が遭遇する問題と操作を優先する。
- AI が勝手に「体験談」を捏造しない。実行記録がない場合は仮説・予定として書く。
- 「実際に試した」「確認した」と書くのは、`reports/` または実行ログがある場合だけ。
- AI臭さ対策は語尾の崩しではなく、実測、失敗、比較、判断、不確実性を入れること。

## Corpus and knowledge rules

- 原文、字幕、抽出、翻訳は `research/sources/materials/<SOURCE_ID>/` で由来と派生元を管理する。
- `public` artifactは再配布と翻訳公開の根拠を記録する。
- 根拠が未確認のartifactは `private` または `metadata-only` にする。
- 外部ClaimとRelationは `source_id` を持ち、実測Claimはreport pathを持つ。
- Source materialの全文や作業訳を公開原稿へそのまま移さない。

## Data rules

- 公開 Dataset はすべて架空。
- `golden` という語は、裁定・管理方針・更新責任が定まるまで安易に使わない。
- Dataset lifecycle: `raw → candidates → annotated → adjudicated → regression / holdout`。
- 既存ラベルを変える場合は理由とバージョンを記録する。

## Commands

```bash
npm run check:base
npm run sources:check
npm run materials:check
npm run ontology:check
npm run contexts:check
npm run sources:index
npm run topic:packet -- scores
npm run context:build -- scores-foundation
npm run datasets:check
npm run zenn:check
npm run lab:local
npm run harness:check
```

依存関係導入後:

```bash
npm run zenn:preview
npm run typecheck
npm run test
npm run lab:langfuse
```

## Repository map

- `books/`, `articles/`: 公開原稿
- `research/`: 根拠と学習パケット
- `research/sources/materials/`: Source IDごとの原文、字幕、抽出、翻訳
- `research/ontology/`: Claim、Concept、Relation
- `research/contexts/`: 記事単位のContext Pack定義
- `datasets/`, `prompts/`, `labs/`, `experiments/`: 実践素材
- `reports/`: 実行結果と判断
- `authoring/`: 執筆方針
- `harness/`: AI・原稿・調査の評価シナリオ

## Completion checklist

作業を終える前に確認する。

1. 依頼の範囲を越えて構成を固定していないか
2. 事実と意見が分かれているか
3. 出典が追跡できるか
4. 実測していない体験を捏造していないか
5. 秘密情報や実データがないか
6. 関連する check を実行したか
7. 次に残る問いを記録したか
