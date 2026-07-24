# 読み方: 公式を片っ端から読まないための経路

公式ドキュメントは辞書として強い一方、最初から順番に精読すると負荷が高く、今の疑問と関係のない仕様まで抱え込みます。このリポジトリでは、**問い → brief → 必要な原典 → 実践**の順で読みます。

## 1トピックの標準サイクル

```text
questions.md を5分で読む
  ↓
brief.md を15分で読む
  ↓
source-map から根幹の公式資料を1〜3本だけ開く
  ↓
YouTube/Cookbookで操作イメージを補う
  ↓
lab-planを実行する
  ↓
資料を閉じ、自分の言葉で learning log を書く
  ↓
説明できない箇所だけ原典へ戻る
```

## 7章の最短経路

### 1. 評価が必要な理由

- `LF-EVAL-001`
- `LF-EVAL-002`
- `LF-BLOG-001`
- 実践: keyword baseline の失敗を見る

### 2. Langfuse の全体像

- `LF-DOC-001`
- `LF-OBS-001`
- `LF-PROMPT-001`
- `LF-EVAL-001`
- 動画候補: `LF-YT-002`

### 3. Trace

- `LF-OBS-002`
- `LF-OBS-003`
- 実践: 一件の採点を Trace、処理を Observation に分ける

### 4. Scores

- `LF-SCORE-001`
- `LF-SCORE-002`
- `LF-EVAL-006`
- 分析を行う段階で `LF-SCORE-003`

### 5. 人間評価

- `LF-EVAL-005`
- `LF-SCORE-001`
- 実践: `datasets/annotations/round-001/` の不一致を読む

### 6. LLM-as-a-Judge

- `LF-EVAL-003`
- `PAPER-JUDGE-001`
- `PAPER-JUDGE-002`
- `PAPER-JUDGE-003`
- 動画候補: `LF-YT-003`

### 7. Dataset と Experiment

- `LF-DATA-001`
- `LF-EXP-001`
- `LF-EXP-002`
- UI を使うとき `LF-EXP-003`
- 実践: local regression set と baseline

## 原典を必ず開く箇所

- package 名、API、parameter
- UI の具体的な操作
- 対応する Score type / target
- plan / limit / beta / unsupported feature
- Dataset / Experiment の生成物の違い
- 研究論文の数値・実験条件

## AI 要約だけで進めてよい箇所

「進めてよい」というより、最初の地図にだけ使います。

- 用語の暫定整理
- 複数資料から調査質問を作る
- source card の型へ情報を移す
- 自分の理解の穴を探す

公開する断定、動くコード、料金・制約には原典確認が必要です。
