---
source_id: ZENN-CLI-001
title: "Zenn CLIで記事・本を管理する方法"
kind: official-doc
status: reviewed
last_verified_at: 2026-07-24
topics: [zenn, authoring]
---

# 30秒要約

Zenn の本はルート `books/<slug>/config.yaml` と章 Markdown で管理し、章順を config で指定できる。

# この資料が答える問い

- このリポジトリを Zenn に接続できる構造か

# 重要な主張

- [OFFICIAL] config.yaml の chapters に記載した順で本が表示される。 `source_id: ZENN-CLI-001`
- [OFFICIAL] 章ファイルは front matter で title を持つ。 `source_id: ZENN-CLI-001`

# 制約・変更されやすい点

- Zenn の仕様変更時は公式ガイドを再確認する。

# 実践ケースへの適用

- books/ 構造の根拠

# 原典

- URL: https://zenn.dev/zenn/articles/zenn-cli-guide
- 取得日: 2026-07-24

# 未解決の問い

- 実機または追加資料で確認すべき点を、このカードへ追記する。
