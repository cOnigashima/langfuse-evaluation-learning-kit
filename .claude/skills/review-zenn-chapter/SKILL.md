---
name: review-zenn-chapter
description: Review one Zenn chapter without automatically rewriting it. Finds unsupported facts, fabricated experience, missing hands-on evidence, weak pedagogy, and repetitive AI-like prose.
argument-hint: "<chapter-path>"
disable-model-invocation: true
allowed-tools: Read Grep Glob Bash(node scripts/check-zenn.mjs) Bash(node scripts/check-sources.mjs)
---

Review: $ARGUMENTS

Use `archive/harness/rubrics/zenn-chapter-quality.json` and `archive/harness/prompts/review-output-format.md`.

Read the chapter, matching topic files, source cards, reports, and authoring guidelines. Run the structural checks, but remember they do not prove accuracy.

## Find first

1. claims that need a source but have none
2. source IDs that do not support the sentence
3. “I tried/observed” claims with no report
4. current product behavior that may be stale
5. abstract feature description with no concrete case or operation
6. conclusions that ignore failed or critical cases
7. sections that are smooth but say only generic things
8. full-page-like translation or copyright risk

## Output only a review

Create no edits unless explicitly requested. Return:

- blocking findings
- non-blocking improvements
- evidence gaps
- strongest parts worth preserving
- exact checks run

Do not demand artificial personal anecdotes. The goal is traceable judgment, not personality theater.
