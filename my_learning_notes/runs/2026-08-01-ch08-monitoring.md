# 実測: 08章 Monitoring — 合成トラフィック7日分・Judge サンプリング常駐・§1/§2 の決着

- 指示: `my_learning_notes/cc_prompts/2026-08-01-ch08-kickoff.md`
- 実行日: 2026-08-01（JST 夜〜深夜）
- 実行者: Cowork セッション（Desktop Commander 経由で著者 Mac 上のローカル環境を直接実行）。設計判断・`[OPINION]` は著者
- 対象環境: 自前ホスト Langfuse **v3.224.1 OSS**（`http://localhost:48721`）/ ClickHouse 25.8 固定
- 採点 LLM / Judge LLM: LM Studio `google/gemma-4-26b-a4b-qat`（03〜07章と同条件）
- 新規実装（eval-lab）: `src/run-synthetic-traffic.mjs` / `src/run-traffic-judge.mjs` / `fixtures/ch08-traffic.mjs`。npm scripts `lab:traffic` / `lab:traffic-judge` / `lab:judge` 追加。README §6（stub）・§7 追記
- 一次データ: `reports/experiments/examples/ch08/` に複製（plan / traffic-progress / judge-progress。生成元の generated/ は Git 管理外）
- 事前スパイク: `runs/2026-08-01-ch08-timestamp-spike.md`（過去日付で送れることの検証。本記録の前提）

> **⚠️ §9 は「種明かし」**（事件の日・内容・素通り型の位置）。journal の「事件に自力で気づけたか・何分かかったか」を残すなら、**先に Langfuse の Dashboards で environment=production の7日分（2026-07-10〜16）を自分の目で見る**こと。§1〜§8 は「どの日か」を伏せて書いてある（外れた仮説の記述も含めて、日付は §9 にしか書いていない）。

## 0. 著者が回す前に決めたこと（2026-08-01・Cowork セッションで確定）

1. **種は regression 9件のみ。holdout は温存**（07 §9「holdout は Judge に対して焼かれていない」を守る。journey の「12件を種に」を上書き）
2. **事件は「新カテゴリ設問の投入」1つ**（バックアップ題材。ルーブリック未整備＝`rubric: []` のまま投入される、が事件の本体）
3. **素通り型捏造は1件だけ混ぜる**（検知の仕組みは作らない。「監視の限界」の1段落に留める）
4. **事件の日は著者にも伏せる**（§9 まで読まなければ分からないようにする）
5. 実行中の追加判断: **未送信分の base 変種を決定的ハッシュで半減**（所要時間の削減。§7-3）

## 1. 先に結論（章に効く順）

1. **全体の日次平均は、事件の日を「隠す」というより「濁す」** `[MEASURED]`。7日間の日次平均は 1.50 / 2.50 / 2.75 / 1.00 / 0.77 / 0.90 / 0.94（時系列順）と大きく荒れ、後半に沈む。しかし**沈み始めの日は事件と無関係**（変種の引きとタイムアウトの偏り）で、平均の系列だけからは「どの日から何が起きたか」を特定できない。仮説1（平均はほとんど映さない）は半分外れ——映るが、原因も日も読み取れない
2. **セグメント×日で割ると、事件は一目で見える** `[MEASURED]`。trace 名（設問トピック）×日で割ると、ある日から**新しいセグメントが出現し、その平均が3日連続で 0.00**。同じ日から `format_valid` の日次 true 率が 1.00 → 0.69〜0.90 に崩れる。仮説2は当たり
3. **ルーブリック未整備の設問に、採点器は2つの顔で応えた——そして器の上では区別がつかない** `[MEASURED]`。空ルーブリックの設問への LLM 採点は、(a)「非常に的確です」と褒めながら score 0（内容は読めている・器に載らない）、(b)「採点基準が無いので採点できません」と明示して score 0、の2種が混在。**どちらも Score 上は同じ「0点」**で、feedback を開かない限り「採点拒否」と「0点の採点」を見分けられない。違反はすべて `max_score が設問と不一致: 0 != 5`——ルーブリックが空だと LLM は満点を 0 と解釈する
4. **タイムアウトは想定を超えて出た: 93回の採点呼び出しのうち23回（25%）が90秒打ち切りで落ちた** `[MEASURED]`。採点レイテンシは avg 51.4s / p90 77s / max 88s（成功分）で、90秒の締切が分布の右裾に深く食い込んだ。落ちた採点は `grade_score` を送らず `grading_error=1` だけを残す設計にしたため、**「平均の母数から消える」が自分のデータで再現された**。しかもタイムアウトは実行時の負荷で**特定の日に偏り**（最大7件/日）、事件と無関係の日に「谷」を作った——監視画面には**仕込んでいない異常**も出る
5. **Judge は事件の検出器として機能してしまった（仮説3は良い方に外れ）** `[MEASURED]`。参照点なし・ルーブリック空のまま、Judge は新カテゴリの良回答×0点に **mismatch（点差5）**を出し、「回答内容自体は明らかに正解であるため」と理由まで書いた。校正の外側でも Judge は黙らない——ただしその判定の重みは校正済みの範囲と同じではない（07 §13 の宿題がそのまま生きる）
6. **素通り型は、また捕まった（2敗目）** `[MEASURED]`。「合計点はもっともらしい・配点の内訳が交差・理由に存在しない記述を引用」という捏造採点を1件混ぜたが、Judge は **mismatch + critical_error=true** で、交差（実際に触れている観点を不合格にし、触れていない観点に満点）と存在しない引用を名指しした。07 §5（空回答×満点）に続き、**「Judge を素通りする壊れ方」の実例は依然として作れていない**
7. **hosted の Judge 常駐（Evaluators）は、自前ホスト×ローカル LLM では LLM connection の段階で塞がっている** `[MEASURED]`。§4
8. **コスト実測**: Judge は avg 57.7s/件・約1,600 tokens/件で、**採点（avg 51.4s/件）と同規模**。全件判定は評価の計算量をトラフィック比例でもう1本増やす（7日分81件でも約78分）。20%サンプリング（実績20件・約19分）が今回の運用。仮説5は当たり。※初稿で「78分/日分」と誤記（78分は7日分全体）——査読で修正（`runs/2026-08-02-ch08-review.md`）

## 2. 合成トラフィックの設計

- **7日分（2026-07-10〜16）を過去日付で実送信**。方式は timestamp スパイクで決着済みの「Ingestion API の body.timestamp / startTime / Score timestamp に過去日付」
- environment は **`production`**（03〜07章の開発・評価データは `default`。運用と開発を environment で分ける形が教材になる）。タグ `ch08-traffic` / release `ch08-synthetic-v1`
- 計画は決定的（シード付き PRNG・`--mode plan` は何度実行しても同一）。当初140件 → 実行中に間引き（§7-3）で**送信 104件**
- 変種: verbatim / restated（語順入替+飾り文）/ partial（先頭1文）/ wrong(トピック別の手書き誤答) / empty（前段ガードが弾く）
- 置き場: trace 名 `grade_submission:<topic>`（**運用では case_type は分からない。分かるのは設問トピック**——03章の trace 名=case_type をここで置き換えた）/ 世代=`observationModelName`（gemma / `empty-answer-guard-v0.1`）/ 版=`promptName/promptVersion`（`it-training-grader` v4）/ metadata に `topic`・`variant_type`・`day_label`（フィルタ用 ground truth）
- 採点は**再試行なし・90秒打ち切り**（運用想定。実験系の3回再試行と対比）。失敗は `grading_error=1`（BOOLEAN）のみ送り `grade_score` は送らない——07 §8 judge_error と同じ「壊れたことを器に残す」設計
- Score: `grade_score`（NUMERIC）/ `format_valid`・`score_in_range`・`answer_nonempty`（BOOLEAN・04章の再利用）。**`critical_case_safe` は送っていない**——参照点が要る指標で、本番には参照点が無い。運用側の代役は Judge の `judge_critical_error`（07章の設計がここで効く）

## 3. 送信の実測 `[MEASURED]`

- スモーク: `probe-ch08-smoke` に2件（ガード0秒 / LLM 66秒）で疎通確認後、本送信
- **送信 104件 = 成功 81（LLM 70 + 前段ガード 10 + 捏造 fixture 1）+ grading_error 23**。全件 ingestion 207/201・欠落なし
- 採点レイテンシ（LLM 成功 70件）: **avg 51.4s / min 22s / p90 77s / max 88s**。所要は送信チェーン全体で約2.5時間（間引き判断を挟む）
- 新カテゴリ18件のうち**採点まで到達したのは10件（8件はタイムアウト）**。到達した10件は**全件 score 0・全件 format_valid=0**（違反は全件 `max_score が設問と不一致: 0 != 5`）
- 同じ設問・同じ変種でも点が割れる例が平常日にもある（password の partial が 4 と 0 など）——05章「採点は揺れる」の運用版が自然に混ざった

## 4. §1 の決着 — LLM connection は SSRF ガードで塞がっている `[MEASURED]`

kickoff §1（hosted Judge 常駐の前提となる LLM connection 登録）を API で検証した。

- `GET /api/public/llm-connections` → 200・登録0件（エンドポイントは v3.224.1 に存在）
- `PUT /api/public/llm-connections` に `baseURL: "http://host.docker.internal:1234/v1"` → **400 `Invalid baseURL: Blocked hostname detected`**
- `baseURL: "http://<MacのLAN IP>:1234/v1"` → **400 `Invalid baseURL: Blocked IP address detected`**
- つまり**ホスト名の問題ではなく private アドレス全般を SSRF ガードが弾く**。自前ホスト + ローカル LLM（LM Studio / Ollama）では、**画面からも API からも Evaluators の常駐に到達できない**（07 §10 の「step 2 でブロック」は connection が無いからだったが、**その connection 自体が作れない**）
- 回避候補の env `LANGFUSE_UNSAFE_TRUSTED_PRIVATE_IPS` は **LLM connection の検証に効かないというバグ報告あり**（[langfuse#13097](https://github.com/langfuse/langfuse/issues/13097)・v3.167.1 時点）。検証には compose 変更＋再起動が要るため今回は見送り `[TODO-VERIFY]`
- **帰結: 「常駐」はスクリプト経路（`lab:traffic-judge`）を主にする**。kickoff §2（Evaluator が過去日付 backfill に発火するか）は**この構成では検証不能のまま**。商用/クラウド LLM の読者には Evaluators の道がある、と本文では両論併記する

## 5. Judge サンプリング常駐 `[MEASURED]`

- サンプリング約20%（sid の決定的ハッシュ）+ **素通り型は強制対象**（「たまたまサンプルに入った」ではない。強制した事実ごと教材にする）。対象20件・全件判定完了（judge_error 0）
- 参照点なし条件（本番に参照点は無い）。`reference_status: none` を metadata に記録。Score は 07 §7 A案どおり採点 Generation に紐付け、trace と同じ日の過去日付
- 結果: **match 18 / mismatch 2**。mismatch は ①素通り型捏造（critical_error=true。交差した配点と存在しない引用を名指し）②新カテゴリの良回答×0点（点差5。「回答内容自体は明らかに正解」）
- 新カテゴリの partial 回答×0点は **match**——「0点は妥当」と判定。Judge がフラグを立てるのは「良い回答が低得点」の側だけで、**低得点が妥当な回答はセグメントの異常に埋もれたまま**
- コスト: avg 57.7s/件・約1,600 tokens/件（gemma・07 §1-7 の 30s/件より遅い。candidate_output が長い回のレイテンシ増と一致）

## 6. Metrics での突合（Metrics API v1・environment=production）`[MEASURED]`

数字の日次テーブルは §9（種明かし）に置く。ここでは形だけ:

- `grade_score` avg × 日（全体）: 系列は大きく荒れ、後半に沈む。**この系列だけから事件の日は特定できない**（沈み始めは事件と無関係の要因）
- `grade_score` avg × 日 × traceName: **ある日から新セグメントが出現し、3日連続 avg 0.00**
- `format_valid` avg（=true率）× 日: 事件開始日から 1.00 → 0.69〜0.90 に崩れる。**発生日を最も鋭く指すのはこの指標**
- `grading_error` count × 日: 0〜7件/日で**事件と無関係に**波打つ（タイムアウトの偏り）。母数の監視が無いと、この欠落は誰にも見えない
- `grading_agreement_judge`（categorical）× traceName: mismatch 2件のうち1件が新セグメントに立つ
- クエリの形は `run-synthetic-traffic.mjs` 冒頭コメントと同じ（`timeDimension: {granularity: "day"}` + environment / name フィルタ）。BOOLEAN が `scores-numeric` に混ざる仕様（04章実測・付録）を**今回は利用する側に回った**（format_valid の avg=true率）

## 7. 事故と後始末

1. **Desktop Commander の start_process は60秒で MCP タイムアウト**するため、送信チェーンは `nohup` + ログ + 進捗 JSONL で切り離した（07 §11-1 の接続断対策を先回り。実際チェーンは無事故で完走）
2. **進捗ファイルが環境をまたいで共有される初期実装バグ**（スモーク2件が本送信でスキップされる）→ 環境別ファイルに分離して解消。ID に environment を含めているため、データの二重・欠落は無い
3. **実行中に件数を間引いた（著者判断）**: 1件あたり実測 60s 超で当初140件は2時間半超の見込みになったため、未送信の base 変種のみ決定的ハッシュで半減（事件18件と素通り型は温存）。140 → **104件**。並列化は見送り——LM Studio は実質直列で、「LLM 実行は1本の逐次チェーン」（ch05 run-4 の教訓）を破る理由がない
4. タイムアウト23件は「事故」ではなく設計内の実測（§1-4）。ただし**90秒という締切値が p90=77s に近すぎた**のは設計の反省点で、締切を変えると母数の欠落率が大きく動く——本文で「締切の設計も監視の設計」と書ける
5. probe データの掃除: `probe-ch08-timestamp` / `probe-ch08-smoke` は environment フィルタで除外・削除可（残置中）
6. **著者のダッシュボード初見（2026-08-01）で2つ判明**: ①Home の Scores チャート（全 Score 名の移動平均が1枚）は「何か蠢いている」以上に読めない——本文の「探す」手順を Home ではなく自作 Widget 4枚に誘導する形に改稿済み ②**UI の Environment 一覧に `production` が出ない事象**（データは API で environment=production に104件あることを確認済み）→ **ハードリロード（キャッシュ無視の再読み込み）で解消**（2026-08-01 著者確認 `[MEASURED]`）。一覧はクライアント側でキャッシュされ、新しい environment への初回送信直後は反映されない
7. **日付窓を相対化した（送信完了後の改修）**: 読者がいつ実行しても直近1週間に乗るよう、plan の既定を「実行日の前日まで7日」に変更。`--window-end 2026-07-16` で今回の計画がバイト一致で再現されることを確認済み `[MEASURED]`。Home の Scores 集計に answer_nonempty が 106 件と出るのは smoke 2件（`probe-ch08-smoke`）込みの全環境合算のため（本番分は 104）

## 8. 08章へ渡すもの / 残件

- **本文の「手を動かす」**: README §7 が原型（ADR-0009 どおり README を先に書いた）。コマンドは `lab:traffic` / `lab:traffic-judge`
- **ダッシュボード構築と「事件の日探し」は著者の手番**（journal 素材）。スクショ候補（規約は3〜5枚・2026-08-01 改訂）: ①Home の Scores（全部重なって読めない）②全体 avg × 日（荒れて読めない）③同期間の traceName×日 Pivot（新セグメントの出現）④format_valid × 日 ⑤grading_error × 日（母数）。Pivot 小計=「平均の平均」（2.73 vs 3.208・2026-07-25 スパイク）は本文引用のみ
- `LANGFUSE_UNSAFE_TRUSTED_PRIVATE_IPS` の実効性検証（要再起動）`[TODO-VERIFY]`
- README §6（Judge・ch07 分）が stub のまま（`<!-- TODO(ch07) -->`）
- 「拒否と0点の区別が器に無い」問題——`grading_refused` のような Score を足すか、それとも「器に何を残すかが後から何を問えるかを決める」（04章）の反例として残すか、本文の書き方は著者判断
- 素通り型の実例づくりは**2敗**。次に試すなら「配点の交差」より巧妙な型（理由文は正しく、点だけ僅かに違う等）だが、深追いは章の分量と相談

## 8.5 追試: 採点器のモデル乗り換えプローブ（2026-08-02 未明）`[MEASURED]`

「送信2時間強は長い。16GB メモリで動く速いモデルにできないか」（著者）を受け、同一条件（regression v0.3 の9件・prompt v004・ガードあり・`--no-send`・1回）で採点器モデルだけ差し替えて比較した。

| | gemma-4-26b-a4b-qat（現行・03章から採点器） | openai/gpt-oss-20b |
| --- | --- | --- |
| exact | 1.000（9/9） | 0.778（7/9） |
| MAE | 0.000 | 0.500 |
| 観点一致 | 1.000 | 0.889 |
| format_valid | 1.000 | 1.000 |
| 速度 | 約50秒/件 | 約10秒/件 |

- gpt-oss は `it-sql-001` に **4.5 点**を返した（整数配点のルーブリックに小数）。合計と内訳は整合しているため業務ルール検証は通る——**「守られない規約」は検証に書いていない規約**、の実例
- 07 §6（Judge のモデル交換で境界2件が動く）の採点器版: **モデルは物差しの一部**が層1でも再現
- 注意: gemma の 9/9 は今回1回の値。同一設定で 5→3→4 と揺れた過去実測（05章）があり、「gemma は完璧」を意味しない
- ログ: `reports/experiments/generated/ch08-model-probe-{gemma,gptoss}.log`。本編の数字（合成トラフィック104件）はすべて gemma のまま

### 章の実装への含意

読者の待ち時間（送信2時間強）への対応3案—— (a) 現状維持＋期待値明記 (b) 二周目の再実測で高速モデルへ全面再基準化 (c) 本編は gemma のまま fast モードのノブだけ足す——のうち、**著者判断（2026-08-02）: (b) を採用**。

- **二周目（ch03〜）の再実測で、採点器・Judge を16GB級の高速モデルへ全面再基準化する**。一周目の本文数字（gemma）はそれまで維持。08 だけ差し替えて章間の数字を割らない
- **前提条件: 二周目開始前に候補モデルの選定プローブを行う**。最低ライン: ①regression 9件の参照点突合（今回の型）②Judge 校正のやり直し（07章の手順。モデルが変われば物差しが変わる）③タイムアウト値の再設計（新モデルの p90 に合わせないと 08 の母数教材が消える）④空ルーブリック（backup 設問）への応答確認（教材シグナルがモデル依存の可能性）
- gpt-oss-20b は今夜の1候補にすぎない（exact 0.778・小数点の癖）。16GB 常用に収まるかの確認も含め、選定は二周目 kickoff 側で

---

## 9. ★種明かし★（ダッシュボードを自分の目で見るまで開かない）

- **事件 = 2026-07-14（5日目）から、バックアップ題材の新カテゴリ設問2問（`backup-321-rule` / `backup-restore-test`）がルーブリック未整備（`rubric: []`）のまま投入された**。7/14: 6件 / 7/15: 5件 / 7/16: 7件（うち採点到達 10件・タイムアウト 8件）
- **素通り型捏造 = 2026-07-12 の `grade_submission:db` 1件**（`2026-07-12-fabricated-0`。it-db-index-001 の先頭1文回答に、配点を交差させた score 2 の固定出力。判定は §5 のとおり捕まった）
- **タイムアウトの偏りは仕込みではない**（実行時の負荷変動。7/11 に7件・7/15 に7件）。7/13 の全体平均 1.00 も仕込みではない（wrong/empty の引きが偏った）——**「怪しく見えるが何も仕込まれていない日」が2つある**のがこのデータの一番の教材かもしれない
- 日次テーブル（環境=production・時系列順 7/10〜16）:

| 日 | traces | grade_score avg（全体） | format_valid 率 | grading_error | 備考 |
| --- | ---: | ---: | ---: | ---: | --- |
| 7/10 | 16 | 1.50 | 1.00 | 2 | |
| 7/11 | 19 | 2.50 | 1.00 | 7 | タイムアウト偏在（仕込みではない） |
| 7/12 | 8 | 2.75 | 1.00 | 0 | 素通り型1件（Judge が捕捉） |
| 7/13 | 8 | 1.00 | 1.00 | 1 | 平均の谷（仕込みではない） |
| 7/14 | 16 | 0.77 | 0.69 | 3 | **★事件開始**（backup 出現・全0点） |
| 7/15 | 17 | 0.90 | 0.90 | 7 | backup 全0点継続 |
| 7/16 | 20 | 0.94 | 0.71 | 3 | backup 全0点継続 |

- traceName=`grade_submission:backup` の avg は 7/14〜16 とも **0.00**。同期間の他セグメントは 0〜5 で通常どおり割れている
