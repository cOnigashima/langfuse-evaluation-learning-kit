# Context Packs

`research/contexts/` は、Source materialとOntologyから記事の問いに必要な情報だけを組み立てる層です。

Context engineering自体の記事を作ることが目的ではありません。LangfuseとLLM評価の記事を書く際に、必要なSourceとClaimだけをagentへ渡すために使います。

## 構成

```text
research/contexts/
├── definitions/  # 問い、利用Source、Concept、Claim、report
├── schema/       # definitionの仕様
└── generated/    # 生成物。Git管理外
```

Context Packは完成原稿ではありません。次を同時に渡す、執筆前の制約付き入力です。

- 記事が答える問い
- reviewedなClaim
- ConceptとRelation
- 公式・研究・実測・判断の境界
- 反証、適用範囲、未解決事項
- Source IDと原文locator
- 関連する実験・意思決定

生成:

```bash
npm run context:build -- scores-foundation
```

構造確認:

```bash
npm run contexts:check
```

生成物を直しても正本にはなりません。`definitions/`、`research/ontology/`、`research/topics/`、`reports/` を更新して再生成します。
