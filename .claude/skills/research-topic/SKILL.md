---
name: research-topic
description: Synthesize registered sources and saved Source materials for one Langfuse/LLM-evaluation topic into questions, Claims, Concepts, Relations, disagreements, practical decisions, and evidence gaps. Use before building a Context Pack, writing a chapter, or planning a lab.
argument-hint: "<topic-slug>"
disable-model-invocation: true
allowed-tools: Read Grep Glob Write Edit WebFetch WebSearch Bash(node scripts/check-sources.mjs) Bash(node scripts/check-source-materials.mjs) Bash(node scripts/check-ontology.mjs)
---

Research topic: $ARGUMENTS

## Scope

Work in `research/topics/$ARGUMENTS/`. If the slug is ambiguous, inspect the existing topic directories and use the closest match; do not create a new taxonomy casually.

## Workflow

1. Read the topic's `questions.md`, `source-map.md`, `brief.md`, and `lab-plan.md` if present.
2. Read the relevant registry entries, Source cards, Source material manifests, Claims and Concepts. Use saved materials when available. For current product behavior, re-open official sources when verification is material.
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
8. Add reusable statements to `research/ontology/claims/*.jsonl`. Preserve evidence class, locator, report and Concept references.
9. Add only useful Concepts and Relations to `research/ontology/graph.json`. Every external Relation needs supporting Source IDs.
10. Record disagreements and scope limitations instead of forcing one canonical answer.
11. Do not fabricate a UI result or experiment. Mark it `[TODO-VERIFY]` until a report exists.
12. Run `node scripts/check-sources.mjs`, `node scripts/check-source-materials.mjs`, and `node scripts/check-ontology.mjs`.

## Completion criteria

A topic is ready for chapter drafting when:

- every load-bearing product claim has an official source
- major research limitations use primary papers where possible
- there is at least one concrete local/UI exercise
- expected failures and unknowns are visible
- reusable Claims and Relations retain provenance
- the brief can be explained without opening every source

Return changed files, key conclusions, evidence gaps and the next lab.
