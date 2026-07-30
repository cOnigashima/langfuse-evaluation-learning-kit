---
source_id: JP-TSURUBEE-JUDGE-001
title: "信頼できるLLM-as-a-Judgeの構築に向けた研究動向"
kind: research-survey-note
status: reviewed
last_verified_at: 2026-07-25
topics: [llm-as-a-judge, survey, bias, meta-evaluation]
---

# 30秒要約

LLM-as-a-Judgeの定式化、prompt/model/outputの改善、bias、meta-evaluationを日本語で見渡し、個別研究へ案内するresearch map。読みやすい入口だが、根拠の正本は本記事ではなく `PAPER-JUDGE-007` と記事からリンクされた一次論文に置く。

# この資料が答える問い

- LLM-as-a-Judge研究をどの軸で整理できるか
- 信頼性を損なうbiasと改善策には何があるか
- 次に読むべき一次論文はどれか

# 重要な主張

- `[SOURCE]` LLM-as-a-Judgeの改善方法をprompt、judge model、出力集約などの観点で整理している。 `source_id: JP-TSURUBEE-JUDGE-001`
- `[SOURCE]` position bias等のbiasと、judgeを評価するmeta-evaluationを別問題として整理している。 `source_id: JP-TSURUBEE-JUDGE-001`
- `[SOURCE]` 多数の一次論文への直接リンクがあり、日本語から研究原典へ進む索引として使える。 `source_id: JP-TSURUBEE-JUDGE-001`

# 制約・変更されやすい点

- `PAPER-JUDGE-007` のv5を基にした二次解説。Surveyは確認時点でv6へ更新されている。
- 記事独自の比較実験はない。研究成果の断定には対応する一次論文を引用する。

# 実践・原稿への適用

- ch07の「探索」導線。先にこのカードで論点を選び、`PAPER-JUDGE-007` か個別論文へ降りる。
- biasの名称だけを羅列せず、repoで再現できるposition swapping等へ絞る判断材料。

# 図・画像候補

- 記事中の論文由来図は権利元が異なるため転載しない。Surveyの分類を自分の実験構造に合わせて再作図する。
- 個別図を使う必要が出た場合は、元論文のlicenseとfigure番号を別途確認する。

# 原典

- URL: https://zenn.dev/tsurubee/articles/1383f86eee4825
- 取得日: 2026-07-25
- 公開日: 2025-09-04
- Material manifest: `research/sources/materials/JP-TSURUBEE-JUDGE-001/manifest.json`

# 未解決の問い

- ch07で実験するbiasをposition、verbosity、self-preferenceのどこまで広げるか。
