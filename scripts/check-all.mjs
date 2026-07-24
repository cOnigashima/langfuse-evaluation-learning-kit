#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { argv, execPath } from "node:process";
import { fromRoot } from "./lib/fs-utils.mjs";

const baseOnly = argv.includes("--base");
const checks = [
  "check-sources.mjs",
  "check-source-materials.mjs",
  "check-ontology.mjs",
  "check-contexts.mjs",
  "check-zenn.mjs",
  "check-datasets.mjs",
  "check-prompts.mjs",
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

console.log("\n== local lab smoke test ==");
const lab = spawnSync(
  execPath,
  [
    fromRoot("labs/grading-assistant/src/run-local-experiment.mjs"),
    "--no-write",
    "--json",
    "--limit",
    "2",
  ],
  {
    cwd: fromRoot("."),
    stdio: "pipe",
    encoding: "utf8",
  },
);
if (lab.status !== 0) {
  failed = true;
  console.error(lab.stderr || lab.stdout);
} else {
  try {
    const parsed = JSON.parse(lab.stdout);
    if (parsed.aggregate?.count !== 2) throw new Error("unexpected smoke-test count");
    console.log("✔ local lab smoke test: OK");
  } catch (error) {
    failed = true;
    console.error(`✖ local lab smoke test: ${error instanceof Error ? error.message : error}`);
  }
}

if (!baseOnly)
  console.log(
    "\nBase checks complete; package-level typecheck/test are run by npm script after this command.",
  );
if (failed) process.exitCode = 1;
else console.log("\n✔ all base checks passed");
