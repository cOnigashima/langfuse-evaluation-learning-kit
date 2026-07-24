---
name: ingest-source
description: Register or refresh an external document, video, paper, or practical article, decide its public/private/metadata-only storage policy, and connect captured or translated materials to its Source card and Source ID directory. Use when the user provides a URL, asks to add research material, requests a transcript, or wants a local source copy.
argument-hint: "<URL or source description>"
disable-model-invocation: true
allowed-tools: Read Grep Glob Write Edit WebFetch WebSearch Bash(node scripts/check-sources.mjs) Bash(node scripts/check-source-materials.mjs) Bash(node scripts/build-source-index.mjs)
---

Ingest this source: $ARGUMENTS

## Required workflow

1. Read `research/method.md`, `research/source-quality.md`, `research/copyright-and-citation.md`, `research/source-card-template.md`, and `research/sources/materials/README.md`.
2. Search `research/sources/registry.json` and existing cards before adding anything. Refresh an existing source instead of duplicating it.
3. Open the actual source. Search snippets are discovery aids, not evidence.
4. Prefer a primary or official source. If the input is secondary, record that and look for the primary source it references.
5. Assign an ID consistent with the registry. Do not rename existing IDs.
6. Add or update the registry entry with exact URL, kind, publisher, language, authority, status, topics, retrieval date, verification date and notes.
7. Create or update `research/sources/materials/<SOURCE_ID>/manifest.json`. Record rights as `unassessed` until a basis is checked. Choose:
   - `public`: only when redistribution and, for translations, translation publication have a recorded basis
   - `private`: local research artifact under the Source ID directory's `private/`
   - `metadata-only`: do not capture content
8. Keep original, snapshot, transcript, extracted text, translation, and annotation as separate artifacts. Every derived artifact must name its direct parent with `derived_from`.
9. Create a Source card under the correct category. Write an original Japanese summary; store full source material or working translations in the Source ID directory, not in the card.
10. Separate `[OFFICIAL]` / `[SOURCE]`, `[INFERENCE]`, `[OPINION]`, and unresolved questions.
11. State which Claim, Concept, topic, chapter, lab or decision the source helps with.
12. Set `status: reviewed` only after inspecting the actual source. Capturing or translating a source does not automatically review it.
13. Run:

```bash
node scripts/check-sources.mjs
node scripts/check-source-materials.mjs
node scripts/build-source-index.mjs
```

## Output

Report:

- created or updated source ID
- registry, card and manifest paths
- artifact storage scope and rights basis
- three most important supported claims
- staleness, translation or redistribution caveats
- remaining evidence gaps
- check results

Do not edit Zenn chapters as part of source ingestion.
