---
source_id: BLOG-HAMEL-EVAL-FAQ-001
title: "LLM Evals: Everything You Need to Know"
kind: expert-blog
status: reviewed
last_verified_at: 2026-07-24
topics: [evaluation, error-analysis, human-evaluation, production]
---

# 30秒要約

評価の入門からerror analysis、synthetic data、binary評価、人間annotation、tooling、CI/CD、production monitoring、RAG、multi-turn、agentまでをQ&Aで横断する実務FAQ。疑問から読めるため、著者自身の理解確認と本の「読者がつまずく問い」の発見に向く。

# この資料が答える問い

- 最小評価セット、error analysis、samplingをどう始めるか
- binaryとLikert、既製metricとcustom evaluatorをどう選ぶか
- 人間annotationとLLM自動化の境界をどこに置くか
- CI/CD、production、RAG、agentで評価方法はどう変わるか

# 重要な主張

- [EXPERT] failure modeは実データのerror analysisから発見し、datasetと評価基準へ反映するという流れを一貫して勧めている。 `source_id: BLOG-HAMEL-EVAL-FAQ-001`
- [EXPERT] 既製metricを無条件に採用せず、対象productのfailure modeに対応する評価を設計する立場を取る。 `source_id: BLOG-HAMEL-EVAL-FAQ-001`
- [EXPERT] 人間、LLM、code evaluatorの役割を二者択一ではなくworkflowとして扱う。 `source_id: BLOG-HAMEL-EVAL-FAQ-001`

# 制約・変更されやすい点

- 2026-07-18に更新された生きたFAQで、今後も内容が変わりうる。
- 多数の問いを扱うため、個別テーマの最終根拠は公式Docsまたは一次研究へ戻す。

# 実践・原稿への適用

- 本の章末FAQと読者の疑問リスト
- 各topicのquestions.mdに不足している問いを補う
- Zennでは一問一答を実験・画面・失敗例へ接続する

# 原典

- URL: https://hamel.dev/blog/posts/evals-faq/
- 取得日: 2026-07-24
- 発見元: `LF-LIBRARY-001`
- Manifest: `research/sources/materials/BLOG-HAMEL-EVAL-FAQ-001/manifest.json`

# 未解決の問い

- FAQの各回答を現行Langfuse機能へ対応付ける。
- 研究に依存する回答は一次論文Sourceへ分解する。
