---
source_id: LF-WORKSHOP-002
title: "Langfuse Workshop - the AI engineering loop, end to end"
kind: official-workshop
status: reviewed
last_verified_at: 2026-07-24
topics:
  [
    workshop,
    ai-engineering-loop,
    tracing,
    prompt-management,
    monitoring,
    datasets,
    experiments,
    evaluation,
  ]
---

# 30秒要約

Dad IT Support Agentという小さなTypeScript applicationを使い、setupからtracing、prompt management、monitoring、dataset、experiment、evaluationまでを順に実装する教材。learner 9章と対応するinstructor note 9章、checkpoint、完成コードがある。Academyの概念を「自分で操作して確かめる」層。

# この資料が答える問い

- AI engineering loopを一つのapplicationでどう実装するか
- 各stepで何を変更し、どの結果を確認すればよいか
- 学習者が詰まりやすい点をどう説明・実演するか

# 重要な主張

- [OFFICIAL] Workshopはtracing、prompt management、monitoring、dataset、experiment、evaluationをend-to-endで扱う。 `source_id: LF-WORKSHOP-002`
- [OFFICIAL] learner lessonはcheckpoint、code変更、Langfuse設定、verificationを結びつける。 `source_id: LF-WORKSHOP-002`
- [OFFICIAL] instructor noteは同じ教材へteaching point、demo rhythm、setup reminder、common pitfallを加える。 `source_id: LF-WORKSHOP-002`

# 制約・変更されやすい点

- `latest` dependencyを多用するため、将来の再実行結果はcommit時点と変わり得る。
- Workshop repositoryには取得時点でLICENSEファイルが見当たらないため、原文・コードはprivate保存とする。

# 実践・原稿への適用

- まずlearnerとして実行し、自分の失敗と結果をreportへ残す。
- 次にinstructor noteを読み、なぜその順序・demoが理解しやすいかをBookの説明へ取り込む。
- 完成コードの転載ではなく、自分の最小labで再現した操作と判断を書く。

# Source materials

- Manifest: `research/sources/materials/LF-WORKSHOP-002/manifest.json`
- Repository snapshot: `research/sources/materials/LF-GH-004/manifest.json`
- Learner 9章・Instructor 9章・実装: local private snapshot

# 原典

- URL: https://langfuse.com/workshop
- 取得日: 2026-07-24

# 未解決の問い

- 9つのcheckpointを現在のlocal Langfuse環境で順番に再現できるか。
- Instructor noteのteaching pointを、自分が理解できた説明へ変換できるか。
