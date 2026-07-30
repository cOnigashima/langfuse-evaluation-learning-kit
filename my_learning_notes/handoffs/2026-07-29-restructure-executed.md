# 引き継ぎ資料 — 2026-07-27〜29 セッション(Cowork): 構成再設計の実行

再設計の**決定**は `2026-07-27-eight-chapter-redesign.md`(マスタープラン)が正。この資料は「何を実行したか」の記録。

## 1. 起点

著者の違和感——「ch03・ch04 が意味不明。全体の流れに沿っていない。実務でこの人がどう導入し改善ループを回すかが大事なはず」——から議論。診断: **前書きは困りごと駆動を約束しているのに、旧04(Scores)・旧05(Monitoring)は Langfuse docs の目次順**だった(旧04自身が「この章の時点では、まだ痛くない」と自白/旧05は架空の1週間運用を捏造)。SCOPE の商業書の並び(問題発生順)が正しい順をすでに書いていた。

## 2. 決定(著者確定)

- **B+D+時間軸c**: 改善先行の並び+部構成+時間軸2本(実験の時間軸→06/運用の時間軸=合成n日分→08)
- 新構成: 01なぜ評価 / 02全体像(現状維持) / 03Trace / **04人間評価とScore** / **05Prompt管理** / **06Dataset&Experiment** / 07Judge / **08Monitoring(最終章)** / 付録Score仕様ノート
- コード evaluator は新04(器の最初の実例/軸3が04で揃う/ch07 の参照が保たれる)
- **05の調整は regression 9件のみ**(holdout を焼かない)
- 02章の層1表記は「03章で作り、第2部で改良する」

## 3. 実行済み(Step 1〜6 全完了)

| Step | 成果物 |
|---|---|
| 1 | マスタープラン(`2026-07-27-eight-chapter-redesign.md`) |
| 2 | journeys 張り替え: ch04(新規=旧06+旧04統合)/ch05(旧08移植)/ch06(旧09移植)/ch07(接続修正+Judge版管理受入)/ch08(旧05再設計)。旧原本は `journeys/superseded-2026-07-27/` |
| 3 | books: config.yaml 8章+付録 / 03の参照修正+ローカルLLM計測コラム化 / 新章scaffold 4本 / 01・02・journeys ch01-03・ONTOLOGY の旧番号参照を一括置換 / 旧5ファイルに案内ヘッダ |
| 4 | 旧04解体: Score器・コード・Config → 04-human-evaluation.md(実測込み rough-draft)/ 仕様の癖 → `90-appendix-score-spec.md`(新設)/ v003同一+3回ブレ → journeys/ch06 / configId決着 → 07 |
| 5 | GUIDE(8章マップ+§7.1)/ CONTEXT(全面更新)/ SCOPE(問題発生順一本化)/ AUTHORING §9 |
| 6 | `npm run check` ベースチェック全green / 旧番号参照スイープ残ゼロ(解体済み原本内のみ) |

## 4. 未解決・持ち越し

- **timestamp 検証** `[TODO-VERIFY]`: 過去日付で Trace/Score を送れるか。**08を回す前に最優先**(章の実装方式を左右)
- **ADR-0007 採番競合**: プロンプト正本問題(05)の旧予約 vs 再設計のADR化。著者判断
- **同名 Config の選び分け**: 「人間向けだけ名前を分ける」折衷を04で検討
- vitest が VM(linux-arm64)で走らない(rollup ネイティブバイナリ)。**Mac 側で `npm test` を一度確認**
- 旧5ファイルは削除可(Cowork から削除不可のため残置): books/ の `04-scores.md` `05-monitoring.md` `06-human-evaluation.md` `08-prompt-management.md` `09-datasets-and-experiments.md`
- 02の圧縮判断は08後に再訪(現状維持で確定済み)

## 5. 次にやること

`cc_prompts/2026-07-29-ch04-kickoff.md` を新セッションに渡して04を回す(CONTEXT.md「次の一手」と同内容)。
