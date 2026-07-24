---
name: write-zenn-chapter
description: Draft or revise one Japanese Zenn chapter using registered sources, topic briefs, local code, and measured reports. Use only after research and a concrete practice plan exist. Never invent personal experience.
argument-hint: "<chapter-path or topic-slug>"
disable-model-invocation: true
allowed-tools: Read Grep Glob Write Edit Bash(node scripts/check-zenn.mjs) Bash(node scripts/check-sources.mjs) Bash(node labs/grading-assistant/src/run-local-experiment.mjs *)
---

Write or revise: $ARGUMENTS

## Before writing

Read:

- `authoring/chapter-template.md`
- `authoring/style-guide-ja.md`
- `authoring/anti-ai-smell-checklist.md`
- `authoring/definition-of-done.md`
- matching `research/topics/<topic>/` files
- relevant source cards
- relevant `reports/learning/`, `reports/experiments/`, and `reports/decisions/`

## Chapter shape

Use a problem-driven order where possible:

1. the concrete question/problem
2. why the current approach cannot answer it
3. the Langfuse concept or operation introduced
4. code/UI/data steps
5. measured or explicitly planned result
6. what failed or remains ambiguous
7. author's judgment and trade-off
8. source links and next question

Do not force every heading when it harms flow, but all underlying information must exist.

## Evidence rules

- Use source IDs in HTML comments or working notes so provenance survives editing.
- Write “実際に確認した” only when a report or reproducible command exists.
- Label planned UI work as planned.
- Product behavior should come from current official Langfuse material.
- Research claims should use primary papers.
- Do not turn a source card into a close translation.

## AI-smell rules

Do not solve tone by adding slang or random sentence fragments. Remove generic prose by adding:

- a real case ID
- a command and result
- a failed hypothesis
- a rejected design option
- uncertainty
- a decision with consequences

## Finish

Run:

```bash
node scripts/check-zenn.mjs
node scripts/check-sources.mjs
```

Return a short change summary, evidence used, unverified claims and the next hands-on task.
