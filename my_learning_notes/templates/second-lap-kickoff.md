# 【テンプレ】二周目章kickoff — `cc_prompts/YYYY-MM-DD-second-lap-chNN.md` として保存

> **【2026-08-10 改訂・重要】** 章契約（AUTHORING §0・ADR-0012）の制定により、本テンプレの前提（draft 通読・クリーンルーム読者テスト・FB台帳）は **ch06 以降には適用しない**。ch06 以降の kickoff は **`cc_prompts/2026-08-10-second-lap-ch06.md` を原型**に、契約ベース（draft は採石場・契約テンプレで前向きに書く・章順=ADR-0013）で生成する。本テンプレは ch01〜05 の歴史記録として残す。契約ベースの原型をテンプレ化し直すかは ch07 kickoff 生成時に判断。

<!-- このテンプレの使い方: 前章の二周目セッションの出口で、AI が次章のぶんを生成する。
     {NN}=章番号 / {slug}=章ファイル名。埋める材料は下の「材料の取り出し先」を見る。
     生成したら CONTEXT の二周目トラッカーの該当行に kickoff パスを書く。 -->

# ch{NN} 二周目キックオフ — 本文読者テスト（クリーンルーム）

作成 YYYY-MM-DD。背景の正本は `my_learning_notes/CONTEXT.md`「二周目」節・`AUTHORING.md` §5/§6.6/§7・ADR-0009〜0011。

## セッションの前提（開始時に確認）

- **フォルダを2つ接続**: 執筆リポ `langfuse-evaluation-learning-kit` と実装リポ `langfuse-learning-kit-eval-lab`
- 入力（読者テスト対象）: `books/langfuse-evaluation-notes-draft/{NN}-{slug}.md`（draft・凍結）
- 出力: `books/langfuse-evaluation-notes/{NN}-{slug}.md`（本稿）
- プレビュー: `npm run zenn:preview`（著者のターミナル。draft と本稿が並ぶ）
- **操作・実行はすべて eval-lab リポジトリで**（ADR-0009）。この章の操作は eval-lab README の段{X}に対応
- 前章までで揃っているはずの状態: {前章の出口で書き足す。例: v4 稼働・E4B 切替済み・hosted prompts 登録済み}

## 章固有ミッション

{前章の出口で書き足す。既定の種は以下の表}

| 章 | 固有ミッション（2026-08-02 時点の種。生成時に最新化する） |
|---|---|
| 02 | 操作なし。R-07 章番号検算・①〜⑦番号語彙の除去・旧構成残りの一掃が主 |
| 04 | R-14「素の使い方」型で Queue/Score Config 節を点検。human_grade 運用。v4 UI で経路再確認 |
| 05 | draft は rough-draft v2 済み（FB-1〜17 反映）。本稿化＋スクショ残（FB 末尾一覧）＋新モデル×v4 での再実測 |
| 06 | ch05 のルーブリック改訂パート編入（FB-10）。R-14 型を最初から。Dataset Run 比較画面のスクショ（山場） |
| 07 | **v4 で trace-level evaluator 停止**の影響検証が最優先。judge の校正を新モデルで再実施。So What・journal は一周目から未 |
| 08 | **一周目は 2026-08-02 に完走済み**（draft 本文・実測104件=`runs/2026-08-01-ch08-monitoring.md`・AI査読済）。二周目=読者テスト＋新モデル×v4 で `lab:traffic` 再送（**タイムアウトは新モデルの p90 で再設計・空ルーブリック応答を確認**——シグナルがモデル依存の可能性）。スクショ手順・journal の問い・未決は `handoffs/2026-08-02-ch08-session.md` が正本。種明かし（runs §9・fixtures）は読者テスト前に開かない |

## ステップ0（環境に変更がある場合のみ）

{例: モデル切替=ch01 で実施済み / v4 導入=ch03 で実施済み。この章で新たに要る環境があればここに}

## 目的

著者が `runs/` を開かず、**draft 本文だけを頼りに同じ操作・同じ結果を再現できるか**をテストし、発見を反映した**本稿 ch{NN} を書き起こす**。

## 役割分担・ルール（全章共通。詳細は CONTEXT「二周目」節）

- 著者: プレビューで draft を読み、本文の手順どおりに操作。詰まりは即口に出す。山場のスクショ担当
- AI: FB を本稿へ反映（draft は編集しない）。6点セット・R-14「素の使い方」・R-03 初出定義・R-10 実測表ヘッダを最初から。labs 修正は eval-lab 側。`runs/` の先回り参照はしない
- 書く量は R-12（読者が詰まるか）。環境の失敗は eval-lab ドキュメントへ（ハッピーパス方針）

## ch{NN} の既知の穴（AI 用の答え合わせリスト——**著者はテスト前に読まない**）

<!-- 生成時に埋める。材料の取り出し先:
     1. REVISIONS.md の「章ごと」該当節
     2. npm run revisions:list -- --chapter {NN}（本文マーカー）
     3. 前章セッションで見つかった章またぎの問題
     4. CONTEXT の持ち越し事項（該当するもの）
     5. my_learning_notes/handoffs/ の該当章 handoff（あれば。例: ch08=2026-08-02-ch08-session.md） -->

## 出口（この順で閉じる）

1. 6点セットが本稿で埋まったか判定（操作のない章は R-12・分量の見張りで判定）
2. **クローズ判定**: 著者が本稿だけで再現できたか（AUTHORING §5 本文読者テスト）
3. スクショ確定版を `/images/ch{NN}/` へ（素材は `my_learning_notes/assets/ch{NN}/`）
4. 著者が journal 3行（AI は書かない）
5. `CONTEXT.md` 二周目トラッカー1行更新・REVISIONS 消化項目に「済（本稿反映）」・履歴1行
6. labs を触った場合: eval-lab `.authoring/HANDOFF.md` に記録し、両リポ diff クリーン確認
7. **次章の kickoff をこのテンプレから生成して `cc_prompts/` へ置く**（「前章までで揃っている状態」「章固有ミッション」「既知の穴」を今日の発見で埋める）。無い章に当たったら二周目は止まる——ここを飛ばさない
