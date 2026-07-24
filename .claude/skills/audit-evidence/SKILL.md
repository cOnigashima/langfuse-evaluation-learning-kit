---
name: audit-evidence
description: Audit an article, chapter, topic brief, or report for claim-to-source fit, freshness, primary-source preference, and measured-evidence integrity. Use before publication.
argument-hint: "<artifact-path>"
disable-model-invocation: true
allowed-tools: Read Grep Glob WebFetch WebSearch Bash(node scripts/check-sources.mjs)
---

Audit evidence for: $ARGUMENTS

Use `harness/rubrics/evidence-audit.json`.

## Procedure

1. Identify load-bearing externally verifiable claims and measured claims.
2. Extract source IDs, links, evidence labels and references to reports.
3. Confirm every source ID exists in the registry.
4. Open the relevant source card, then the original source for claims where exact behavior or freshness matters.
5. Prefer official Langfuse docs/SDK/GitHub for product behavior and primary papers for research findings.
6. Check that the source actually supports the wording; topic relevance alone is insufficient.
7. For `[MEASURED]` claims, require a report, dataset/prompt versions and reproducible command.
8. Identify inference stated as fact, stale UI details, secondary-only sourcing and translation/copyright risk.
9. Run `node scripts/check-sources.mjs`.

## Output

Return a table:

| Claim | Evidence | Fit | Freshness | Severity | Correction |

Then list blocking issues, acceptable uncertainties and sources that should be reverified immediately before publication.

Do not modify the artifact during an audit unless explicitly asked.
