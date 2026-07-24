---
source_id: LF-GUIDES-001
title: "Langfuse Guides"
kind: official-page
status: reviewed
last_verified_at: 2026-07-24
topics: [guides, cookbooks, videos, evaluation]
---

# 30秒要約

Langfuseを使ったend-to-endの実装例を、Guide、Cookbook、Videoとして集める入口。評価だけでもuser feedback、error analysis、自動評価、test、CI/CD、synthetic dataset、experiment interpretation、RAG、multi-turn、agent evaluationまで広がる。概念の正本というより、「実際にどう組むか」を探す場所。

# この資料が答える問い

- ある評価課題をLangfuseでどう実装するか
- どのCookbookやVideoを次に動かすべきか
- 単発評価からmulti-turn／agent evaluationへどう広げるか

# 重要な主張

- [OFFICIAL] GuidesはCookbook、Video、外部資料を含むend-to-end exampleの収集場所として位置づけられている。 `source_id: LF-GUIDES-001`
- [OFFICIAL] Evaluation tutorialは基礎からadvanced topicへ進む構成で、feedback、error analysis、automated evaluation、testing、CI/CD、dataset、experiment、RAG、agentを扱う。 `source_id: LF-GUIDES-001`

# 制約・変更されやすい点

- 公式自身がwork in progressと明記しており、項目の増減がある。
- 外部integrationの例はLangfuse本体だけでなく相手側SDKのversionにも依存する。

# 実践・原稿への適用

- Bookでは概念説明の直後に、対応するGuide/Cookbookを実行する。
- Zennでは全件を薄く紹介せず、実行して失敗と判断を記録できた例だけを使う。

# Source materials

- Manifest: `research/sources/materials/LF-GUIDES-001/manifest.json`
- 入口原文: `research/sources/materials/LF-GUIDES-001/public/original.mdx`
- Guide全68件: `LF-GH-002` のlocal snapshotと `research/sources/official-catalog.json`

# 原典

- URL: https://langfuse.com/guides
- 取得日: 2026-07-24

# 未解決の問い

- 68件のうち、Bookの各章で実行対象にするものを決める。
