# START HERE

このリポジトリは、最初から完成原稿を書くためのテンプレートではありません。**資料を集め、問いを立て、手元で試し、自分の理解を文章へ変えるための作業環境**です。

## まずやること

展開したディレクトリで、次を実行します。

```bash
git init
npm run check:base
npm run lab:local
```

`check:base` と `lab:local` は npm package をまだ導入していなくても、Node.js 20 以上だけで動きます。

依存関係を導入できる環境では、続けて実行します。

```bash
npm install
npm run typecheck
npm run test
npm run zenn:preview
```

Langfuse Cloud / self-hosted Langfuse へ送るのは、コードと送信データを確認した後です。

```bash
cp .env.example .env
# .env は自分で編集し、Git へ追加しない
npm run lab:langfuse
```

## 最初の学習セッション: Scores

1. `research/reading-path.md` を読む
2. `research/topics/scores/questions.md` を読み、資料を見ずに暫定回答を書く
3. `npm run topic:packet -- scores` を実行する
4. `research/generated/scores-packet.md` で地図をつかむ
5. `npm run context:build -- scores-foundation` を実行する
6. `research/contexts/generated/scores-foundation.md` でClaim、Concept、Relation、未解決の問いを確認する
7. `research/topics/scores/source-map.md` にある公式資料の重要箇所だけ確認する
8. `npm run lab:local` を実行し、失敗ケース `it-db-index-003` と `it-password-003` を読む
9. `reports/templates/learning-log.md` を使って、自分の理解を書く
10. `books/langfuse-evaluation-notes/04-scores.md` を更新し、査読・根拠監査・`npm run check:base` で締める

## 迷ったときの正本

| 判断したいこと | 正本 |
|---|---|
| 何を学ぶか | `research/topics/<topic>/questions.md` |
| 外部資料の一覧 | `research/sources/registry.json` |
| 公式corpusの取得・登録状況 | `research/sources/COVERAGE.md` |
| topicごとの根拠と不足 | `research/source-coverage-matrix.md` |
| 資料から抽出した理解 | `research/sources/cards/` |
| 原文、字幕、抽出、翻訳 | `research/sources/materials/<SOURCE_ID>/` |
| 再利用する主張と概念 | `research/ontology/` |
| 記事へ渡す執筆入力 | `research/contexts/definitions/` |
| 公開する文章 | `books/`、`articles/` |
| Dataset の意味と段階 | `datasets/DATASET_CARD.md` と `datasets/manifests/` |
| Prompt の現在版 | `prompts/registry.json` と各 `CHANGELOG.md` |
| 実験条件 | `experiments/definitions/` |
| 実測結果 | `reports/experiments/` |
| 採用・不採用の判断 | `reports/decisions/` |
| 執筆方針 | `authoring/` |
| 将来の商業書原稿 | `manuscript/` |

## AIへ任せる範囲

AIには、収集、比較、論点抽出、反証探索、構造チェック、査読を任せます。次は著者が引き受けます。

- どの問題を重要だと考えたか
- 実行結果をどう解釈したか
- どの選択肢を採用し、何を捨てたか
- 何がまだ分からないか
- 公開文として何を断定するか

AIが生成した滑らかな説明を、そのまま「自分が試した結果」に変換しないでください。実測の根拠は `reports/` に残します。

## 次に読む案内

- 全体構造: `REPOSITORY_MAP.md`
- 公式を片っ端から読まない経路: `research/reading-path.md`
- Claude Code: `.claude/README.md`
- Zennから実践書へ育てる方針: `authoring/book-scaling-strategy.md`
- データの扱い: `datasets/README.md`
