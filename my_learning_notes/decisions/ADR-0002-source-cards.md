# ADR-0002: 外部資料は全文保存せず Source card 化する

- Status: superseded by `ADR-0004-source-materials-ontology-context-harness.md`
- Date: 2026-07-24

## Decision

外部資料は URL、書誌情報、取得日、要約、重要論点、使いどころ、未解決点を Markdown に保存する。全文 HTML、記事本文、動画字幕は公開リポジトリへ原則コミットしない。

## Rationale

- 著作権と更新追従
- AI の入力を整理し、根拠を追跡する
- 単なる収集でなく、何に使う資料かを明確にする

## Superseded

Source card だけでは、原文位置、字幕、作業訳、概念間の関係、記事ごとの Context Pack を保持できない。
以後は `ADR-0004` の公開範囲別コーパスを正本とし、Source card は人間向けの短い読書メモとして残す。
