---
name: build-learning-packet
description: Build and inspect a topic learning packet plus a bounded article Context Pack from selected Sources, Claims, Concepts, Relations and reports. Use after topic research and before chapter drafting or revision.
argument-hint: "<topic-slug>"
disable-model-invocation: true
allowed-tools: Read Grep Glob Bash(node scripts/build-topic-packet.mjs *) Bash(node scripts/build-context-pack.mjs *) Bash(node scripts/check-sources.mjs) Bash(node scripts/check-ontology.mjs) Bash(node scripts/check-contexts.mjs)
---

Build a learning packet for: $ARGUMENTS

1. Confirm `research/topics/$ARGUMENTS/` exists.
2. Find matching definitions in `research/contexts/definitions/`. If none exists, report that a Context Pack definition is the next required artifact.
3. Run:

```bash
node scripts/build-topic-packet.mjs $ARGUMENTS
node scripts/check-sources.mjs
node scripts/check-ontology.mjs
node scripts/check-contexts.mjs
node scripts/build-context-pack.mjs <context-id>
```

4. Read `research/generated/$ARGUMENTS-packet.md` and matching `research/contexts/generated/<context-id>.md`.
5. Report rather than silently fix:
   - repeated or contradictory explanations
   - unanswered questions
   - source IDs with weak claim fit
   - abstract sections with no lab
   - labs with no measurable output
   - Claims, Concepts or reports irrelevant to the stated question
   - known disagreement or uncertainty omitted from the Context Pack
6. Suggest the smallest next action: source verification, Claim/Relation repair, local lab, UI operation, or chapter draft.

Generated packets are disposable composition. Edit topic files, Context Pack definitions, ontology records, or reports instead.
