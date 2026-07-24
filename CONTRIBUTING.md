# Contributing

このリポジトリは当面、著者自身の学習・執筆用です。外部からの提案を受ける場合も、次の原則を守ります。

## 変更の種類

- `research`: ソース追加、要約、事実確認
- `lab`: コード、データセット、実験
- `writing`: Zenn 原稿、文体、図表
- `tooling`: スクリプト、Claude Code 設定、CI

## Pull Request の最低条件

1. 変更理由が書かれている
2. 外部事実には `source_id` または一次ソース URL がある
3. 外部artifactの保存範囲、権利確認、派生元がSource material manifestと一致している
4. データに実在人物・会社・顧客の機密情報がない
5. `npm run check:base` が通る
6. 実験結果を変更した場合、仮説と判断が `reports/` に残る

## Source card の追加

1. `research/sources/registry.json` に一意な ID を追加
2. 重要資料なら `research/sources/cards/` にカードを作成
3. `npm run sources:check`
4. `npm run sources:index`

原文、字幕、抽出、翻訳も保存する場合は、`research/sources/materials/<SOURCE_ID>/manifest.json` を追加し、`npm run materials:check` を実行します。公開artifactは権利状態と判断根拠が未確認のまま追加しません。

## Dataset の変更

既存ラベルを静かに上書きしないでください。ルーブリック、アノテーション、裁定のどれが変わったかを記録し、必要に応じて新しいバージョンを作ります。
