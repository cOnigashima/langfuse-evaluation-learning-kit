# Agent instructions

このファイルは Claude Code 以外のコーディングエージェント向けの共通指示です。Claude Code は `CLAUDE.md` も読みます。

## Mission

このリポジトリの目的は、Langfuse と LLM 評価を理解し、実験し、日本語で再構成することです。最短で大量の原稿を生成することではありません。

## Non-negotiable rules

- 外部事実を断定するときは `research/sources/registry.json` の `source_id` を示す。
- 公式情報、著者の実測、著者の判断を混ぜない。
- 外部資料を長く転載しない。翻訳全文も作らない。
- 架空データだけを公開領域へ置く。
- Dataset のラベルやルーブリックを無言で変更しない。
- Zenn 原稿を滑らかな一般論だけで埋めない。操作、コード、結果、失敗、判断を要求する。
- 依頼されていない章構成の大改造をしない。

## Verification

変更後は最低限次を実行する。

```bash
npm run check:base
npm run lab:local
```

依存関係を導入済みなら次も実行する。

```bash
npm run typecheck
npm run test
npm run format:check
```
