# Scripts

このディレクトリの検証スクリプトは、原則として Node.js 標準ライブラリだけで動きます。`npm install` ができない環境でも、原稿・ソース・データ・Prompt・Claude harness の構造を確認できます。

| Command | Purpose |
|---|---|
| `npm run check:base` | 全ての依存なしチェックとラボ smoke test |
| `npm run sources:check` | source registry / cards / source_id |
| `npm run materials:check` | Source material manifest / artifact / rights / derivation |
| `npm run ontology:check` | Claim / Concept / Relation / provenance |
| `npm run contexts:check` | Context Pack definitionと参照 |
| `npm run context:build -- scores-foundation` | 記事単位のContext Pack生成 |
| `npm run sources:index` | `research/sources/INDEX.md` の再生成 |
| `npm run topic:packet -- scores` | topic files を一つの学習パケットへ合成 |
| `npm run zenn:check` | Zenn book / article の構造 |
| `npm run datasets:check` | JSONL、配点、参照ラベル、annotation link |
| `node scripts/check-prompts.mjs` | Prompt registry と変数 |
| `npm run harness:check` | Claude Code harness scenarios / rubrics |

チェックは意味的な正しさを保証しません。例えば、ラベルの合計点が正しくても、その採点判断が妥当かは人間のレビューが必要です。

- `check-local-references.mjs`: 文書・設定・スクリプト中の主要なローカルパス参照が存在するか検証
- `check-claude-hooks.mjs`: Claude Code Hooks の許可・遮断・SessionStart 出力を実行検証
