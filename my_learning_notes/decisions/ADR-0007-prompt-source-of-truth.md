# ADR-0007: 採点プロンプトの正本は hosted（Langfuse）、ルーブリックの正本はデータセット

- 状態: **accepted**（2026-07-30 著者決定。Cowork セッションで起草、判断は著者）
- 関連: 05章（Prompt管理）/ `runs/2026-07-30-ch05-prompt-management.md` / ADR-0006（三世代）/ 06章の dataset version 規律
- 前提の版: 自前ホスト Langfuse v3.224.1 OSS で実測。バージョンが違えば挙動は変わりうる

## 問い

この章で「指示文」と呼んでいたものは2種類ある——**採点プロンプト**（採点の作法。`prompts/grading/vNNN.md`）と**ルーブリック**（物差しそのもの。データセット各行の `input.rubric`）。それぞれの正本（source of truth）をどこに置くか。「両方に置く」は必ずズレるため選ばない（journey の前提）。

## 決定1: 採点プロンプトの正本は hosted（Langfuse Prompt Management）

実行は label（`production`）経由の実行時取得。git の `prompts/grading/vNNN.md` は**正本ではなく「登録用ソース + レビュー用ミラー」**へ格下げする。

### 根拠（05章の実測）

1. **`observationPromptName` / `observationPromptVersion` が score の集計次元として機能した** `[MEASURED]`。hosted 経由の run だけが Metrics API で「版ごとのスコア」に割れ、local 正本のまま送った score は null 行に沈む。この章の中心の問い（どの版がどの結果を出したか）に、hosted にした瞬間だけ道具が答える
2. **ロールバックが label 付け替え1操作・約 40ms** `[MEASURED]`。local 正本ではコード変更＋再デプロイに相当する操作が、版の実体に触れない1操作になる
3. **レイテンシは実測 34〜39ms（ローカルホスト）+ SDK キャッシュ** `[MEASURED]`。実行時取得のコストは無視できる

### 欠点と、その埋め方（運用ルール）

hosted の欠点「コードレビューの外に出る」は消えない。次のルールで埋める:

- **登録は `labs/grading-assistant/src/register-prompts.mjs` 経由のみ。** UI からの直接編集・直接作成はしない。したがって新版は必ず git の `vNNN.md`（+ CHANGELOG + レビュー）を先に通る
- 同スクリプトは登録時と `--status` で **hosted と git の本文一致を突き合わせる**。不一致はドリフトの検出であり、git 側を直して再登録するのではなく「どちらが正しいか」を調べる事故として扱う（正本は hosted なので、無断で hosted を上書きしない）
- `registry.json` の `langfuse_version` / `labels` は**手書きせず**、スクリプトが実測値で同期する
- label 運用の最小ルール: `production` = 実行が拾う唯一の label / `latest` は Langfuse が自動管理するため**運用に使わない**（新版登録で黙って移動する挙動を実測済み）

## 決定2: ルーブリックの正本はデータセット（`input.rubric`）。プロンプトに埋め込まない

- ルーブリックは**ケースごとの物差し**であり、全ケース共通の採点の作法（プロンプト）とは置き場も版の上がり方も違う
- 版の上がり方: ルーブリック改訂 = **`rubric_version` を上げ、dataset version も上げる**（06章の禁止事項「評価基準を変えたのに dataset version を据え置く」に従う。05章で v0.1 → v0.2 → v0.3 を実演）
- プロンプトには `{{rubric_json}}` で実行時に流し込む現行設計を維持する。プロンプトへ埋め込むと、ルーブリック改訂のたびにプロンプト版が上がり、**2種類の変更が1つの版番号に混ざって「どちらを変えたのか」が追えなくなる**（この章が直しに来た問題の再生産）

## 帰結

- 05章時点の対応: hosted version 1〜4 = `v001.md`〜`v004.md`（本文一致を確認済み）。`production` は version 4
- **モデルパラメータの再現条件は未解決のまま残る**: Prompt の `config` に model / temperature / max_tokens を載せられることは実測したが、**効かせるのは実行側の責務**で、現行の実行側は `.env` を読む。config を読ませるかは07章（Judge のプロンプト管理）とあわせて再訪する `[TODO-VERIFY]`
- 層2（Judge）のプロンプトが07章でこの同じ仕組みに入る。Judge を更新したら過去のスコアと比較できなくなる問題はここでは扱わない（07章）
- ClickHouse 事故（2026-07-29）の教訓により、**hosted は「唯一のコピー」ではなく「正本」**である——実測記録（runs/）とレポート（reports/）の冗長化は従来どおり維持する

## 却下した選択肢

- **local(git) 正本 + 一方向同期**: コードレビューを通る利点は運用ルール（登録スクリプト経由のみ）で回収できる一方、「版ごとのスコアが割れる」利点は hosted 経由の実行でしか得られず、正本を local と呼び続ける実益が残らなかった
- **両方に置く**: 必ずズレる。今回の実測でも、hosted 化前の run（run-0 / run-1）の score は永遠に「どの版か分からない側」に残った
