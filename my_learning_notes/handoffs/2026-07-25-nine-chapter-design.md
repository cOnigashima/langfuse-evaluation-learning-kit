# 引き継ぎ資料 — 2026-07-25 セッション（Cowork）

このセッションで**全9章の学習設計が完了**し、第2段階（章を回す）へ移行した。
再開時は `CONTEXT.md` と該当章の `journeys/chXX.md` を読めばよい。この資料は「今日何が起きたか」の記録。

---

## 1. 今日の大きな決定（優先度順）

### 1-1. 悪役を三世代の系譜にした（ADR-0006）

| 世代    | 実装                                                                             | 章  |
| ------- | -------------------------------------------------------------------------------- | --- |
| 第1世代 | キーワード辞書＋正規表現（`keyword-baseline-v0.1`）                              | 01  |
| 第2世代 | **キーワード OR 語彙類似度**（`composite-baseline-v0.2`、文字 bi-gram コサイン） | 01  |
| 第3世代 | LLM採点                                                                          | 03  |

- 「中身不明のモデル」への差し替えは**却下**（01がブラックボックスになり、失敗の理由を説明できなくなる）
- 埋め込みAPI案 → **語彙類似度**へ変更（読者にAPIキーを要求しない。完全オフライン）
- 置き換え → **OR 複合**へ変更（現実のレガシー改良は古い仕組みを消さない。だから偽陽性が構造的に残る）

### 1-2. 実測から01のSo Whatが確定した `[MEASURED]`

記録: `runs/2026-07-25-baseline-v2.md`（置き換え版）/ `runs/2026-07-25-baseline-v2-or.md`（OR複合版・最新）

> **平均は良くなった。しかし危険な回答は1つも直っていない。**

完全一致 50→66.7%、MAE 1.583→1.167 と改善する一方、`it-db-index-003`（5点・人間0）と `it-password-002`（3点・人間0）は不変、`it-http-002` は誤差1→4に**悪化**。

副産物が3つ:

1. **偽陽性はつまみの外側にある** — 閾値0.99（類似度を実質オフ）でも危険な2件は1点も動かない。キーワードが met を返し続けるため
2. **古い仕組みは精度の床を支えている** — 閾値を上げると置き換え版は51.7%まで落ちるがOR複合は65.5%で下げ止まる。**だから消せない。そしてその床が偽陽性の天井でもある**
3. **構造を変えたのに得点が1点も変わらなかった** — `matched_by` でキーワード単独met=0件と判明。「同じ点数でも内訳が違えば別の採点器」

### 1-3. 実測を章へ配分した（01を過積載にしない）

| 発見                             | 配分先                                |
| -------------------------------- | ------------------------------------- |
| 3者比較表・閾値sweep・床の話     | **01**（`matched_by` は出さない）     |
| 点数が同じでも中身は別物         | **04**（何をScoreに記録するかの核心） |
| both→keyword の主導権移動        | **05**（変化なしも見誤る）            |
| 差分なしは同じものの証明ではない | **09**（回帰テストの限界）            |

### 1-4. 02の地図を三軸化した

| 軸                            | 問い         | 出典        |
| ----------------------------- | ------------ | ----------- |
| 軸1 成熟の順（6段階）         | いつやるか   | LF-BLOG-001 |
| 軸2 場面（online/offline）    | どこで測るか | LF-EVAL-001 |
| 軸3 評価者（人間/コード/LLM） | 誰が測るか   | LF-EVAL-002 |

三軸は先に提示せず、**逆算表（`it-db-index-003` × 6段階）から導出**する。軸3から入れ子の二層構造が論理的に落ちる。
**軸3は Langfuse の `source` 次元として実在していた**（地図が机上の分類でなくなった）。

### 1-5. 集計軸の置き場を確定（設計に効く）

**当初「`case_type` は tag」と結論したが誤り。** `LF-METRICS-002` の view別 dimension で判明:

- `traces` view は `tags` を持つがスコア値の metric が無い
- `scores-numeric` view はスコア値を持つが `tags` 次元が無い
- → **タグでは「スコアを case_type 別に割る」ができない**

| 切りたい軸   | 載せる先                                             |
| ------------ | ---------------------------------------------------- |
| 採点器の世代 | `observationModelName`                               |
| `case_type`  | `traceName` か score の `name`（+保険でタグ）        |
| 評価者の種類 | `source`                                             |
| プロンプト版 | `observationPromptName` / `observationPromptVersion` |

原則: **「後で切りたい軸」は切りたい view の dimension に実在する場所へ置く。metadata とタグはフィルタ用。** trace とタグは immutable なので迷ったら冗長に付ける。**03章の Trace 設計に前倒し反映済み。**

### 1-6. 執筆分担を変更（AUTHORING.md §4）

旧「AI に完成原稿を先に書かせない」→ **「AI が下書き、著者が `author-rewrite`」**。

歯止め: **journal・So What の言語化・`[OPINION]` 判断・体験談は著者のみ。** `author-rewrite` は必須の状態で、「AI 出力を読んで納得した」では名乗れない。判定の目安＝**下書きを閉じて中心の問いと So What を自分の言葉で言えるか**。

### 1-7. 商業書との関係を整理（SCOPE.md 新設）

- **ギャップの本質**: 「1人・小規模・架空データ」から「チーム・本番・実データ」へのスケール
- **構成原理も違う**: Zenn=学習順 / 商業=問題発生順
- 商業書17章案（新規8章）と未カバーLangfuse機能の棚卸しを収録。ただし `[OPINION]` の素案で、**Zenn一周後に再判定**
- **エスカレーションの型: Zenn は節、商業書は章**

### 1-8. 商業書送りにしていた2つを Zenn へ引き戻した（節として）

- **コードによる evaluator** — 02の軸3が3種類と宣言しているのにコードだけ空席という**穴**だった。しかも `isValidGradingOutput` は実装済み・実測済み（`Format valid 100.0%`）で名前が無かっただけ → **04に1節＋07冒頭に1段落**
- **User Feedback** — 06を事前アノテーションだけで閉じると「大量の手作業が要る」と誤読される → **06に1節**（実装せず道筋のみ）、09の Dataset `raw` の出所として接続

---

## 2. 新規作成した文書

| ファイル                                            | 中身                                                                  |
| --------------------------------------------------- | --------------------------------------------------------------------- |
| `journeys/ch05.md`                                  | Monitoring＝01の失敗が時間軸で再演される章                            |
| `journeys/ch08.md`                                  | Prompt管理＝結果だけの記録は比較できない。プロンプトは層1と層2の2種類 |
| `journeys/ch09.md`                                  | Dataset&Experiment＝01の閾値過学習を holdout で回収し、ループを閉じる |
| `journeys/ch04.md`                                  | 後追い設計（実施が先行していたため）                                  |
| `SCOPE.md`                                          | Zenn と商業書の範囲・目的・ギャップ                                   |
| `SEEDS.md`                                          | 記事ネタの種（journal は章の気づき、SEEDS は単体で記事になる種）      |
| `assets/ch02-nested-two-layers.svg`                 | 入れ子三層の図                                                        |
| `decisions/ADR-0006-baseline-two-generations.md`    | 悪役の再設計（改訂2まで）                                             |
| `cc_prompts/2026-07-25-baseline-v2-embedding.md`    | 第2世代の実装指示（済）                                               |
| `cc_prompts/2026-07-25-baseline-v2-or-composite.md` | OR複合への変更指示（済）                                              |
| `cc_prompts/2026-07-25-ch01-run-the-loop.md`        | **ch01 を回す指示（実行中）**                                         |

`journeys/ch01,02,03,06,07.md` と `GUIDE.md` `ONTOLOGY.md` `AUTHORING.md` `CLAUDE.md` は更新。

---

## 3. 資料の整備

### registry へ11件追加

`LF-CHANGELOG-001`（**observation-level LLM-as-a-Judge**。Judgeを個別Observationに走らせられる＝本書の入れ子構造と直結）/ `LF-CHANGELOG-002`（versioned dataset experiments）/ `LF-CHANGELOG-003`（**Experiments CI/CD gates**。CI/CD章を切った判断の再検討材料）/ `LF-CHANGELOG-004`（Langfuse CLI）/ `LF-METRICS-001`（Custom Dashboards）/ `LF-METRICS-002`（**Metrics API**。view別 dimension の唯一の公式資料）/ `LF-TAGS-001` / `LF-PROMPT-002` / `LF-DISCUSS-002` / `PAPER-EVAL-004`（**criteria drift の一次出典**）/ `PAPER-JUDGE-006`

カードは `LF-CHANGELOG-001` `LF-METRICS-001` `LF-METRICS-002` `LF-TAGS-001` `LF-PROMPT-002` を作成。

### BLOG-EUGENE-EVAL-001 の重複を解消

`inbox/` と `expert/` に別内容のカードがあり `check:base` が赤かった。**保管済み原典HTMLに直接あたって全主張を検証**し expert/ へ統合、inbox 版は削除。

検証で**3件の混入**が判明（原典に無い主張が `[SOURCE]` ラベルで書かれていた）:

- 「改善ループ: 正解データ数百件」
- 「軽量分類モデルへの蒸留運用」
- 「**criteria drift**」→ Shankar et al. "Who Validates the Validators?"（UIST 2024）由来と判明。`PAPER-EVAL-004` として登録

**鮮度判定**: Eugene Yan 記事（2024-08）は3つの問いの枠組みは有効だが、**メトリクスの節は最新でない**（信頼区間つき較正、Judge への item response theory 適用へ議論が進行）。本書の方針は変えず、章末で「この分野は動いている」と明示する。

---

## 4. 運用上の発見・注意

- **`.claude/` に既にループ用の道具が揃っていた**。skills: `write-zenn-chapter` `review-zenn-chapter` `build-learning-packet` `run-grading-lab` `record-experiment` `research-topic` `ingest-source` `audit-evidence` / agents: `chapter-reviewer` `evidence-auditor` `lab-verifier` `source-researcher`
- **`.env` に Langfuse 接続情報が既にある**（`LANGFUSE_PUBLIC_KEY` / `SECRET_KEY` / `BASE_URL`）。03のセットアップは想定より進んでいる
- **既存章ドラフトが計1017行**あり、今日の設計変更で大半が陳腐化。特に **04（192行・review-ready判定）は突き合わせが必要**
- **`GUIDE.md` の記述が実態と食い違っていた**（「一章ずつ深める／次章は前章を終えてから」）。設計は相互依存するため削除し、三段階の進め方に書き換えた
- **`CONTEXT.md` が肥大していた**（現在地だけで40行・15KB、重複あり）。「1枚」に戻し、日次の詳細はこの HANDOFF へ退避した。**今後も時系列ログを CONTEXT に積まない**
- Cowork からのファイル削除は `allow_cowork_file_delete` を呼べば可能（前回の HANDOFF に「できない」とあったが、承認を取れば通る）
- Cowork からの git commit は引き続き避ける

---

> 次にやることは `CONTEXT.md` の「次の一手」を見る（2026-07-25 に一本化）。

## 6. 残っている主な `[TODO-VERIFY]`

- セグメント次元が実UIで使えるか（Metrics API v1 の記載に基づく判断。ダッシュボードUIが同じ次元集合を出す保証はない。v2 では `traces` view が廃止）
- observation-level Judge の実操作
- User Feedback / Comments / Corrections の使い分け
- Prompt の config にモデルパラメータをどこまで載せられるか
- Zenn が SVG 画像をサポートするか（二層図はいまPNG化が要るかもしれない）
- 12件は synthetic かつ小さい。閾値も一致率もこのデータセット固有
