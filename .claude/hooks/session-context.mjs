#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";

const root = resolve(process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
const git = spawnSync("git", ["status", "--short"], {
  cwd: root,
  encoding: "utf8",
});
const changed = git.status === 0 && git.stdout.trim() ? git.stdout.trim().split(/\r?\n/u).slice(0, 20) : [];

console.log(`Project reminder:
- Goal: learn Langfuse evaluation through sources, hands-on experiments, and Japanese writing.
- Do not fabricate UI operations, execution results, personal experience, or source support.
- Prefer official Langfuse docs/SDK/GitHub for product behavior and primary papers for research claims.
- Keep source facts, measured results, inference, and author opinion distinct.
- Track source artifacts and translations under research/sources/materials/<SOURCE_ID>/; unassessed material stays private or metadata-only.
- Build bounded Context Packs from Claims, Concepts, Relations, and reports instead of drafting from the whole corpus.
- Public data must remain synthetic. Never call an unadjudicated set "golden" without qualification.
- Before finishing, run the relevant pure-Node checks; use npm test/typecheck only when dependencies exist.
${changed.length ? `Current changed files (first ${changed.length}):\n${changed.join("\n")}` : "Working tree has no reported changes or Git is unavailable."}`);
