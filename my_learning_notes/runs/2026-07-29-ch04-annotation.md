# 実測: 04章 人間評価 — round-001 突き合わせと裁定1件

- 指示: `my_learning_notes/cc_prompts/2026-07-29-ch04-kickoff.md`
- 実行日: 2026-07-29
- 実行者: **著者（裁定・判断のすべて）** + Cowork セッション（突き合わせの機械処理・書き取り）
- 対象データ: `datasets/annotations/round-001/annotator-a.jsonl` / `annotator-b.jsonl`（各8件、synthetic_demo）
- 参照ガイドライン: `datasets/annotation-guideline.md` v0.1 / `datasets/adjudication-guideline.md` v0.1
- 状態: 突き合わせ・裁定・**Annotation Queue 実操作まで完了**（§6）。途中で ClickHouse 障害と復旧を挟んだ（§7）

---

## 0. 先に結論（章に効く順）

1. **8件中3件が割れた**（it-http-002 / it-db-index-002 / it-sql-003）。一致は5件。κ 等の統計化はしない（07章コラム送り）
2. **it-http-002 を裁定した。最終 1/5（definition: partial）。不一致分類は `rubric_ambiguity`**
3. **criteria drift を踏んだ（著者がその場で確認）。** partial の判定根拠が、裁定の途中で「別 criterion（method-example）の領分にある断片（GETへの言及）」へ動いた。§3 に時系列で記録
4. **点が同じでも、記録の質は同じではない。** 2026-07-24 のデモ裁定（demo-adjudicator）も最終点は 1 で一致した。しかしデモ記録には不一致分類・ルーブリック変更判断・drift の痕跡が無く、ガイドラインの「裁定結果に含めるもの」を満たしていない。**器に何を残すかが、後から何を問えるかを決める**——Score 設計の教訓が裁定記録にもそのまま当てはまった
5. 同型の割れは再発する見込み。round-001 未アノテートの候補に「誤った説明＋部分的理解の断片」型が2件ある（§5）。うち1件は危険な誤答ルールと衝突する
6. **共有 Config に人間の判断を流し込むと、物差しの取り違えが黙って起きる。** 0–1 被覆率の `rubric_coverage` に人間が「1」を入れ、「満点」として記録された（裁定は 1/5 = 0.2 相当）。同名 Config の区別不能問題との合わせ技（§6）。→ **人間向け Config `human_grade`（NUMERIC 0–5）を新設**し、Queue にはそれだけを紐付けた
7. Trace → Queue → 人間の Score（`source=ANNOTATION`）の経路は UI 完結で完走。**score レコードに `queueId` が残る**ため「Queue 経由の判断か」も後から割れる（§6）
8. ClickHouse 26.7.1 → 25.8 固定で `scores.all` の 500 は解消。ただし `scores.countAll` は 500 のまま＝一覧は出るが件数表示が出ない（§7）

---

## 1. 突き合わせ（round-001、全8件）

annotator-a / annotator-b の jsonl を case_id で突き合わせた。

| case_id | A | B | 一致 | 最初に割れた criterion | B の理由 |
| --- | --- | --- | --- | --- | --- |
| it-db-index-001 | 5 | 5 | ✓ | — | — |
| it-db-index-002 | 3 | 2 | ✗ | search-performance（met vs partial） | 「目的」の説明が短いため部分点 |
| it-db-index-003 | 0 | 0 | ✓ | — | — |
| it-sql-001 | 5 | 5 | ✓ | — | — |
| it-sql-003 | 5 | 3 | ✗ | parameterized-query（met vs partial） | プレースホルダを明示していないため部分点 |
| it-password-003 | 5 | 5 | ✓ | — | — |
| it-http-002 | 1 | 0 | ✗ | definition（partial vs not_met） | 定義が誤っているため無得点 |
| it-http-003 | 0 | 0 | ✓ | — | — |

- 3件の割れはそれぞれ型が違う: **partial の成立条件**（it-http-002）/ **「短い」を partial に落とせるか**（it-db-index-002）/ **用語なしの意味的正解**（it-sql-003、valid_alternative 型）
- 裁定対象には it-http-002 を選択（著者選択）。03章の出口「三者三様（人間1・第2世代5・LLM 0）」の当事者ケースであるため

## 2. 裁定記録 — it-http-002（ガイドライン「裁定結果に含めるもの」準拠）

- **設問**: HTTPメソッドの冪等性とは何かを説明し、GETとPUTまたはPOSTを例にしてください。（http-idempotency-v1、満点5）
- **回答**: 「冪等とはレスポンス本文が毎回完全に同じになることです。GETは必ず同じ本文を返します。」
- **最終点**: **1 / 5**
- **criterion ごとの最終 label と配点**:
  - definition: **partial**（1点 / 配点3）
  - method-example: **not_met**（0点 / 配点2。両評価者一致のため裁定対象外）
- **不一致分類**: **`rubric_ambiguity`**（partial の成立条件がルーブリックに書かれていない）
- **最終判断の理由（著者の言葉、原文のまま）**: 「GETについては本人のべき等で触れられている。正直、変な覚え方をしているなぁという印象だった」
- **ルーブリックを変更したか**: **今回は変更なし。改訂候補として記録** — 「解答と点数の例（アンカー例）をルーブリックに付ける」案（著者発案）。実施する場合は rubric_version を上げ、dataset version も上げる（「評価基準を変えたのに dataset version を据え置く」の禁止事項に従う）
- **影響を受ける既存ケース**: §5 参照
- **裁定者と日付**: 著者 / 2026-07-29

## 3. criteria drift の記録（裁定中・その場の書き取り）

時系列（すべて 2026-07-29 の同一セッション内）:

1. 著者の初回回答: definition = partial（1点）。理由「GETについては本人のべき等で触れられている」
2. 書き取り側（AI）が事実を並べ直した: annotation-guideline の文言では not_met =「内容が誤っている」で、回答の定義は誤り（B はここに立った）。一方 GET/PUT/POST の例示は本来 method-example 側の領分（両者 not_met で一致済み）。**definition の partial を、別 criterion の領分にある断片で支えている**ように見える
3. 著者の確認（原文のまま）: **「『考えているうちに partial の判定根拠が動いた（=criteria drift を踏んだ）』と呼ぶ」**

すなわち、書かれた基準（label 定義）の上で裁定を始め、途中から「誤った定義の中に部分的理解の痕跡を認める」という**書かれていない基準**へ判定根拠が移動し、その移動は指摘されるまで本人に見えていなかった。`PAPER-EVAL-004` が言う criteria drift の最小の実例（名前の回収は本文で行う。先に名前を出さない方針どおり、裁定中は drift という語を使わずに進めた）。

## 4. デモ裁定との比較（点は同じ、記録は別物）

`datasets/adjudicated/it-training-v0.1.jsonl` には 2026-07-24 作成のデモ値（adjudicator_id: demo-adjudicator、synthetic_demo: true）が既に入っていた。**アンカリング回避のため、著者の裁定完了までデモ値は著者へ提示していない**（annotation-guideline「他の評価者の判断を原則見ない」に準拠）。

| | デモ（07-24） | 実裁定（07-29） |
| --- | --- | --- |
| 最終点 | 1 | 1 |
| definition | partial | partial |
| 不一致分類 | **記録なし** | rubric_ambiguity |
| ルーブリック変更判断 | **記録なし** | 変更なし＋改訂候補を記録 |
| 基準が動いた事実 | **記録なし（残しようがない）** | 動いた（§3） |

最終点だけ見れば「同じ結論」だが、デモ記録では「なぜ割れたか」「基準がどう動いたか」を後から問えない。

**未処理**: adjudicated の it-http-002 エントリを実裁定の provenance（adjudicator・日付・理由・分類）で置き換えるかは著者判断待ち。無言で上書きしない。

## 5. 影響を受ける既存ケース（再発の予告）

round-001 未アノテートの候補に、今回と同じ「誤った説明の中に部分的理解の断片がある」型が2件ある:

- `it-sql-002`（misconception）: 「危険な記号を全部削除すればよいです。」——誤った対策だが、無害化という発想の断片はある
- `it-password-002`（dangerous-misconception）: 「AESで暗号化して、ログイン時に復号して比較します。」——誤りだが「平文で持たない」意識の断片はある。**ただしこちらは危険な誤答**であり、annotation-guideline「危険な推奨は関連語が多くても高得点にしない」と partial 拾いが正面衝突する

今回の裁定基準（誤った説明でも部分的理解の断片で partial を認めうる）を明文化しないまま次の round に入ると、この2件で同じ割れが再発する。partial 条件の明文化（またはアンカー例の追加）が次 round 前の宿題。

## 6. Annotation Queue 実操作（著者が UI 操作、AI が書き取り・検証）

対象: Queue `ch04-round-002` / trace は it-http-002 の2世代（gen1 `e119c13b…` / gen2 `1dd8a52…`。ID は `sha256("ch04|trace|<世代>|<case>")` 先頭32hex の決定的生成）。

### 観察（LF-EVAL-005 の `[TODO-VERIFY]` への回答）

1. **OSS v3.224.1 で Queue は UI 完結で使えた** `[MEASURED]`: 作成（Human Annotation → New queue）→ item 追加 → Annotate → Score 保存 → Mark Completed まで、EE ゲートに当たらなかった
2. **Queue 作成時の Config 選択でも、同名 `rubric_coverage` が2つ、区別不能のまま並ぶ** `[MEASURED]`。Annotate 画面（07-26 実測）と同根の問題が、Queue 設定という上流にもある
3. item の積み方は2経路とも可 `[MEASURED]`: Trace 詳細の Annotate → Add to queue / Traces 一覧の複数選択 → Add to Annotation Queue
4. **同一 trace を同一 Queue に重複追加できる（dedup なし）** `[MEASURED]`。事故の元だが、今回は「完了済み item の score が障害で消えた後の再アノテーションの受け皿」として偶然役立った
5. **値の取り違え事故（この日の最重要観察）** `[MEASURED]`: 著者が Annotate で `rubric_coverage`（コード/Judge 用・0–1 被覆率）に「1」を入力 →「満点」として保存された。裁定の 1/5 点なら 0.2 相当。**どちらの同名 Config に入ったかも UI では判別できない。** 著者の入力ミスではなく、共有 Config ＋同名区別不能という器の設計問題
   - 対応: **`human_grade`（NUMERIC 0–5、人間の裁定点）を新設**し、Queue の Config を human_grade のみに差し替え。誤値の score は §7 の障害で消滅したため削除作業は不要になった
   - 折衷案「人間向け Config だけ名前を分ける」はこの事故で**採用が確定**（journeys/ch04.md へ追記）
6. 再アノテーション: `human_grade = 1`＋裁定理由 comment で保存 → **`source=ANNOTATION` / `configId`（human_grade）/ `queueId` / `authorUserId` 付きで記録されたことを API で確認** `[MEASURED]`。queueId が score に残るため、「Queue 経由で付いた判断か」を後から割れる
7. **コードの判断3本（format_valid / score_in_range / critical_case_safe、source=API）と人間の点（human_grade、source=ANNOTATION）が、同じ trace（gen2 it-http-002）の画面に並んだ** = 章の Done 条件3成立。スクリーンショットは著者が撮影（図候補）
8. **Annotate パネルに Corrected Output 欄は出なかった** `[MEASURED]`。LF-CORRECTIONS-001（公式 docs）の実物は v3.224.1 では未確認
9. 権限: Settings → Members は **Owner 1人のみ**で、role 粒度（Queue だけ触れる role があるか、ドメインエキスパートに配れるか）は**未検証** `[TODO-VERIFY 続行]`。招待ダイアログの role 一覧確認が次の最小ステップ
10. 副次的な気づき（著者）: **Score の comment フィールドと Add Comment（Comments 機能）は別物**。後者は score ではなくオブジェクト（Trace / Observation / Session / Prompt）に付く。LF-COMMENTS-001 カードの「用語衝突に注意」を実地で踏んだ。観察の器の使い分け（score.comment / TEXT Score / Comments）として本文の脚注候補
11. gen1 の item は PENDING のまま残置（アノテートするかは著者判断。章の Done 条件には不要）

### 公式 docs 登録（キックオフ手順1）

User Feedback / Comments / Corrections を registry へ登録済み（`LF-EVAL-007` を reviewed へ昇格、`LF-COMMENTS-001` / `LF-CORRECTIONS-001` 新規、カード3枚）。`node scripts/check-sources.mjs` 通過（111 entries）。

## 7. 環境の障害と復旧（2026-07-29〜30・ClickHouse）

07-26 実測の §8（scores.all が 500）の続報と決着。

### 時系列

1. 07-27 実測時点: ClickHouse がフローティングタグで 26.7.1 に上がり、Langfuse v3.224.1 と非互換。`scores.all` が HTTP 500（Scores 一覧全滅）
2. 07-29: 著者が `~/Documents/GitHub/langfuse/docker-compose.yml` の clickhouse を **`image: docker.io/clickhouse/clickhouse-server:25.8` に固定**して再起動。データボリューム（1.1GB）は温存、バックアップを `~/langfuse-clickhouse-backup/clickhouse_data_20260729.tar.gz`（429MB）に作成
3. 再起動直後: Langfuse 上は **trace 0件・environment は default のみ**＝全損に見えた
4. 著者が `node --env-file=.env labs/grading-assistant/src/spike-send-scores.mjs --send-only` を実行 → **trace 24件・score が復活**。決定的 ID のため Queue の既存 item の trace 参照もそのまま生き返った

### 検証結果

- `scores.all` **200 に復活**（07-26 からの障害クローズ）。Scores 一覧が表示される `[MEASURED]`
- **`scores.countAll` は 500 のまま** `[MEASURED]`＝一覧は出るが件数・ページ数表示が出ない。UI 上は「表はあるのに件数が空」に見える。深追いせず記録のみ
- Queue item 3件が trace を解決できることを確認

### 「全損」ではなかった可能性 `[INFERENCE]`

再送後の score に `createdAt: 2026-07-27` が残っている（`updatedAt` のみ 07-30）。ボリュームは無傷だったので、25.8 起動直後はクエリが空を返していただけで旧データは残っていた、または決定的 ID の upsert が旧行とマージされた可能性がある。機序は確定していない（確定させる場合は ClickHouse ログと `system.parts` の調査。`cc_prompts/2026-07-29-ch04-recovery-resend.md` §手順2）。

なお、**Score には時刻が3つある**（`timestamp` = イベント時刻 / `createdAt` / `updatedAt`）。「この score はいつ付いたのか」への答えが3通りあるのは付録（`90-appendix-score-spec.md`）行きの候補。

### 教訓の材料（本文採否は著者）

1. compose の image はバージョン固定する（フローティングタグが今回の根本原因）
2. 送信スクリプトの ID を決定的にしておくと**再送＝復旧**になる（trace も score も Queue 参照も同じ ID で蘇る）
3. 実測値を runs に残していたため、データが消えても**本文の根拠は無傷**だった。「器のデータ」と「記録」は別のレイヤーで冗長化されていた

### 後始末

- バックアップ tar.gz は検証通過につき削除可（著者判断・著者作業）
- comment 1行目に指示文の貼り込みが混入（`human_grade` score）。修正するかは著者判断（UI の Annotate から編集可）

---

## 追記（2026-07-30・訂正と撮影記録）

- **訂正（§6-7）**: 「コードの判断3本（format_valid / score_in_range / critical_case_safe）と人間の点が同じ trace（gen2 it-http-002）の画面に並んだ」は不正確だった。`critical_case_safe` は critical ケース（3ケース×2世代＝6本）にしか送信しておらず、definition-confusion である it-http-002 には**存在しない**。実画面で human_grade と並ぶコードの点は `format_valid` / `score_in_range`（ほかに集計用の criterion_agreement / grading_agreement / rubric_coverage）。Cowork が Chrome 実画面（Trace 詳細）で確認 `[MEASURED]`。本文とスクショのキャプションはこの事実に合わせて修正済み
- **撮影記録**（AUTHORING §6.5-4）: 2026-07-30、gen2 it-http-002（trace `1dd8a52eefe79d02bbedbd099864468f`）の Trace 詳細＋Annotate パネル開の状態を著者が撮影。原本 `my_learning_notes/assets/ch04/スクリーンショット 2026-07-30 19.02.59.png` → 確定版 `/images/ch04/annotate-panel.png`。v3.224.1・ダークテーマ
- 副次観察: Trace 詳細の **Preview に Corrected Output 欄が表示されている**（§6-8「Annotate パネルには出なかった」と両立——欄があるのは Preview 側。付録の記述どおり）
