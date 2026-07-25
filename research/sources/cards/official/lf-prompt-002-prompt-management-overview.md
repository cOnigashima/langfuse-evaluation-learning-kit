---
source_id: LF-PROMPT-002
title: "Prompt Management Overview"
kind: official-docs
status: reviewed
last_verified_at: 2026-07-25
topics: [prompt-management, versioning, label, caching]
---

# 30秒要約

プロンプトをアプリのコードに埋め込まず、Langfuse に中央管理する。**プロンプト更新とコードデプロイを分離する**のが最大の主張。SDK がクライアント側でキャッシュするためレイテンシは増えない。

# この資料が答える問い

- プロンプトを hosted に置く実利は何か（08章の正本問題＝ADR-0007 の判断材料）
- 実行時取得のレイテンシと可用性リスクはどうなるのか
- 版ごとの性能をどう分析するのか

# 重要な主張

- `[SOURCE]` **分業の現実に合う**。「多くの LLM アプリでは、プロンプトの反復とコードのデプロイを**別の人**が担当する」。PM やドメイン専門家がプロンプトを直し、エンジニアがデプロイする。コード内蔵だと、文字1つの修正にエンジニアの関与・コードレビュー・デプロイ一式が要り、2分の更新が数時間〜数日になる。
- `[SOURCE]` hosted なら**非技術メンバーが UI で直接更新でき、アプリが自動で最新版を取得する**。プロンプト更新が即時反映される。
- `[SOURCE]` **レイテンシは増えない。可用性リスクもない。** SDK がクライアント側でキャッシュするため、取得はメモリ読み出し並み。
- `[SOURCE]` 中核概念は **prompt types / versioning / labels / configuration** の4つ。
- `[SOURCE]` **link prompts to traces** により「prompt version 別の性能分析」ができる。
- `[SOURCE]` **version control と labels** で環境ごとのデプロイを管理する。

# ★ADR-0007（正本問題）への含意

hosted 側に傾く根拠が3つある。うち3つ目は本書固有で、最も強い。

1. `[SOURCE]` 分業（非エンジニアが直せる）
2. `[SOURCE]` レイテンシ増なし（キャッシュ）
3. `[SOURCE]` `LF-METRICS-002` — **`observationPromptName` / `observationPromptVersion` が score の dimension として実在する**。hosted で管理すると「**プロンプト版ごとのスコア**」がダッシュボードでそのまま切れる。local のみだとこの次元は付かない。

3が決定的。08の中心の問い「どの版がどの結果を出したか」は、hosted にした瞬間に道具側が答える。

一方で**「レビューの外に出る」という欠点は消えない**。この資料は分離を利点として書いているが、裏返せばコードレビューを通らないということである `[OPINION]`。ADR の実質は「利点を取ったうえで欠点をどう埋めるか」（CLI で定義を git に置く `LF-CHANGELOG-004`、label 運用のルール化）になる。

# 制約・変更されやすい点

- Overview ページであり、詳細（data-model、caching、version-control、link-to-traces）は個別ページにある。**08を回す前にそれらを読むこと** `[TODO]`
- キャッシュの挙動（TTL、失効時の動作、オフライン時）は本ページでは不明 `[TODO-VERIFY]`
- プロンプト以外のパラメータ（モデル名、temperature 等）を config としてどこまで持てるか未確認 `[TODO-VERIFY]` — 持てないと「版を戻したのに再現しない」が起きる

# 実践・原稿への適用

- 08章の主教材。中心の問い「あのとき良かったプロンプトは、どれだったのか」への答えが version + label + link-to-traces。
- **本書固有の論点**: 入れ子構造なのでプロンプトは2層ある（採点LLM用と Judge 用）。この資料は層1しか想定していない。**層2が変わると層1の評価結果が変わる**という問題は自分で書く必要がある `[OPINION]`
- 09章: prompt version が dimension になることで、Experiment 比較と接続する。

# 原典

- URL: https://langfuse.com/docs/prompt-management/overview
- 取得日: 2026-07-25（本文を直接取得して確認）
- 関連: `LF-PROMPT-001` / `LF-METRICS-002` / `LF-CHANGELOG-004`

# 未解決の問い

- config にモデルパラメータをどこまで載せられるか `[TODO-VERIFY]`
- ロールバックの単位と所要時間 `[TODO-VERIFY]`
- Judge のプロンプト（層2）を同じ仕組みで管理してよいか。管理した場合、過去スコアとの比較可能性をどう担保するか `[OPINION]` 07を回してから判断
