# Prompts

このディレクトリは、採点アプリと評価器の Prompt を、実験可能な単位で管理するためのローカル正本です。

最初から Langfuse Prompt Management と完全同期しません。学習初期は、Git 上で差分・レビュー・記事との対応を確認しやすい形を優先します。運用が固まったら Langfuse 側へ登録し、label や version を使って環境ごとに切り替えます。

## 構成

```text
prompts/
├── registry.json
├── grading/
│   ├── v001.md
│   ├── v002.md
│   └── CHANGELOG.md
└── judge/
    ├── v001.md
    └── CHANGELOG.md
```

## Prompt ファイルの約束

各 Prompt は YAML frontmatter と本文を持ちます。

```markdown
---
id: grading-v001
name: it-training-grader
kind: chat
status: baseline
variables: [question, rubric_json, answer]
output_schema: grading-result-v1
---
```

本文の `{{variable}}` はテンプレート変数です。どのテンプレートエンジンへも固定していないため、アプリ側で置換ルールを明示してください。

## Version の使い分け

- `v001`: 最初に比較対象として固定する baseline
- `v002`: 仮説を一つ反映した候補
- Langfuse の numeric version: Langfuse 上で保存された履歴
- label: `development`、`staging`、`production` など可変の参照先

ローカルの `v002` と Langfuse の「version 2」が常に同じとは限りません。同期時は `registry.json` または実験レポートへ対応を記録します。

## 変更時のルール

1. 何を改善したいのか仮説を書く
2. 可能なら一度に一つの主要変更だけを入れる
3. Prompt ID、dataset version、model、evaluator version を実験定義へ記録する
4. 期待した指標だけでなく、コスト・長さ・危険ケースも確認する
5. 採用・不採用の理由を `reports/decisions/` へ残す

## 秘密情報

Prompt に API キー、実在人物の個人情報、社内 URL、機密の模範回答を直接埋め込まないでください。入力データと同じく、公開用は合成例を使います。
