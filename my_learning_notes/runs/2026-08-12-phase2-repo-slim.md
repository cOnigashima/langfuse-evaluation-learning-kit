# Phase 2: experiments/・reports/ の撤去と参照解決の付け替え（2026-08-12）

Phase 1（labs/datasets/prompts の複製撤去、同日 commit `a0d6c78` 系）の続き。experiments/ と reports/ をリポジトリから消せる状態にして撤去した。実施は Cowork セッション（著者指示「いい感じに消せるようにしてほしい」）。

## 前提の確認

- 本文（05〜07）は既に「やってみる（**eval-lab リポジトリで**）」の書き方になっており、`labs/...`・`datasets/...`・`prompts/...` は**読者が clone する eval-lab 内の相対パス**として読める。同じ相対パスが eval-lab に実在することは checksum 走査で確認済み。→ **本文の書き換えは不要**だった
- 例外: ch01「リポジトリに同梱した」・ch03「このリポジトリは」は eval-lab を名指ししていない（8/02〜04 の版のため）。**次周回の ch01/ch03 で「eval-lab リポジトリ」呼びに揃える**（本文は今回触っていない）

## 移動一覧

| 元 | 先 | 理由 |
|---|---|---|
| `experiments/`（README・metrics・templates・definitions） | eval-lab `experiments/` | 実験の定義・計画は実行リポジトリへ（ADR-0009 の延長） |
| `new-experiment.mjs`（旧 scripts 直下・experiment:new） | eval-lab `scripts/` | 上と同じ。npm script も eval-lab 側 package.json へ移設 |
| `reports/learning/` 3本 | `my_learning_notes/reports/learning/` | 執筆側の分析レポートのため authoring ノート配下へ |
| `reports/experiments/generated/` 残り5点（local-baseline-latest.{json,md}・broken-*.jsonl・make-rubric-revisions-ch05.mjs） | `archive/reports-generated-v3era/` | 旧環境の実測証拠（再生成不可）。凍結保管 |
| 抜け殻（experiments・reports の残骸と new-experiment.mjs） | `_to_delete/2026-08-12-dedupe/` | 著者が最終削除 |

（同フォルダの 41 本の実験生成 JSON は同日先行で `archive/reports-generated-v3era/` へ。README あり）

## 編集一覧

- `scripts/check-local-references.mjs`: 実在確認に2段のフォールバックを追加。①移動マップ（`reports/learning/` → `my_learning_notes/reports/learning/`）②eval-lab フォールバック（labs・datasets・prompts・experiments・reports/experiments/・scripts で始まる参照は兄弟 checkout の eval-lab で実在確認）。**凍結記録（runs/journal/journeys/旧ADR）内の旧パスは書き換えない**方針の裏付けがこれ
- 生きている文書4本の `reports/learning/` パスを更新: AUTHORING.md §6.6・CONTEXT.md・SEEDS.md・templates/journal-chapter.md（各1箇所）
- package.json: KIT から `experiment:new` を除去、eval-lab へ追加

## 残課題

- ~~ch01/ch03 の「このリポジトリ」表現の eval-lab 呼び統一~~ → **同日実施（著者指示「次周回と言わずにやれ」）**: 00 で命名を1回（「本文では eval-lab リポジトリと呼びます」・GitHub リンク直前）、01 で3箇所（同梱データ・前提の clone・実行場所）、03 で1箇所（架空単価の主語）。04〜08 と 90 は該当なしを確認済み
- eval-lab 側 `docs/` に experiments/ の位置づけ1行（任意）
- `_to_delete/` の最終削除は著者

## 追記（同日・著者判断）

- `archive/reports-generated-v3era/`（実験生成 JSON 41本+証拠5点+README）は凍結でなく**削除**とし、`_to_delete/2026-08-12-dedupe/reports-generated-v3era/` へ移動した。実測の裏付けは runs/ の記録本文で足りるという判断
