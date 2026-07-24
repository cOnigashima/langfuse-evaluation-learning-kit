# Ontology

`research/ontology/` は、Source materialから得た理解をClaim、Concept、Relationとして保持する層です。文章を細かく分解すること自体が目的ではなく、記事へ必要な根拠を安全に再構成するために使います。

このrepositoryで調査する主題は Langfuse と LLM評価です。Ontology自体を主題として調べる場所ではなく、評価資料をagentが再利用するための整理手段として扱います。

## 正本

- `ontology.json`: 使用できるnode typeとrelation type
- `graph.json`: Concept nodeと根拠付きRelation
- `claims/*.jsonl`: 原文、実測、著者判断から得たClaim
- `schema/`: 構造の仕様

## Evidence class

| class       | 必須の根拠                |
| ----------- | ------------------------- |
| `official`  | 公式の `source_id`        |
| `research`  | 原論文などの `source_id`  |
| `measured`  | repository内のreport path |
| `inference` | 元になるClaimまたはSource |
| `judgment`  | 判断主体と適用範囲        |

外部事実を表すConcept、Relation、Claimには `source_ids` を付けます。Source IDがあるだけで十分とはせず、可能になった段階でSource materialのlocatorへ接続します。

## Relation

Relationは文章上の近さではなく、記事で説明できる意味を持たせます。最初から巨大なtaxonomyを作らず、次の問いに必要な関係だけを追加します。

- 何が何を含むか
- 何がどの対象へ付くか
- 何が何を入力・出力とするか
- どの資料が定義、支持、限定、反証するか
- どの実験がどのClaimを測るか

構造確認:

```bash
npm run ontology:check
```
