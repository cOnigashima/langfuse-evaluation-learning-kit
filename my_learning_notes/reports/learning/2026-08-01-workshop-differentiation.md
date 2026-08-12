# Workshop との差別化メモ — 「一つの題材」説の検証と、差別化の再定義

作成 2026-08-01（Cowork セッション）。発端は著者の問い「公式 Workshop を見れば済むのでは？ 何が差別化なのか」。

## 0. 先に結論

1. **「Workshop は機能ごとに題材が切り替わる」は誤りだった。** Workshop は Dad IT Support Agent という一つの TypeScript アプリを 9 ステップ通しで使う `[SOURCE: LF-WORKSHOP-002]`。題材の一貫性は本書の差別化に**ならない**
2. しかもこの事実は `research/sources/cards/official/lf-workshop-002.md`（2026-07-24 reviewed）に**既に記録されていた**。資料は集まっていたが、活かされていなかった——本文と同じ症状が research にも出ている
3. 差別化は「題材」ではなく**「層」と「並び」**にある（§3）

## 1. Workshop が実際にやっていること（2026-08-01 live ページで再確認）

- 構成: Steps 00–08 の 9 章。00 Setup / 01 Base App / 02 Tracing / 03 Prompt Management / 04 Monitoring / 05 Dataset / 06 Experiments / 07 Evaluation / 08 Wrap-up `[SOURCE: LF-WORKSHOP-002]`
- 題材: Dad IT Support Agent（OpenAI tool-calling loop、ローカルツール2つ）。**checkpoint ブランチ**で章ごとに合流でき、常に動く状態から始まる `[SOURCE: LF-WORKSHOP-002 / LF-GH-004]`
- 並び: 「the AI engineering loop」を明示した**ループ順（機能順）**。各レッスン冒頭に問題文の1段落はある（04 は「本番では trace が大量に出る。面白いのは逸脱だ」で始まる）が、**章の並びを痛みが駆動してはいない** `[SOURCE: LF-WORKSHOP-003]` `[INFERENCE]`
- 04 Monitoring の中身: LLM Connection を登録 → **公開テンプレートから evaluator を2つ有効化**（out-of-scope 検出・user disagreement）→ 3 発試して score でソート。**人間のアノテーションは登場しない。Judge の校正も登場しない** `[SOURCE: LF-WORKSHOP-003]`

## 2. Workshop が扱わないもの（本書の章に対応させる）

| 本書 | Workshop での扱い |
|---|---|
| 04 人間評価と Score（参照点は合意して作る） | 入口ページ・04 レッスンに人間アノテーション/Annotation Queue は現れない `[SOURCE: LF-WORKSHOP-002/003]` `[TODO-VERIFY: 全9レッスン精読での網羅確認は未]` |
| 07 Judge（信じる前に校正） | テンプレの Judge を**有効化して信頼する**ところで終わる `[SOURCE: LF-WORKSHOP-003]` |
| 01 なぜ評価（平均が隠す失敗の種類） | 対応レッスンなし。ループを回す動機は所与 `[INFERENCE]` |

## 3. 差別化の再定義 `[OPINION]`

- **層の差**: Workshop は「ループを一周**回せる**ようになる」教材。本書は「ループの各歯車を**疑い**、人間の参照点（層3）を作る」教材。Workshop が Judge を信じて終わる地点が、本書 07 の出発点（校正）である。入れ子の三層（層1 採点 LLM / 層2 Judge / 層3 人間の参照点)のうち、Workshop が教えるのは層1〜2 の配線まで
- **並びの差**: ループ順 vs 問題発生順。02 章の宣言「公式の並び順では進まない」に、これで具体的な根拠が付いた
- **言語の差**: 日本語（従属的だが実在する）
- 土俵はむしろ近い（IT サポート題材・小さな TS アプリ・一周する構成）。**近いからこそ層の差だけが差別化**であり、hands-on が壊れていれば劣化版になる

## 4. Workshop から盗むべきパターン `[OPINION]`

1. **checkpoint ブランチ**: 章ごとに「ここから合流できる」ブランチを eval-lab に切る。R-06（前章を全部覚えている前提）と ADR-0008（読者リポ）の両方に効く
2. **verification を必ず置く**: 各レッスンが「変更 → Langfuse 設定 → 確認」で閉じる。AUTHORING §6.6 の6点セット (5) 判定と同型——公式も同じ結論に達している
3. **ハッピーパス運用**: checkpoint のおかげで読者は常にハッピーパス。本書も、**環境の失敗（ClickHouse 500 等）は読者に踏ませず setup ドキュメントで予防**し、**題材の中に設計された失敗（捏造・空回答満点）だけを読者に目撃させる**、という線引きにする

## 5. 原典

- LF-WORKSHOP-002: https://langfuse.com/workshop（再確認 2026-08-01）
- LF-WORKSHOP-003: https://langfuse.com/workshop/learner/04-monitoring（取得 2026-08-01・新規登録）
- LF-GH-004: https://github.com/langfuse/langfuse-workshop
- 既存カード: `research/sources/cards/official/lf-workshop-002.md`
