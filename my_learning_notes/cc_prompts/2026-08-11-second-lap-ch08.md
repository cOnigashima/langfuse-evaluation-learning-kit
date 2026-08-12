# ch08 二周目キックオフ — 契約ベース書き起こし（Monitoring）

作成 2026-08-11・改訂2版（初版は進め方を誤読して「共作モード」としていた。正: **このセッションは AI が書き切る**。著者が触って学ぶ共作ラップは、ch08 まで書き切った後に 06・07・08 に対して行う——プロジェクトメモリ `authoring-retrospective.md` 参照）。**規範は AUTHORING §0 章契約（ADR-0012）が最上位**。テンプレ: 困りごと → できること → 操作 → 組み込むなら → 埋め方（任意）→ 深掘り（任意）。分量目安1万字。旧 draft は**通読しない**（採石場としてのみ引く）。

## このセッションの役割分担（2026-08-11 著者決定）

- **AI がこの章を書き切る**（書き起こし＋実測の再走・転記まで）。著者の手番は、中心の問いの合意と著者判断事項への回答、journal のみ。検品パスや FB台帳の消化を著者に求めない
- 書き切った後、著者は本文を読みながら自分で触って学ぶ（共作ラップ）。そのため**本文は「読みながらそのまま操作できる」ことを最優先**に書く（6点セット・UI 主軸）

## 文体（ch06 で2度事故った。最初に読む）

- **書く前に `.claude/skills/ja-style/SKILL.md` と AUTHORING §7 を読む。納品前に型照合パス（文単位）を必ず実行する**
- ダーシ原則禁止・決め台詞やタメの前置き禁止・妙な抽象語禁止・簡潔優先。基準サンプル＝著者の書き直し例（`runs/2026-08-10-ch06-author-fb-style.md`）
- 用語の呼び分け: **採点器**（答案に点を付ける側）／**evaluator**（答え合わせ役）／**Judge**（採点を評価する LLM）。加えてこの章は **Observability / Monitoring** の区別が効く（定義は全体像の章にあり。重複させず整合させる）

## 構成方針（UI 主軸）

「Langfuse の UI でできることを先に全部見せ、足りない部分だけスクリプトで埋める」（著者FB 2026-08-10 の昇格）。この章では:

- 主役は **Dashboards / Widgets / Home の Scores**。読者が画面で事件を見つける章にする
- スクリプトが要る理由はこの章では明確に2つ: ①合成トラフィックの生成・送信は UI にない ②UI Evaluator の常駐は project の LLM connection が前提で、**ローカル LM Studio は SSRF ガードで登録不可** `[MEASURED]`（読者基準16GB。ch06 UI 棚卸しでスクショ済み）
- v4 実測済みの罠: **metadata は Widgets の breakdown 次元に使えない**（フィルタは可・上流 #12614）／Metrics API の次元名は `promptName` / `promptVersion`

## セッションの前提

- フォルダ2つ接続（執筆リポ＋eval-lab）。操作・実行・labs 編集は eval-lab 側（ADR-0009）
- 出力: `books/langfuse-evaluation-notes/08-monitoring.md`（現在 placeholder）
- CONTEXT / AUTHORING / REVISIONS へ書き戻す前に必ず現物を再読（並行上書き事故歴あり。読み取りは Desktop Commander 直読み推奨・パッチ編集）
- 環境: Langfuse v4.1.0 フレッシュ・採点 LLM=`gemma-4-e4b-it-mlx`（ADR-0010）・trace 名はラボ=`grade_submission:<case_id>`／本番シム=topic で割る（A案）
- 章順 ADR-0013: この章は**最終章**（第3部後半）。改善ループの動線はここで閉じる（FB-8）。**Judge の章（LLM-as-a-Judge）の二周目は未実施のまま本章が先行する**。他章参照は番号でなく章名で。Judge への依存は「サンプリング判定に使う」最小限にとどめ、校正の詳細は Judge の章へ送る
- 長時間 run の定石: Desktop Commander start_process は60秒でタイムアウトするため `nohup`＋ログ＋進捗 JSONL（handoff §5）

## 再実測（v4 にはこの章のデータが無い）

- v4 はフレッシュ導入のため、旧環境の合成トラフィック104件は存在しない。**`npm run lab:traffic` の再送信（`--window-end` で日付窓固定・7日分）をセッション内で AI が実施する**
- 送る前に ch08 固有の検証2項目（CONTEXT 次の一手 0 に記載済み）: ①**タイムアウト値を gemma-4-e4b-it-mlx の p90 に合わせて再設計**（旧90秒は旧モデル前提。合わないと「タイムアウトが母数から消える」教材が消える） ②**空ルーブリック（backup 設問）への応答確認**（事件のシグナルがモデル依存の可能性）
- 旧実測値（104件・タイムアウト23件25%・format_valid 1.00→0.69 など）は**すべて旧モデル×v3.224.1**。数字は一致しない前提で、物語ではなく実測に合わせて書く
- Judge サンプリング（`lab:traffic-judge`）も同様に再走。judge-v001 の校正値は Judge の章の再実測待ちのため、本章では「検収済みの Judge を使う」前提だけ置き、数値の再掲は最小限に

## 採石場（通読禁止・実測値/コマンド/画面/表のみ）

- `runs/2026-08-01-ch08-monitoring.md`: §9 種明かし・§8.5 モデルプローブ・§7-6 env 一覧キャッシュ・§4 SSRF ガード
- `handoffs/2026-08-02-ch08-session.md`: スクショレシピ（Widget①〜④＋Home）・journal の問い4つ・So What 候補・チャット退避の小ネタ（Home の Scores 列の意味・レイテンシ分位点と締切90秒の関係）
- `runs/2026-08-02-ch08-review.md`（AI 査読。blocking の単位誤りは修正済み）
- `archive/langfuse-evaluation-notes-draft/08-monitoring.md`（旧 draft。「素の使い方（Widget）」「探す」「ループを閉じる」まで書けている）
- eval-lab: `run-synthetic-traffic.mjs`／`run-traffic-judge.mjs`／`fixtures/ch08-traffic.mjs`（★種明かし含む）／README §7

## 章固有ミッション

- 中心の問い（案・著者と合意してから）: 全部は見ていられない。何を全数で見張り、何をサンプルで深読みするか
- 山場: **事件の日を Dashboards で見つける**。データを整え、Widget の組み方をレシピ通り本文化し、事件がグラフに現れるところまでセッション内で確認する（handoff §4 のレシピ。Widget 作成画面の実際の UI 文言もここで確定させ、本文の `TODO(measure)` 2箇所を消す）
- スクショ: 可能なら ch06 の `scripts/ui-inventory.mjs`（Playwright）を再利用して AI が撮る。撮れない分は著者手番として一覧を残す（原本 `assets/ch08/` → 確定版 `/images/ch08/`）
- So What 候補（AI の叩き台・採否は著者）: 検知は全数の安い指標（コードのガード）がやり、説明はサンプルの高い指標（Judge）がやる
- journal の問い4つは handoff §4（著者のみ・`journal/2026-08-11-ch08.md`）
- 分量: 1万字目安。ダッシュボード項目の網羅に走らない（読者の関心が続くか基準）

## 出口

1. 本稿 08 が「読みながらそのまま操作できる」状態で完成していること（クローズ判定は後日、著者が共作ラップで触りながら行う）
2. CONTEXT 二周目トラッカー 08 行を更新（現物再読の上・パッチ編集）。journal は著者手番として残す
3. labs 修正が入ったら eval-lab `.authoring/HANDOFF.md` へ
4. ch06 の残（スクショ・journal・v4 再構成）や Judge 章 kickoff の改訂と混ぜない。別の手番として管理
5. ch08 完了後の順路: 06・07・08 の共作ラップ（著者が触って学ぶ）→ 記事・本の構成の再考（`authoring-retrospective.md`）
