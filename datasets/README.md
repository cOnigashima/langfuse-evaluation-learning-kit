# Datasets

このディレクトリは、架空の「社内 IT 研修の自由記述採点」を題材に、評価データが育つ過程を保存します。

最重要の原則は、最初から **golden dataset と呼ばない**ことです。収集直後の回答、一次アノテーション済みの回答、裁定済みの評価ケース、回帰テスト用ケース、開発者が見ない holdout は、信頼度も用途も異なります。

## データの流れ

```text
raw
  ↓ 個人情報・機密情報を除去し、評価候補を選ぶ
candidates
  ↓ 複数人または複数手法で評価する
annotations
  ↓ 不一致を確認し、ルーブリックも必要なら修正する
adjudicated
  ├─→ regression: 毎回壊していないか確認する公開可能なケース
  └─→ holdout: 開発中に見ない最終確認用。原則として公開しない
```

| ディレクトリ | 意味 | このリポジトリの状態 |
|---|---|---|
| `raw/public/` | 公開可能な未加工素材 | 空 |
| `raw/private/` | 実データなど。Git 管理しない | `.gitignore` 対象 |
| `candidates/` | 評価候補。ラベル未確定 | 合成 12 件 |
| `annotations/` | 評価者ごとの一次判定 | 合成 2 評価者 × 8 件 |
| `adjudicated/` | 不一致を裁定した参照データ | 合成 12 件 |
| `regression/` | 日常の回帰実験で使う代表ケース | 合成 9 件 |
| `holdout/` | 開発中に見ない最終確認用 | 意図的に空 |
| `manifests/` | バージョン、件数、由来 | v0.1 |
| `schema/` | JSON Schema | あり |

## まず動かす

```bash
npm run datasets:check
npm run lab:local
```

依存関係を入れていなくても、上の2つは Node.js 20 以上だけで動きます。

## データ形式

主データは JSON Lines (`.jsonl`) です。1行が1ケースなので、差分確認・ストリーミング処理・部分抽出がしやすくなります。

```json
{
  "id": "it-db-index-002",
  "lifecycle_status": "candidate",
  "input": {
    "question_id": "db-index-purpose",
    "question": "...",
    "answer": "...",
    "rubric": [
      {
        "id": "search-performance",
        "description": "...",
        "points": 3,
        "keywords": ["検索", "走査"]
      }
    ],
    "max_score": 5
  },
  "metadata": {
    "case_type": "partial",
    "rubric_version": "db-index-v1",
    "synthetic": true
  }
}
```

`keywords` は教材用の決定論的 baseline にしか使いません。人間のルーブリックをキーワード照合へ縮退させないでください。

裁定済みデータには `expected_output` と `provenance` が追加されます。ここでの `expected_output` も絶対的真理ではなく、特定バージョンのルーブリックと裁定手順に基づく参照結果です。

## ファイルごとの役割

- `DATASET_CARD.md`: 目的、想定用途、限界、データ倫理
- `annotation-guideline.md`: 評価者向けの判定手順
- `adjudication-guideline.md`: 不一致をどう解消するか
- `splits-and-versioning.md`: regression / holdout / version の運用
- `privacy-and-security.md`: 実データを入れる場合の禁止事項と確認項目
- `schema/training-item.schema.json`: データケースの構造
- `schema/annotation.schema.json`: 一次アノテーションの構造

## Langfuse Dataset との関係

このリポジトリでは、ローカルファイルを編集・レビュー可能な正本として使います。Langfuse に同期する段階では、概ね次の対応にします。

| ローカル | Langfuse Dataset Item |
|---|---|
| `input` | `input` |
| `expected_output` | `expectedOutput` |
| `metadata` と `provenance` の必要部分 | `metadata` |
| `id` | metadata 内の外部 ID。Langfuse 側 ID と混同しない |

同期処理は最初から自動化していません。データ形式と運用が固まる前に双方向同期を作ると、どちらが正本か分からなくなるためです。

## 実データへ置き換える前の条件

1. データ利用目的と保存期間が明確である
2. 個人情報・会社機密・受講者識別子を除去または適切に管理している
3. アノテータへ必要最小限の情報だけを渡す
4. モデル/API 提供者への送信可否を確認している
5. データ削除と訂正の手順がある
6. 回答者の属性を推測する評価を入れていない
7. 公開リポジトリへ原文を誤コミットしない

本リポジトリのデータはすべて著者作成の合成例で、実際の会社・研修・受講者とは無関係です。
