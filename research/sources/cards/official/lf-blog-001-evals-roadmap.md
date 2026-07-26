---
source_id: LF-BLOG-001
title: "LLM Evaluation: Methods, Best Practices, and a Practical Roadmap"
kind: official-blog
status: reviewed
last_verified_at: 2026-07-24
topics: [evaluation, error-analysis, online-evaluation, roadmap]
---

# 30秒要約

主張は「評価は目的地ではなく旅」。1回のチェックリストではなく、複数技法を層状に重ね、アプリの複雑さに応じて取捨する。**7段階**ロードマップ（Observability → Error Analysis → Automated Evaluators → Testing Foundation → Synthetic Datasets → Experiments → **Production Monitoring**）。全部を一律に使うのではなく、まず Observability から始めて課題に応じて足す。

# この資料が答える問い

- 評価をどの順で立ち上げるべきか
- 各段階は何をし、いつ導入するか
- 自分のアプリにどこまで適用すべきか

# 重要な主張 `source_id: LF-BLOG-001`

- `[OFFICIAL]` 中心命題: 評価は層状・反復であり、アプリの複雑さに合わせて適用する（全技法を一律には使わない）。
- `[OFFICIAL]` ①Observability: 入出力・遅延・metadata を記録し、ブラックボックスを可視化。RAG なら retrieval relevance / answer faithfulness を追加。
- `[OFFICIAL]` ②Error Analysis: 失敗 Trace を手動レビューして分類・根因特定。まず手動、繰り返す失敗が見えたら自動化。
- `[OFFICIAL]` ③Automated Evaluators: 手動注釈でなく自動測定を CI/CD に組み込み、素早く反復。
- `[OFFICIAL]` ④Testing Foundation: 決定的チェック（format 検証）＋確率的チェック（LLM Judge による意味的正確さ）を組み合わせ、高影響領域に絞る。
- `[OFFICIAL]` ⑤Synthetic Datasets: 実データが乏しいとき LLM で多様な入力（敵対的変種含む）を生成。
- `[OFFICIAL]` ⑥Experiments: 変種を比較し、なぜ差が出たかを Error Analysis / Observability と結びつけて解釈。
- `[OFFICIAL]` ⑦Production Monitoring: 「オフラインの関門は、本番が送ってくるものを捕まえられない」ため、Score を継続的に見て退行に警告を出す。score analytics / custom dashboards / monitors。**2026-07 更新でこの段が追加された**（記事冒頭に "We updated it in July 2026"）。

**訂正（2026-07-25）**: このカードは長らく「6段階」と記録していたが、原典は7段階。⑦を落としていた。02章の逆算表も7行に直した。

# 制約・変更されやすい点

- `[OPINION]` 6段階は本の9章順とは一致しない（本は学習順、ブログは実務立ち上げ順）。順序の違いは意図的と整理する。

# 実践・原稿への適用

- 01章のマインドセット（評価は旅・反復）。
- 各章の位置づけを俯瞰する地図として使える（Observability=03, Error Analysis=05近辺, Experiments=09）。

# 原典

- URL: https://langfuse.com/blog/2025-11-12-evals
- 取得日: 2026-07-24 / 確認日: 2026-07-24

# 未解決の問い

- このロードマップの「順序」と、本の学習順の差を、02章の全体像でどう読者へ説明するか。
