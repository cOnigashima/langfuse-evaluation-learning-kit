---
name: ingest-source
description: Register an official document, video, paper, or practical article as a source registry entry and an original source card. Use when the user provides a URL or asks to add research material. Never copy or translate the full source.
argument-hint: "<URL or source description>"
disable-model-invocation: true
allowed-tools: Read Grep Glob Write Edit WebFetch WebSearch Bash(node scripts/check-sources.mjs) Bash(node scripts/build-source-index.mjs)
---

Ingest this source: $ARGUMENTS

## Required workflow

1. Read `research/method.md`, `research/source-quality.md`, `research/copyright-and-citation.md`, and `research/source-card-template.md`.
2. Search `research/sources/registry.json` and existing cards before adding anything. Refresh an existing source instead of duplicating it.
3. Open the actual source. Search snippets are discovery aids, not evidence.
4. Prefer a primary or official source. If the input is secondary, record that and look for the primary source it references.
5. Assign an ID consistent with the registry. Do not rename existing IDs.
6. Add or update the registry entry with exact URL, kind, publisher, language, authority, status, topics, retrieval date, verification date and notes.
7. Create a source card under the correct category. Write an original Japanese summary; do not translate the whole page or transcript.
8. Separate `[OFFICIAL]` / `[SOURCE]`, `[INFERENCE]`, `[OPINION]`, and unresolved questions.
9. State which topic, chapter, lab or decision the source helps with.
10. Set `status: reviewed` only after you actually inspected the source. Otherwise use the registry's pending status convention.
11. Run:

```bash
node scripts/check-sources.mjs
node scripts/build-source-index.mjs
```

## Output

Report:

- created or updated source ID
- registry/card paths
- three most important supported claims
- staleness or copyright caveats
- remaining evidence gaps
- check results

Do not edit Zenn chapters as part of source ingestion.
