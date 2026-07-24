# Sources

外部資料を、単なる bookmark ではなく、後から根拠を追える形で管理します。

## ファイル

- `registry.json`: 全ソースの機械可読台帳
- `INDEX.md`: registry から生成する一覧
- `official-catalog.json`: 公式repo／YouTubeから発見した全itemとregistryの対応
- `COVERAGE.md`: 発見・取得・個別登録・reviewの件数
- `official-reference-leads.json`: 公式Docsが参照する外部URLの発見台帳
- `REFERENCE_LEADS.md`: Libraryと外部参照先を読むための一覧
- `cards/`: 複数回使う重要資料の要約と検証メモ

```bash
npm run sources:check
npm run sources:index
npm run sources:catalog
npm run sources:leads
```

`registry.json` は引用可能なSource IDの正本です。`official-catalog.json` は網羅性を確認するための棚卸しであり、別のSource台帳ではありません。Catalog上の未登録itemは、collection Source IDとsnapshot pathで原文へ戻れます。Claimとして使う段階で個別Source IDへ昇格します。

## status

| status                  | 意味                                         | 原稿の根拠に使えるか     |
| ----------------------- | -------------------------------------------- | ------------------------ |
| `indexed`               | URL と metadata だけ登録                     | 原則まだ使わない         |
| `metadata-needs-review` | タイトル・公開日・動画 chapter 等が未確認    | 使わない                 |
| `reviewed`              | 原典を開き、内容と metadata を確認           | claim fit を確認して使う |
| `stale`                 | 古い、または current behavior の根拠に不向き | 歴史・比較用途のみ       |

`reviewed` でも、その資料があらゆる主張を支えるわけではありません。実際の文章と source-to-claim fit を監査します。

## authority

- `primary`: 製品の公式資料、一次研究、公式 repository
- `secondary`: 実務ブログ、解説記事

Langfuse の current UI/API/SDK は公式資料を優先します。実務ブログは、実装判断・失敗事例・日本の利用文脈を補うために使います。

## Source card の最小条件

- source ID、URL、取得・確認日
- 30秒要約
- その資料が答える問い
- 重要な主張と境界
- 変更されやすい点
- 実践・章への適用
- 未解決の問い

Source cardは全文を保管する場所ではありません。原文、字幕、抽出、全文の作業訳を保持する場合は `materials/<SOURCE_ID>/` を使い、manifestで保存範囲と派生元を管理します。

## 追加

手動:

```bash
npm run sources:add -- \
  --id LF-EXAMPLE-001 \
  --title "Example" \
  --url https://example.com \
  --kind official-doc \
  --publisher Example \
  --language en \
  --authority primary \
  --topics scores,evaluation
```

この command は `indexed` の registry entry、未レビューcard、`capture_status: planned` のSource material manifestを作ります。原典を読んだ後、cardを適切なcategoryへ移し、artifactの保存範囲を決め、`status` と `last_verified_at` を更新します。

Claude Code では `/ingest-source <URL>` を使えます。
