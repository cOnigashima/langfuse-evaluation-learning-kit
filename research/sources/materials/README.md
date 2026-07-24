# Source materials

`research/sources/materials/` は、外部資料の取得物と派生物を `source_id` ごとに扱う場所です。Source card の代替ではなく、その根拠を保持します。

## 構成

```text
research/sources/materials/
├── <SOURCE_ID>/
│   ├── manifest.json # 取得・権利・artifact台帳
│   ├── public/       # Git管理可能と確認した原文・字幕・翻訳
│   └── private/      # ローカル限定。Git管理外
├── cache/            # 再取得可能な一時物。Git管理外
├── schema/           # manifestのJSON Schema
└── template/         # 新規manifestの雛形
```

## 原則

- 全文を一律禁止しない
- 全文を一律公開もしない
- まず `research/sources/registry.json` の `source_id` を割り当てる
- artifactごとに `public`、`private`、`metadata-only` を決める
- 翻訳・抽出物は `derived_from` で親artifactへ戻れるようにする
- `public` artifactには再配布または翻訳公開の判断根拠を記録する
- `private` artifactをContext Packや公開原稿へ無条件にコピーしない

## Workflow

```text
discover
  → registry entry
  → Source ID directory + manifest
  → capture / transcript / extract
  → translation
  → Claim・Concept・Relation
  → Context Pack
```

構造確認:

```bash
npm run materials:check
```

このチェックは法的判断の代替ではありません。manifestに判断と根拠が記録され、公開範囲とファイル配置が整合しているかを検証します。
