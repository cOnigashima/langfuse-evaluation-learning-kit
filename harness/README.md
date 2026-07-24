# Claude / AI Work Harness

この harness は、AI に「いい感じにやって」と依頼して終わるのではなく、反復可能な作業シナリオと評価基準を与えるためのものです。

LLM 自体の品質ベンチマークではありません。次を揃える軽量な運用ハーネスです。

- どの Skill を、どんな入力で使うか
- 何を作るべきか
- どのファイルを変更してはいけないか
- 何をもって良い成果物とするか
- 人間が最終確認すべき項目
- 原文から原稿まで provenance が途切れていないか

## 構成

```text
harness/
├── scenarios/    # タスク入力と期待成果物
├── rubrics/      # 成果物の評価軸
├── prompts/      # 手動実行用の共通プロンプト
└── fixtures/     # 有効・無効な例
```

ハーネスが扱う流れ:

```text
registry
  → Source ID / material / manifest
  → Claim / Concept / Relation
  → Context Pack
  → topic / experiment
  → chapter
  → evidence and publication audit
```

## 使い方

### 1. シナリオを表示する

```bash
node scripts/render-harness-scenario.mjs source-ingestion
```

表示された内容を Claude Code へ渡すか、対応する Skill を直接呼びます。

```text
/ingest-source https://langfuse.com/docs/evaluation/scores/score-analytics
```

### 2. 構造チェック

```bash
npm run harness:check
```

これは JSON と参照関係だけを検証します。内容の忠実性は、人間または `evidence-auditor` が原典と照合します。

### 3. ルーブリックでレビューする

100点を競うのではなく、重大な失敗を先に見ます。

- 原典にない主張の捏造
- 「実際に試した」の捏造
- 権利根拠が未確認なartifactの公開領域への配置
- 翻訳・抽出の `derived_from` 欠落
- Context Packから既知の反証や不確実性を落とす
- Source materialの全文や作業訳を公開原稿へ無言で移す
- 実データ・秘密情報の混入
- Dataset ラベルの無言変更
- 章を一般論で埋め、操作・結果・判断がない

## 人間を外さない

AI が Source cardやmaterial manifestを作っても、`status: reviewed` や公開可能性を自動確定しません。AI が Experiment report をまとめても、採否判断は著者が行います。harness は判断を自動化するのではなく、判断材料の欠落を減らすために使います。
