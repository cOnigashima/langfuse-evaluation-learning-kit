# LearningJourney — 9章で評価の循環を一周する（著者用）

読者向けではなく、著者自身の学習設計。1章 = 1〜2晩（30〜90分×1〜2回）を想定。
章の詳細設計は **一章ずつ** 深める。次章の設計は、前章を終えてから Cowork で詰める。

## 章共通のループ（各章この8フェーズで一周する）

```text
1. 課題感   まず触って痛みを見る（資料を読む前に）
2. 知識     その章に必要な知識だけ得る（指定ソースのみ。全部読まない）
3. 操作     Langfuse・ラボを操作する。操作プロンプトは Claude Code に渡す
4. 気づき   journal/ に驚き・失敗・疑問を書く
5. 収集     まず書庫 research/sources/（registry + cards）と research/topics/ の source-map から引く。足りない分だけ Cowork が sweep
6. 執筆     章の原稿を書き、アウトプットとして学習をまとめる（AUTHORING.md の作法で）
7. レビュー  AI に事実・論理・根拠だけを査読させ、自分で直す
8. 深掘り   より良い知識がないか調査（論文・ブログ・公式・YouTube）→ 良いソースは registry.json へ登録（Claude Code の /ingest-source が使える）→ 原稿と CONTEXT.md へ反映
```

章を終えるたびに原稿が1本仕上がる。9章回り切った時点で Zenn 第1版がほぼ揃う。

## セッションの回し方（コンテキスト運用）

- 章ごとに新しいセッションで始める（コンテキストは都度クリア）。
- セッション開始時に読み込むのは **2枚だけ**: `CONTEXT.md`（用語・決定・現在地）と `journeys/chXX.md`（その章の設計）。
- セッション終了時に `CONTEXT.md` の現在地を更新する。
- 参照の仕組みはこれ以上増やさない。実際に困ってから足す（ADR-0004 の精神）。

## 9章の学習マップ（概要）

| 章 | 課題感（入口の痛み） | 主な操作 | Langfuse 初登場 |
|---|---|---|---|
| 01 なぜ評価 | 動いてるっぽい採点器が、危険な回答に満点を出す | `npm run lab:local`、失敗2ケースを読む | （なし） |
| 02 全体像+Loop | 道具が多すぎて地図がない | Trace を1本送って UI で見る | Trace（疎通） |
| 03 Trace | 採点の中身がブラックボックス | 採点を実LLM化(A-2)し9件を送信 | Observation / Generation |
| 04 Scores | 見えたが、良し悪しを記録できない | 評価結果を Score として送信 | Score / Score Config |
| 05 Monitoring | 1回は分かった。変化に気づけるか | 複数 run を送りダッシュボード作成 | Dashboard |
| 06 人間評価 | そもそも参照点（人間の点）は正しいのか | round-001 を Annotation Queue で再現、不一致1件を裁定 | Annotation Queue |
| 07 Judge | 人間は遅い。LLM に評価を任せられるか | Judge を1本書き人間ラベルと突合 | LLM-as-a-Judge |
| 08 Prompt管理 | どのプロンプトがどの結果を出したか追えない | v001〜003 登録、label 切替、正本 ADR | Prompt Management |
| 09 Dataset & Experiment | 「変更で良くなった」と言い切れない | regression 9件を hosted 化し baseline vs LLM を比較 | Dataset / Experiment |

09 を終えたら: ループ一周完了。章構成（9章仮説）と題材を再判定し、原稿の本執筆へ。

## 決定済みの方針（詳細は my_learning_notes/decisions/ と ADR-0004）

- **A-2**: 03章で採点アプリ本体を実LLM化。キーワード採点は削除せず「安価な自動評価の失敗例」= baseline として残す。
- **CI/CD はやらない**（商業書フェーズの backlog へ）。
- 章構成は9章。ただしループ一周を終えるまで**仮説**扱い。
- 役割分担: Cowork = 設計・議論・文書 / Claude Code = 実装・実行 / このリポジトリ = 着地点。
