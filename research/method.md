# 調査方法

## 1. Precision query と recall query

最初に、特定の仕様を探す精密検索と、用語だけの広い検索を分ける。

例:

- Precision: `Langfuse score config immutable categorical config official`
- Recall: `Langfuse scores`

## 2. 資料の優先順位

1. 公式 Docs / SDK reference / API reference
2. 公式 GitHub / Changelog
3. 公式 Academy / Workshop / Cookbook / Blog / YouTube
4. 原論文
5. 実務ブログ
6. 個人記事・SNS

## 3. 抽出する項目

- この資料が答える問い
- 定義
- 操作・コード
- 制約・例外
- 変更されやすい箇所
- 実践ケースへの適用
- 他資料との一致・不一致
- 原典を読み直すべき箇所

## 4. 検証

次は AI 要約だけで断定しない。

- API 名、引数、パッケージ名、バージョン
- UI の位置、利用条件、上限
- 課金・プラン・リージョン
- Beta / unstable / deprecated
- 研究論文の数値

## 5. 飽和判定

新しい資料を読んでも、新しい定義・制約・実装例・反証が増えなくなったら、そのトピックの収集を一旦止める。収集量を成果としない。
