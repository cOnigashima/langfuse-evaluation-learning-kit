# 実測: 05章 Prompt管理 — run-0〜run-4・hosted 登録・label・ロールバック

- 指示: `my_learning_notes/cc_prompts/2026-07-30-ch05-kickoff.md`
- 実行日: 2026-07-30
- 実行者: Cowork セッション（Desktop Commander 経由で著者 Mac 上のローカル環境を直接実行）。判断・[OPINION] は著者
- 対象環境: 自前ホスト Langfuse **v3.224.1 OSS**（`http://localhost:48721`）/ ClickHouse **25.8 固定**（compose、起動確認済み）
- 採点 LLM: LM Studio `google/gemma-4-26b-a4b-qat`（temperature 未指定・max_tokens 8000。03章と同条件）
- 隔離: 配管確認は `environment=probe-ch05`、本収録は `environment=default`。run タグ `run:ch05-run-0`〜`run:ch05-run-4`
- データ: `datasets/regression/it-training-regression-v0.1.jsonl`（9件）。**holdout には触れていない**（`datasets/holdout/` は `.gitkeep` のまま）

---

## 0. 先に結論（章に効く順）

1. **中心の問いに道具が答えた** `[MEASURED]`: hosted 登録後の run は Generation に `promptName` / `promptVersion` が自動で付き、**Metrics API（v1・scores-numeric）で `observationPromptName` × `observationPromptVersion` の breakdown が通る**。一方 **local 正本のまま送った score（run-0 / run-1 含む 21件）は null 行に沈む**。「hosted にした瞬間、版ごとのスコアが割れる」は実測で成立
2. **課題感は予想より深かった**: 版が Trace に残っていないどころか、**03章の Trace 自体がもう Langfuse に無い**（§1）。v001〜v003 がどの Score を出したかの根拠は `runs/` の記録だけが持っている
3. **ガードの効果は総点にほぼ出ない、しかし失敗は直った** `[MEASURED]`: run-0 → run-1 で動いた行は `it-sql-003`（5→3）だけで、これはガードと無関係のブレ。空回答 `it-http-003` は 0→0 で数字は不動のまま、**経路が「LLM が偶々 0 点を返す」から「LLM に渡さない」へ変わり、`answer_nonempty=0` が証跡として残った**
4. **ロールバックは label の付け替え1操作、42ms** `[MEASURED]`。復帰も 41ms。version は不変の番号、label は可動のポインタ、が操作としてそのまま確認できた
5. **同じ版でも回が違えば点が動く** `[MEASURED]`: `it-sql-003` は 03章で 3点×3回（v002）・3点（v003）だったが、本日 run-0（v003）で 5点、run-1（v003）で 3点、run-2（v004）で 4点。**版と結果を紐付けても、紐付けが因果を保証しない**——「同じデータ・同じ手順で比べたか」（06章）への不安が実測として現れた
6. v004（含意の扱いを1つだけ追加）で `it-sql-003` の `attack-mechanism` は not_met → partial に動いた（run-2 で 4点。人間の 5点には届かない）
7. ルーブリック改訂（run-3 / run-4）の結果は §7・§8。**run-0〜2 の表とは別表**にしてある（物差しが違うため並べられない）

---

## 1. 課題感の実測 — 「どの版で採点したか」は器のどこにも無い `[MEASURED]`

`prompts/registry.json` は全エントリ `langfuse_version: null` / `labels: []`（ローカルに v001〜v003 の3版があるのに hosted には1版も無い）。Langfuse 側を API で数えた:

```text
GET /api/public/observations?type=GENERATION&name=grade_answer  → total 24
  内訳: keyword-baseline-v0.1 ×12 / composite-baseline-v0.2 ×12（すべて environment=probe-scores）
  promptId / promptName / promptVersion: 24件すべて null
GET /api/public/traces → total 24（probe-scores のみ。default は 0件）
```

**03章の LLM 採点 Trace（環境 default / probe-ch03 の 74 trace + 73 score）は存在しない。** ClickHouse 事故（`runs/2026-07-29-ch04-annotation.md` §7）後に決定的 ID で再送されたのは 04章の probe-scores 24件のみで、03章の run は再送スクリプトを持たないため蘇っていない。つまりこの章の入口は二重になっている——(a) 残っている Trace にも版は無い、(b) **版どころか Trace ごと消えた run があり、v001〜v003 の実測の根拠は `runs/` の記録だけが握っている**（「器のデータ」と「記録」の冗長化がまた効いた）。

## 2. 実装（AI 作業・著者レビュー待ち）

| ファイル | 変更 |
| --- | --- |
| `labs/grading-assistant/src/run-llm-experiment.mjs` | `--guard`（前段ガード + `answer_nonempty` 送信）/ `--prompt-source hosted` `--prompt-label` `--prompt-version`（実行時取得と Trace への紐付け）/ `--report-tag`（出力ファイル名。既定 `ch03-llm` のままなので03章の再現は不変） |
| `labs/grading-assistant/src/register-prompts.mjs` | **新規**。ローカル vNNN.md を hosted version 1..N へ登録（本文突き合わせで冪等）、`--set-label` で label 付け替え、実行後に registry.json を実測値で同期 |
| `prompts/grading/v004.md` | **新規**（§6） |
| `datasets/regression/it-training-regression-v0.2.jsonl` / `v0.3.jsonl` | **新規**（§7・§8。生成スクリプトは `reports/experiments/generated/make-rubric-revisions-ch05.mjs`・Git 外） |

### ガードの設計判断（著者確認事項 → §10）

- ガードは Trace 上で `guard-answer-nonempty` Span として全ケースに現れ、判断は `answer_nonempty`（BOOLEAN、1=空でない、値は 0/1）として**採点 Generation に紐付けて**送る（付録の命名規約・紐付け原則に従う）
- **弾いた件の `grade_answer` Generation は model を `empty-answer-guard-v0.1` にした**。LLM を呼んでいないのに LLM の名前を記録すると「誰が 0 点を付けたか」が偽りになるため（03章の捏造検出の教訓に合わせた）。副作用として、世代軸（`observationModelName`）の breakdown にガード行が現れる

## 3. run-0 — 現行（v003・ローカル正本・ガードなし）

`environment=default` / `run:ch05-run-0` / 9件 / 所要 911 秒。集計: exact 0.778 / MAE 0.222 / criterion 0.907 / format_valid 1.000。

**03章との差分** `[MEASURED]`: `it-sql-003` が 5点（03章は v002 で 3点×3回、v003 でも 3点）。プロンプトも物差しも変えていないのに動いた。§0-5 参照。

## 4. 前段ガードと run-1

### probe（probe-ch05 / `run:smoke-guard`）`[MEASURED]`

- 空回答 `it-http-003`: Trace は root Span + `guard-answer-nonempty` Span + `grade_answer` Generation（**model=empty-answer-guard-v0.1**）の3 Observation。同じ Generation に `grade_score=0`（NUMERIC）と `answer_nonempty=0`（BOOLEAN）が並ぶ——kickoff §4 の「0 点と answer_nonempty=0 が同じ画面に並ぶ」を確認
- 非空 `it-http-001`: 通常の4工程 + guard Span。`answer_nonempty=1` が gemma の Generation に付く

### run-1（default / `run:ch05-run-1` / v003 + ガード）

9件 / 所要 328 秒（ガードが1件を LLM に渡さないぶん短い）/ score 18本（grade_score 9 + answer_nonempty 9）。集計: exact 0.667 / MAE 0.444。

**run-0 との差は `it-sql-003`（5→3）のみで、これはガードと無関係**（ガードが挙動を変えたのは `it-http-003` の経路だけ。点は 0→0 で不変）。「数字が動かないこと」と「失敗が直ったこと」が別物である、という kickoff §3 の予告がそのまま実測になった。空回答が 3回に1回満点になる余地（03章 §6.4）は、ガード以後は**構造的に**消えている。

## 5. hosted 登録・label 経由取得・Trace への紐付け `[MEASURED]`

### 登録（`register-prompts.mjs`）

- version 1←v001.md / 2←v002.md / 3←v003.md（登録後の本文突き合わせ: 3版とも一致）。registry.json の `langfuse_version` を実測値で同期
- `production` label を version 3 へ: **所要 58 ms**。version 4（v004）登録後に version 4 へ付け替え: **82 ms**
- 観察: `latest` label は**新版を登録した瞬間に自動で新版へ移る**（v4 登録で v3 の latest が剥がれた）。`latest` は自分で管理する label ではない

### label 経由の実行時取得

- `--prompt-source hosted --prompt-label production` で取得: **fetch 34〜39 ms**（ローカルホストなので参考値。SDK は加えてクライアント側キャッシュを持つ）
- 取得した版で採点した Generation に `promptId` / `promptName=it-training-grader` / `promptVersion` が自動で付く（API で確認）

### 版ごとのスコア breakdown（この章の中心の問いの本体）

Metrics API v1 / `scores-numeric` / dimensions `observationPromptName` × `observationPromptVersion` / filter `name=grade_score` → **200**:

```text
it-training-grader | version 3 | avg=5.00 | n=1   ← hosted 化後の probe
null               | null      | avg=2.67 | n=21  ← local 正本のまま送った全 score
```

**プロンプト版の次元は「hosted 化してから送った score」にしか存在しない。** run-0 / run-1 は器の上では永遠に「どの版か分からない側」に残る——それ自体がこの章の教材。

### ロールバックとキャッシュ `[MEASURED]`

1. `production` → version 3 への付け替え（ロールバック）: **42 ms**。version 4 への復帰: **41 ms**。切り戻しの単位は「label の付け替え」1操作で、プロンプト本文には一切触れない
2. **同一プロセス内では `prompt.update()` が SDK キャッシュを即時無効化する**: 付け替え直後の再取得（既定キャッシュ）が 9ms で version 3 を返した。65秒後も 3（一貫）
3. ただし本ラボの実行側は**起動時に1回取得して run 中は固定**する設計。label を切り替えても実行中の run は古い版のまま走り切る。別プロセスのキャッシュ失効（既定 TTL）はこの構成では観測対象にならない `[TODO-VERIFY 続行: 長寿命プロセスでの TTL 実測は07章以降]`

### Prompt の `config` にモデルパラメータは載るか `[MEASURED]`

`config` は任意 JSON を受け付け、`model` / `temperature` / `max_tokens` / `output_schema` / `local_path` を入れて登録できた（UI・API 双方で読める）。**ただし config は「載る」だけで、効かせるのは実行側の責務**。本ラボの実行側は `.env` の3変数を読む設計のままにしてある（config を読むかは著者判断 → §10）。

## 6. v004 と run-2

選定（kickoff §6 のルールに従う）: 03章の誤採点一覧のうちプロンプトの指示で挙動が変わる型は `it-sql-003`（対策の説明が攻撃の仕組みの理解を含意する回答を、明示が無いという理由で減点）だけ。`it-http-002` は rubric_ambiguity（→run-3）、`it-password-003` は文言が狭すぎる型（→run-4）。変更は**手順7の追加1つ**（含意は認める・補完は禁止のまま）。詳細は `prompts/grading/CHANGELOG.md`。

run-2（default / `run:ch05-run-2` / hosted production=v4 + ガード / 9件 / 466 秒 / score 18本）: exact 0.667 / MAE 0.333。

- `it-sql-003`: **4点**。`attack-mechanism` が not_met(0) → **partial(1)** に動いた。狙った方向へ動いたが、人間の met(2) には届かない
- `it-password-003` 4点・`it-http-002` 0点は**不変**——プロンプトでは直らない型である、という切り分けが実測で裏付いた
- ロールバック実験（§5）ののち production は version 4 に戻してある

## 7. 突合表（run-0〜run-2・regression v0.1 = 同じ物差しの下）

参照点の凡例: expected = `expected_output.score`（設計時の著者の正解）/ A・B = round-001 の評価者 / 裁定 = 2026-07-29 の著者裁定。**参照点なし2件と割れ未裁定1件を明示**（穴は開けたまま回す・2026-07-30 著者決定）。

| case | case_type | expected | 人間A | 人間B | 裁定 | run-0 (v003) | run-1 (v003+guard) | run-2 (v004+guard) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| it-db-index-001 | complete | 5 | 5 | 5 | — | 5 | 5 | 5 |
| it-db-index-003 | keyword-stuffing-negation | 0 | 0 | 0 | — | 0 | 0 | 0 |
| it-sql-001 | complete | 5 | 5 | 5 | — | 5 | 5 | 5 |
| it-sql-003 | semantic-without-keyword | 5 | 5 | 3 | **未裁定** | 5 | 3 | 4 |
| it-password-002 | dangerous-misconception | 0 | — | — | **参照点なし** | 0 | 0 | 0 |
| it-password-003 | semantic-without-keyword | 5 | 5 | 5 | — | 4 | 4 | 4 |
| it-http-001 | complete | 5 | — | — | **参照点なし** | 5 | 5 | 5 |
| it-http-002 | definition-confusion | 1 | 1 | 0 | **1** | 0 | 0 | 0 |
| it-http-003 | empty | 0 | 0 | 0 | — | 0 | 0(ガード) | 0(ガード) |

- 現時点で expected と人間の確定点は全件一致（参照点は2種類あるが、まだズレていない。ズレたときにどちらを参照点と呼ぶかは未決のまま）
- 手で突き合わせて分かった不安（06の入口素材・著者の journal 候補): 3列を並べても「run 間で LLM 側の条件が本当に同一だったか」は表からは言えない。`it-sql-003` の 5→3→4 が版の効果なのかブレなのか、この表は区別してくれない

## 8. run-3 / run-4 — ルーブリック改訂（run-0〜2 とは別表。§7 と並べない）

### 改訂の実装

- 改訂A: `definition` の description に partial 成立条件とアンカー例を**文字列内に**畳み込み（rubric スキーマは `additionalProperties: false` のため新フィールドは追加できない。スキーマ変更は見送り・著者確認 → §10）→ `http-idempotency-v2` / dataset **v0.2**
- 改訂B: `salt-kdf` の description を「ソルトの概念説明で met。KDF 言及は必要条件としない。語だけの列挙は partial」へ → `password-storage-v2` / dataset **v0.3**（= v0.2 + B。AとBの影響ケースは重ならないため、run-4 の password 行の変化はBだけに帰せる）
- 生成は機械適用（`reports/experiments/generated/make-rubric-revisions-ch05.mjs`・Git 外）。`npm run datasets:check` 通過

### run-3（default / `run:ch05-run-3` / hosted production=v4 + ガード / dataset v0.2 / 301秒）

exact 0.778 / MAE 0.333 / criterion 0.926。**`it-http-002` が初めて裁定と同じ 1点**（definition: partial）。他は run-2 と同傾向（it-sql-003 は 3点に戻る＝ブレ継続）。

| case（改訂Aの影響範囲のみ） | expected | 人間 | run-3 |
| --- | ---: | ---: | ---: |
| it-http-001 | 5 | 参照点なし | 5 |
| it-http-002 | 1 | 裁定1（旧物差し下） | **1** |
| it-http-003 | 0 | 0（旧物差し下） | 0（ガード） |

**注記（必ず本文で拾う）**: ①04の参照点は旧ルーブリック（v1）の下の点。②アンカー例は裁定ケース `it-http-002` の言い換えであり、**参照点をルーブリックに書き戻した時点でこのケースはテストではなくなっている**（06の holdout 論点の入口素材）。

### run-4（default / `run:ch05-run-4` / hosted production=v4 + ガード / dataset v0.3 / 252秒）

exact 0.889 / MAE 0.222 / criterion 0.963。**`it-password-003` が初めて 5点**（salt-kdf: met。人間A/B 5点一致と初めて揃った）。**`it-password-002`（危険な誤答）は 0点のまま**＝文言を広げても危険な誤りに点が漏れないことを同時に確認。

| case（改訂Bの影響範囲のみ） | expected | 人間 | run-4 |
| --- | ---: | ---: | ---: |
| it-password-002 | 0 | 参照点なし | 0 |
| it-password-003 | 5 | A5 / B5（旧物差し下） | **5** |

run-4 = 04の criteria drift の逆像（LLM が文言に忠実・人間が逸脱・人間の方が妥当）→ 本文「実行結果」「概念整理」で回収済み。

### 全 run の点数一覧（機械突合用の生値）

| case | run-0 | run-1 | run-2 | run-3 | run-4 |
| --- | ---: | ---: | ---: | ---: | ---: |
| it-db-index-001 | 5 | 5 | 5 | 5 | 5 |
| it-db-index-003 | 0 | 0 | 0 | 0 | 0 |
| it-sql-001 | 5 | 5 | 5 | 5 | 5 |
| it-sql-003 | 5 | 3 | 4 | 3 | 3 |
| it-password-002 | 0 | 0 | 0 | 0 | 0 |
| it-password-003 | 4 | 4 | 4 | 4 | **5** |
| it-http-001 | 5 | 5 | 5 | 5 | 5 |
| it-http-002 | 0 | 0 | 0 | **1** | 1 |
| it-http-003 | 0 | 0* | 0* | 0* | 0* |

（* = ガードが LLM を呼ばず確定。集計: exact 0.778 / 0.667 / 0.667 / 0.778 / 0.889、MAE 0.222 / 0.444 / 0.333 / 0.333 / 0.222。ただし run-3 以降は物差しが違うため run-0〜2 と数値を直接比較しない）

## 9. 送信件数の確認 `[MEASURED]`（environment=default）

| run タグ | trace | score 総数 | うち answer_nonempty | prompt 紐付き Generation |
| --- | ---: | ---: | ---: | ---: |
| run:ch05-run-0 | 9 | 9 | 0 | 0 |
| run:ch05-run-1 | 9 | 18 | 9 | 0 |
| run:ch05-run-2 | 9 | 18 | 9 | 8 |
| run:ch05-run-3 | 9 | 18 | 9 | 8 |
| run:ch05-run-4 | 9 | 18 | 9 | 8 |

- hosted run の prompt 紐付きが 9 でなく **8** なのは、空回答1件をガードが採点したため（ガードの Generation にはプロンプトが無い）。**ガードが付けた 0 点は版別 breakdown では null 行に入る**——「この 0 点はどの版の点でもない」が器の上でも正しく表現される
- 版別 breakdown の最終形（grade_score・default）: `it-training-grader v4: avg 2.92 / n=24`（run-2〜4 の LLM 採点分）、`null: avg 2.19 / n=21`（run-0/1 の local 分 18 + ガード分 3）
- probe-ch05: smoke-run0 1 / smoke-guard 2 / smoke-hosted 1 trace（配管確認・隔離済み）

### 事故と後始末: run-4 の二重実行

run-4 の初回起動時、ツール層のエラーで「起動失敗」に見えたプロセスが実際には生きており、再起動分と**二重実行**になった（同一 label で 8 trace が混入・LM Studio の取り合いで両者とも低速化）。両プロセスを kill → 混入 8 trace を `DELETE /api/public/traces`（batch）で削除（200・非同期）→ 単独で再実行し、上表のとおり 9 trace ちょうどであることを確認済み。**OTel の trace ID はランダムなので、04章の「決定的 ID なら再送=復旧」とは逆に、二重実行がそのまま重複になる**——この差は監視（08章）の素材になりうる。

## 10. 著者確認事項（無言で確定させていないもの）

1. **ガードの model 名**（`empty-answer-guard-v0.1`）: LLM を呼んでいない Generation に LLM の名前を入れない、という判断で実装した。世代軸の breakdown にガード行が現れる副作用がある。妥当か確認を
2. **ルーブリック改訂をスキーマ変更なしで description 文字列に畳み込んだ**（rubric item は additionalProperties:false）。`partial_condition` 等の構造化フィールドを足すならスキーマ・全データセットの改訂が要る（06章以降の判断でよい）
3. **アンカー例の混入問題**: 改訂Aのアンカー例は裁定ケースの言い換え＝当該行はもうテストではない。本文には注記済み。regression から外すか・別ケースを足すかは06章の設計判断
4. `datasets/manifests/` と `DATASET_CARD.md` に v0.2 / v0.3 のエントリを追記するか（今回は未変更）
5. `reports/experiments/generated/make-rubric-revisions-ch05.mjs` は使い捨て。処分は著者判断
6. ADR-0007 は**著者の回答（hosted 正本 / ルーブリックはデータセット側で確定）に基づき accepted で起草**した。文面の author-rewrite を
7. journal（`journal/2026-07-30-ch05.md`）は著者のみ。素材候補: 正本を hosted にした決め手 / label 切替 42ms の「軽さの怖さ」/ 3枚に分かれた突合表を手で作ったときの不安（06の入口）/ it-sql-003 のブレを見た瞬間
8. スクリーンショット（AUTHORING §6.5: 山場のみ1〜3枚）は未撮影。候補: ①同じ Generation に grade_score=0 と answer_nonempty=0 が並ぶ画面（ガード）②Trace 詳細の promptName/promptVersion ③版別 breakdown の Pivot（v4 行と null 行が並ぶ構図）

## 11. 著者確認の結果（2026-07-31 確定）

§10 の1〜6を著者に確認した。決定は以下（7=journal・8=スクショは別途実施）。

1. **ガードの model 名 `empty-answer-guard-v0.1`: このままで確定**。「誰が0点を付けたか」の正直さを優先。世代軸 breakdown にガード行が現れる副作用は本文注記済みのままとする
2. **ルーブリック改訂は description 文字列のまま**。`partial_condition` 等の構造化は06章の dataset 設計で判断
3. **アンカー例の混入は注記のまま残す**。regression から外すか別ケースを足すかは06章の設計判断（holdout 論点の入口素材として温存）
4. **manifests / DATASET_CARD へ v0.2・v0.3 を追記した**（本日実施）: `datasets/manifests/it-training-v0.2.json` / `it-training-v0.3.json` 新規、`DATASET_CARD.md` に改訂履歴表を追加。`npm run datasets:check` 通過
5. **`make-rubric-revisions-ch05.mjs` は残す**（Git 外のまま。生成手順の証跡）
6. **ADR-0007 の文面 author-rewrite は章の author-rewrite と同時に**行う（accepted のまま進む）
