# ADR-0003: 架空の社内 IT 研修・自由記述採点を共通ケースにする

- Status: accepted
- Date: 2026-07-24

## Decision

章を横断する実践ケースとして、架空の社内 IT 研修で自由記述回答を採点し、フィードバックを返すアプリを使う。

## Rationale

- Trace、Score、Annotation、Dataset、Experiment、Prompt Management と相性がよい
- 部分点、ルーブリック曖昧性、評価者不一致など実務的な問題が出る
- 実案件を特定せずに、著者の知見を一般化できる

## Guardrail

実際の会社、設問、回答、運用件数、システム構成を再現しない。すべて架空と明示する。
