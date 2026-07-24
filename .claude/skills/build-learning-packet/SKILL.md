---
name: build-learning-packet
description: Build and inspect a combined learning packet from a topic's questions, brief, source map, and lab plan. Use after topic research and before reading or chapter drafting.
argument-hint: "<topic-slug>"
disable-model-invocation: true
allowed-tools: Read Grep Glob Bash(node scripts/build-topic-packet.mjs *) Bash(node scripts/check-sources.mjs)
---

Build a learning packet for: $ARGUMENTS

1. Confirm `research/topics/$ARGUMENTS/` exists.
2. Run:

```bash
node scripts/build-topic-packet.mjs $ARGUMENTS
node scripts/check-sources.mjs
```

3. Read `research/generated/$ARGUMENTS-packet.md`.
4. Report rather than silently fix:
   - repeated or contradictory explanations
   - unanswered questions
   - source IDs with weak claim fit
   - abstract sections with no lab
   - labs with no measurable output
5. Suggest the smallest next action: source verification, local lab, UI operation, or chapter draft.

The generated packet is disposable composition. Edit the four topic source files, not the generated packet.
