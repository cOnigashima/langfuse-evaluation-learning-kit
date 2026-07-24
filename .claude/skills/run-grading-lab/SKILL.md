---
name: run-grading-lab
description: Reproduce the synthetic IT-training grading lab, inspect metrics and representative failures, and prepare evidence for an experiment report. Use after changing data, scoring logic, prompts, or metrics.
argument-hint: "[experiment-definition or dataset]"
disable-model-invocation: true
allowed-tools: Read Grep Glob Bash(node scripts/check-datasets.mjs) Bash(node labs/grading-assistant/src/run-local-experiment.mjs *) Bash(npm run test) Bash(npm run typecheck)
---

Run the grading lab. Optional context: $ARGUMENTS

## Workflow

1. Read `labs/grading-assistant/README.md`, dataset card, annotation guideline, experiment definition and metric definitions.
2. Run `node scripts/check-datasets.mjs`.
3. Run the local experiment with `--no-write` first.
4. Verify at least three representative cases by reading input, expected output and generated output:
   - a normal success
   - a semantic or boundary failure
   - a critical failure
5. Check whether aggregate metrics hide a critical case.
6. If the run is intended to be recorded, rerun without `--no-write`, inspect generated files, then copy a reviewed report into a versioned path. Do not commit raw generated output blindly.
7. If dependencies exist, run tests/typecheck. Do not install or call external APIs unless requested.

## Report

Separate:

- `[MEASURED]` command and exact metrics
- failure case IDs
- interpretation
- what the experiment does not prove
- data or rubric issues
- next hypothesis

Never modify adjudicated labels merely to improve metrics.
