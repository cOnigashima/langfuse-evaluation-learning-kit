---
source_id: LF-GH-004
title: "langfuse/langfuse-workshop"
kind: official-github
status: reviewed
last_verified_at: 2026-07-24
topics: [workshop, typescript, ai-engineering-loop, evaluation]
---

# 30秒要約

Workshopのlearner lesson、instructor note、checkpoint、Dad IT Support Agentの完成コード、dataset／prompt helperを含む公式repository。Web pageだけでは分からない実装差分と検証手順を追える。

# この資料が答える問い

- Workshopの各stepでコードがどう変わるか
- Dataset seed、experiment実行、prompt publishをどのscriptが担うか
- 教材の説明と実装が一致しているか

# 重要な主張

- [OFFICIAL] Repositoryにはlearner 9章とinstructor 9章、sample app、dataset／prompt helper scriptが含まれる。 `source_id: LF-GH-004`
- [OFFICIAL] 取得commitは `abeaea98c657e1f01c86eeaeecf8647afb07dcb5`。 `source_id: LF-GH-004`

# 制約・変更されやすい点

- Dependencyが`latest`中心なので、取得commitだけではnpm install後の実行環境を完全固定できない。
- LICENSEファイルが見当たらないためsnapshotはprivateとする。

# 実践・原稿への適用

- Web教材の説明をコードと照合する。
- 各checkpointの差分から、学習上重要な変更だけを自分のlabへ再実装する。

# Source materials

- Manifest: `research/sources/materials/LF-GH-004/manifest.json`
- Commit: `abeaea98c657e1f01c86eeaeecf8647afb07dcb5`
- Learner／Instructor／code snapshot: local private

# 原典

- URL: https://github.com/langfuse/langfuse-workshop
- 取得日: 2026-07-24

# 未解決の問い

- checkpoint tagごとのcommit差分と、mainのcurrent lessonが一致するか。
