---
source_id: JP-TECHDOCTOR-001
title: "LLMアプリケーションを改善したければLangfuseを使ってみてほしい"
kind: practical-blog
status: reviewed
last_verified_at: 2026-07-25
topics: [tracing, prompt-management, evaluation, datasets, human-feedback]
---

# 30秒要約

TechDoctorのヘルスケアLLMアプリで、Trace、Good/Bad feedback、Dataset、Prompt Experimentsを改善loopとして運用する実務記事。非エンジニアも評価へ参加する仕組みに加え、プロダクト用promptの正本をCloud Spanner、評価用promptをLangfuseへ同期する現実的な分業構成が分かる。

# この資料が答える問い

- 本番LLMアプリでLangfuseをどの機能から導入したか
- user feedbackとtraceをDatasetへどう戻すか
- 既存prompt管理基盤とLangfuseをどう共存させるか

# 重要な主張

- `[SOURCE]` Trace観察、userのGood/Bad score、Dataset、Prompt Experimentsをつないだ改善loopを紹介している。 `source_id: JP-TECHDOCTOR-001`
- `[SOURCE]` Dataset inputにはmessage historyだけでなくtimezone、current time、language等の実行contextも含めている。 `source_id: JP-TECHDOCTOR-001`
- `[SOURCE]` プロダクトが参照するpromptの正本はCloud Spannerに置き、Langfuseには評価用promptをscriptで同期してdriftを避ける構成を採っている。 `source_id: JP-TECHDOCTOR-001`
- `[SOURCE]` 非エンジニアを含む関係者がLangfuse上で評価へ参加できる運用を紹介している。 `source_id: JP-TECHDOCTOR-001`

# 制約・変更されやすい点

- 企業固有の構成と公開時点のUI/APIをLangfuseの一般仕様として扱わない。
- promptを二つのsystemへ置く構成は、正本・同期方向・失敗時動作を明示しないとdriftを再発させる。

# 実践ケースへの適用

- ch03: Traceから失敗caseを探す実務例。
- ch05: contextを含むDataset itemとfeedback起点のcase追加。
- ch08: hosted promptを唯一の正本にできない組織での共存pattern。
- ch09: Prompt Experimentに非エンジニアが参加する運用。

# 図・画像候補

- production → Trace/feedback → Dataset → Prompt Experiment → production のloopは再作図候補。
- Cloud Spannerを正本にするprompt同期構成は、`source of truth` と `evaluation copy` を区別した図にする。
- 記事画像は転載せず、現行Langfuseで架空dataを使って再現撮影する。

# 原典

- URL: https://techblog.technology-doctor.com/entry/2026/04/02/130323
- 取得日: 2026-07-24 / 確認日: 2026-07-25
- 公開日: 2026-04-02

# 未解決の問い

- 同期scriptの失敗、version mapping、rollbackをどのように運用しているか。
- このrepoではLangfuse正本patternと外部正本patternのどちらを採用し、ADRへどう残すか。
