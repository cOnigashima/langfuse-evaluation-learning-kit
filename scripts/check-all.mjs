#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { argv, execPath } from "node:process";
import { fromRoot } from "./lib/fs-utils.mjs";

const baseOnly = argv.includes("--base");
// 2026-08-12: check-datasets / check-prompts とローカルラボの smoke test を削除。
// labs・datasets・prompts の正本は eval-lab（ADR-0009）に一本化し、learning-kit 側の複製を撤去したため。
const checks = [
  "check-sources.mjs",
  "check-source-materials.mjs",
  "check-ontology.mjs",
  "check-contexts.mjs",
  "check-zenn.mjs",
  "check-local-references.mjs",
];

let failed = false;
for (const script of checks) {
  console.log(`\n== ${script} ==`);
  const result = spawnSync(execPath, [fromRoot(`scripts/${script}`)], {
    cwd: fromRoot("."),
    stdio: "inherit",
  });
  if (result.status !== 0) failed = true;
}

if (!baseOnly)
  console.log(
    "\nBase checks complete; package-level typecheck/test are run by npm script after this command.",
  );
if (failed) process.exitCode = 1;
else console.log("\n✔ all base checks passed");
