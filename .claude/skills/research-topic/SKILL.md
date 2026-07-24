---
name: research-topic
description: Synthesize registered sources for one Langfuse/LLM-evaluation topic into questions, agreements, disagreements, practical decisions, and evidence gaps. Use before writing a chapter or planning a lab.
argument-hint: "<topic-slug>"
disable-model-invocation: true
allowed-tools: Read Grep Glob Write Edit WebFetch WebSearch Bash(node scripts/check-sources.mjs)
---

Research topic: $ARGUMENTS

## Scope

Work in `research/topics/$ARGUMENTS/`. If the slug is ambiguous, inspect the existing topic directories and use the closest match; do not create a new taxonomy casually.

## Workflow

1. Read the topic's `questions.md`, `source-map.md`, `brief.md`, and `lab-plan.md` if present.
2. Read the relevant registry entries and source cards. For current product behavior, re-open official sources when verification is material.
3. Answer the existing questions first. Do not expand the topic merely to appear comprehensive.
4. Update the brief using these layers:
   - official/product behavior
   - primary research findings
   - measured repository evidence
   - author design judgment
   - unresolved questions
5. Compare sources. Record disagreement, scope differences, version differences and missing evidence.
6. Convert abstract claims into a minimal lab plan: what to click/run, expected observation, failure case, and report location.
7. Update `source-map.md` with source IDs and the exact question each source supports.
8. Do not fabricate a UI result or experiment. Mark it `[TODO-VERIFY]` until a report exists.
9. Run `node scripts/check-sources.mjs`.

## Completion criteria

A topic is ready for chapter drafting when:

- every load-bearing product claim has an official source
- major research limitations use primary papers where possible
- there is at least one concrete local/UI exercise
- expected failures and unknowns are visible
- the brief can be explained without opening every source

Return changed files, key conclusions, evidence gaps and the next lab.
