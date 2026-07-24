# Repository Map

## このリポジトリが作るもの

```text
外部ソース
  ├─ 公式 Docs / SDK / GitHub
  ├─ 公式 YouTube / Academy / Cookbook
  ├─ 原論文
  └─ 実践ブログ
        ↓
research/sources/registry.json + source cards
        ↓
research/sources/materials/<SOURCE_ID>/
  manifest / public / private
        ↓
research/ontology/
  Claims / Concepts / Relations
        ↓
research/contexts/
  article-specific Context Packs
        ↓
research/topics/<topic>/
  questions / brief / source-map / lab-plan
        ↓
ローカルまたは Langfuse 上の実践
  datasets / prompts / labs / experiments
        ↓
reports/
  learning / experiments / decisions / reviews
        ↓
books/ と articles/ の Zenn 原稿
        ↓
manuscript/ で問題駆動・ストーリー駆動へ再編集
```

## 情報のライフサイクル

### ソース

```text
発見
  ↓ registry status=indexed
原典確認
  ↓ source card + status=reviewed
取得・保存範囲を決定
  ↓ Source ID directory + manifest + materials
主張と概念へ分解
  ↓ knowledge Claim / Concept / Relation
論点へ割り当て
  ↓ topic source-map
記事の問いへ選択
  ↓ Context Pack
原稿で利用
  ↓ source ID / URL / 確認日を保持
公開前
  ↓ current behavior と claim fit を再監査
```

全文、字幕、抽出、翻訳を保持できます。ただし、公開可能と確認したartifactはSource ID配下の `public/`、ローカル限定は `private/`、本文を保持しない場合はmanifestのみとします。

### Dataset

```text
raw → candidates → annotations → adjudicated
                                  ├─ regression
                                  └─ holdout
```

`adjudicated` は「特定のルーブリックと裁定手順に基づく参照結果」です。永久に正しいという意味の Golden set ではありません。

### Prompt

```text
prompts/<purpose>/vNNN.md
  + prompts/<purpose>/CHANGELOG.md
  + prompts/registry.json
        ↓
local experiment
        ↓
Langfuse Prompt Managementへ同期（後続段階）
        ↓
label / production rollout / rollback
```

ローカルとLangfuseのどちらを正本にするかは、双方向同期を作る前にADRで決めます。

### Experiment

```text
experiments/definitions/<id>.json
        ↓ 実行
reports/experiments/<id>.md
        ↓ 判断
reports/decisions/<date>-<decision>.md
        ↓ 原稿へ反映
books/.../<chapter>.md
```

測定結果と著者の判断を同じファイルへ混ぜきらず、再現条件を残します。

## ディレクトリ別の変更ルール

| Path | 主な変更者 | 原則 |
|---|---|---|
| `books/`, `articles/` | 著者 | 公開可能な文章だけ |
| `research/sources/registry.json` | 著者 / source skill | URL・状態・確認日を機械可読に保つ |
| `research/sources/cards/` | 著者 / source skill | 自分の要約。全文翻訳を避ける |
| `research/topics/` | 著者 | 問いと未解決事項を先に置く |
| `research/sources/materials/<SOURCE_ID>/` | 著者 / source skill | 原文、字幕、翻訳と由来・公開範囲 |
| `research/ontology/` | 著者 / research skill | Claim、Concept、Relationと根拠 |
| `research/contexts/definitions/` | 著者 | 記事の問いに必要な入力を明示的に選択 |
| `datasets/` | 著者 / lab | 合成データのみ。ラベル変更に理由を残す |
| `prompts/` | 著者 / lab | versionと変更理由を残す |
| `labs/` | 著者 / lab-verifier | 小さく再現可能にする |
| `reports/` | 実行者 | 実測していない数値を書かない |
| `authoring/` | 著者 | 文体より判断・証拠・読者価値を管理 |
| `manuscript/` | 将来の著者・編集 | Zennをそのままコピーせず再構成 |
| `.claude/` | 著者 | trust前に必ずレビューする |
| `harness/` | 著者 / reviewer | AI出力の完成度ではなく根拠と再現性を評価 |

## 現在動く範囲

APIキー・追加packageなしで、次が動きます。

```bash
npm run check:base
npm run sources:index
npm run topic:packet -- scores
npm run context:build -- scores-foundation
npm run lab:local
npm run harness:scenario -- source-ingestion
```

依存関係導入後に、Zenn preview、TypeScript typecheck、Vitest、Langfuse Experiment Runnerを使えます。

## 拡張ポイント

- `research/topics/`: Score Analytics、Prompt Management、Code Evaluatorsなどを追加
- `research/sources/materials/`: YouTube字幕、公式Docs snapshot、論文本文、作業訳をSource IDごとに追加
- `research/ontology/`: 反証、version差、記事を横断するConceptを追加
- `research/contexts/`: 記事や章ごとのContext Pack定義を追加
- `datasets/`: 誤字、長文、コード混在、多言語、採点不能を追加
- `labs/`: 実LLM task、Judge、Prompt取得、Dataset同期を追加
- `harness/scenarios/`: source取り込み、章査読、実験記録の回帰ケースを追加
- `manuscript/`: 商業書の企画、サンプル章、章間ストーリーを追加
