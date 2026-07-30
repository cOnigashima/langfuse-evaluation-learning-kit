---
source_id: JP-AISHIFT-BIAS-001
title: "LLM-as-a-Judgeにまつわるバイアスまとめ"
kind: research-survey-note
status: reviewed
last_verified_at: 2026-07-25
topics: [llm-as-a-judge, bias, meta-evaluation]
---

# 30秒要約

LLM-as-a-JudgeのbiasをPresentation、Social、Content、Cognitive、Scoring-relatedなどのカテゴリで日本語整理し、関連論文へつなぐ索引。網羅感はあるが、各biasの存在・原因・緩和策を断定するときは記事から一次論文へ戻る。

# この資料が答える問い

- judge biasにはどんな種類があるか
- 自分の評価系で優先して疑うbiasはどれか
- 各biasの一次論文をどこから探すか

# 重要な主張

- `[SOURCE]` judge biasを提示方法、社会的属性、内容、認知、採点などの観点で分類している。 `source_id: JP-AISHIFT-BIAS-001`
- `[SOURCE]` position、verbosity、sycophancyなど個別biasの関連研究へリンクしている。 `source_id: JP-AISHIFT-BIAS-001`
- `[SOURCE]` 記事は分類と研究紹介が中心で、統一条件での独自比較実験や緩和策の実装は示していない。 `source_id: JP-AISHIFT-BIAS-001`

# 制約・変更されやすい点

- 二次資料であり、分類名や境界は研究間で固定されたontologyではない。
- biasの再現条件と効果量はDataset・model・promptに依存する。

# 実践・原稿への適用

- ch07の探索checklist。まず再現しやすいposition biasから実験し、必要なbiasだけ追加する。
- `PAPER-JUDGE-007` の体系と照合し、個別主張は元論文のsource_idを追加してから原稿へ使う。

# 図・動画候補

- bias taxonomyは記事画像を転載せず、選定したbias・検出法・緩和策の表として再構成する。
- 記事から関連YouTube動画への導線がある。字幕・文字起こしを保存する場合は動画を別Sourceとして登録し、manifestで公開範囲を管理する。

# 原典

- URL: https://www.ai-shift.co.jp/techblog/6252
- 取得日: 2026-07-25
- 公開日: 2025-10-15
- Material manifest: `research/sources/materials/JP-AISHIFT-BIAS-001/manifest.json`

# 未解決の問い

- 関連YouTubeを追加調査する価値があるか。追加時は字幕licenseと利用範囲を先に確認する。
