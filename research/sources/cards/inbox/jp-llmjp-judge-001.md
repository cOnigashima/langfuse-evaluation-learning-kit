---
source_id: JP-LLMJP-JUDGE-001
title: "llm-jp-judge: 日本語LLM-as-a-Judge評価ツール"
kind: oss-tool
status: to-review
last_verified_at: 2026-07-31
topics: [llm-as-a-judge, japanese, safety-evaluation, mt-bench]
note: "2026-07-31 に Cowork が一次ソース（GitHub・ANLP 2025 論文 PDF）を Web で確認して起草。ID は JP- 系列での提案（論文込みなので PAPER- 系への割り付けもあり得る）。確定は著者。"
---

# 30秒要約

日本語 LLM の応答を LLM-as-a-Judge で統一的に自動評価する Python ツール（Apache-2.0）。開発は NII 大規模言語モデル研究開発センター（LLMC）の研究者、公開は LLM-jp の GitHub org。品質評価（正確性・流暢性・詳細性・関連性・総合を1〜5点）、安全性評価（AnswerCarefully 準拠の違反度）、日本語 MT-Bench を扱い、v2.0.0（2026-07-15）で日本文化知識・安全性境界評価が加わった。論文は言語処理学会 NLP2025（Q2-4）。

# この資料が答える問い

- 日本語特化の Judge 評価は、何を観点として標準化しつつあるか
- 日本語の品質観点（正確性・流暢性など5観点・1〜5点）の設計例

# 重要な主張

- `[SOURCE]` 品質・安全性・MT-Bench 型対話評価を単一ツールで統一実行できる。バックエンドは OpenAI / Azure / AWS Bedrock / vLLM に対応。 `source_id: JP-LLMJP-JUDGE-001`
- `[SOURCE]` v2.0.0 でメタ評価（人手評価との相関）の結果が公開された。 `source_id: JP-LLMJP-JUDGE-001`

# 制約・変更されやすい点

- 「NII 製」という紹介は厳密には「NII LLMC の研究者が開発し、LLM-jp org で公開」。帰属を書くときはこの形で
- 論文は国内会議（ANLP 2025）のみで arXiv 版は見つからず（2026-07-31 時点）
- リポジトリ規模は小さい（Stars 43・評価タスク7種）。「有名ツール」的な紹介はしない
- ライセンスの都合で、論文使用データセットと配布データセットが一部異なると README に明記あり

# 実践・原稿への適用

- 07章「この分野は動いている」節の深掘り先（日本語特化の代表例として1行）
- 本書の judge-v001 は評価観点を自前ルーブリックに紐付ける設計なので方向が異なる。日本語の観点設計（5観点・5段階）の対照例として使える

# 原典

- URL: https://github.com/llm-jp/llm-jp-judge
- 論文: https://www.anlp.jp/proceedings/annual_meeting/2025/pdf_dir/Q2-4.pdf（中山功太・児玉貴志・鈴木久美・宮尾祐介・関根聡）
- 取得日: 2026-07-31

# 未解決の問い

- v2.0.0 のメタ評価（人手相関）の数値。07章のコラムで引くなら本文確認が要る
