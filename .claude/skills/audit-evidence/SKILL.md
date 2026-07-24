---
name: audit-evidence
description: Audit an article, chapter, Context Pack, topic brief, or report for Claim-to-source fit, locator integrity, freshness, primary-source preference, measured evidence, and Source material publication boundaries. Use before publication.
argument-hint: "<artifact-path>"
disable-model-invocation: true
allowed-tools: Read Grep Glob WebFetch WebSearch Bash(node scripts/check-sources.mjs) Bash(node scripts/check-source-materials.mjs) Bash(node scripts/check-ontology.mjs) Bash(node scripts/check-contexts.mjs)
---

Audit evidence for: $ARGUMENTS

Use `archive/harness/rubrics/evidence-audit.json`.

## Procedure

1. Identify load-bearing externally verifiable claims and measured claims.
2. Extract source IDs, links, evidence labels and references to reports.
3. Confirm every source ID exists in the registry.
4. Open the relevant Claim and locator, then the saved material or original source where exact behavior or freshness matters.
5. Prefer official Langfuse docs/SDK/GitHub for product behavior and primary papers for research findings.
6. Check that the source actually supports the wording; topic relevance alone is insufficient.
7. For `[MEASURED]` claims, require a report, dataset/prompt versions and reproducible command.
8. Identify inference stated as fact, stale UI details, secondary-only sourcing, omitted counterevidence and publication-scope violations.
9. Check that translations and extracts retain `derived_from`, and that public artifacts have a recorded basis.
10. Run the source, corpus, knowledge and context checks.

## Output

Return a table:

| Claim | Evidence | Fit | Freshness | Severity | Correction |

Then list blocking issues, acceptable uncertainties and sources that should be reverified immediately before publication.

Do not modify the artifact during an audit unless explicitly asked.
