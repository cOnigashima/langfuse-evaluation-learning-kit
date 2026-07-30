---
source_id: JP-CLOUDACE-JUDGE-001
title: "Langfuse で LLM の出力を評価し、その信頼度を測る"
kind: practical-tutorial
status: reviewed
last_verified_at: 2026-07-25
topics: [langfuse, llm-as-a-judge, human-evaluation, inter-annotator-agreement]
---

# 30秒要約

Langfuseで翻訳出力を100件生成し、LLM judgeと人手annotationを付け、Cohen's kappaとweighted kappaで一致度を測る日本語実践例。評価loop全体の教材として強い一方、scoreの対応付けと旧SDKをそのまま信用せず、repo側で再実装・検証する必要がある。

# この資料が答える問い

- Langfuse上でjudge scoreとhuman scoreをどう集めるか
- judgeと人間の一致度をどう計算するか
- 不一致を次の改善へどう戻すか

# 重要な主張

- `[SOURCE]` 架空の翻訳アプリで100件を実行し、LLM judgeと人手評価をLangfuseへ記録する手順を示す。 `source_id: JP-CLOUDACE-JUDGE-001`
- `[SOURCE]` 記事内実験では通常kappa 0.4693、linear weighted kappa 0.7281を報告する。 `source_id: JP-CLOUDACE-JUDGE-001`
- `[SOURCE]` 著者はLangfuseの本番運用経験はないと明記している。 `source_id: JP-CLOUDACE-JUDGE-001`

# 制約・変更されやすい点

- 掲載コードはjudge scoreとannotation scoreを別々に収集しており、同じtraceの対として確実に結合できているか再確認が必要。
- SDK/APIは公開時点のもの。報告値は架空アプリ固有で、一般的なjudge信頼度ではない。

# 実践・原稿への適用

- ch06/ch07: 「judgeを導入する」ではなく「人手との一致を測り、不一致traceを見る」labの骨格。
- trace IDまたはitem IDでscoreをjoinしてからkappaを計算する修正版を実装する。

# 図・画像候補

- Trace → judge score／human score → agreement → error review のloopは再作図候補。
- 記事のLangfuse画面は転載せず、現行版で再現して自前スクリーンショットを撮る。

# 原典

- URL: https://zenn.dev/cloud_ace_jp/articles/0bf21e92d389a7
- 取得日: 2026-07-25
- 公開日: 2025-04-22
- Material manifest: `research/sources/materials/JP-CLOUDACE-JUDGE-001/manifest.json`

# 未解決の問い

- repoの架空Datasetでunweighted/weighted kappaがどう変わるか。
- scoreの対応付けに不備があるかを掲載コードの再実行で確定する。
