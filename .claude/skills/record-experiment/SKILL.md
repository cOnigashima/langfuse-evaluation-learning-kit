---
name: record-experiment
description: Turn an experiment definition and measured output into a reproducible report and decision record. Use only after the experiment has actually run.
argument-hint: "<experiment-id>"
disable-model-invocation: true
allowed-tools: Read Grep Glob Write Edit Bash(node scripts/check-datasets.mjs) Bash(node scripts/check-all.mjs --base)
---

Record experiment: $ARGUMENTS

## Preconditions

- A definition exists under `experiments/definitions/` or the user supplies equivalent conditions.
- A measured output exists under `reports/experiments/generated/`, a Langfuse export/screenshot record, or an explicit command can reproduce it.
- Do not manufacture missing metrics.

## Create or update

1. `reports/experiments/<id>.md`
2. optional machine-readable JSON beside it
3. `reports/decisions/<date>-<decision>.md` when an adoption decision was actually made

Use the templates in `my_learning_notes/templates/` and the rubric in `archive/harness/rubrics/experiment-report-quality.json`.

## Required content

- dataset/version/split
- task/prompt/model/evaluator versions
- command and commit when available
- primary, guardrail and diagnostic metrics
- representative success and failure case IDs
- alternative explanations and dataset limitations
- explicit decision: accept, reject, or needs-more-evidence
- next experiment

A small synthetic experiment may justify a learning decision, not production-readiness claims.
