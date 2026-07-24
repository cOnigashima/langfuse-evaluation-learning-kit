#!/usr/bin/env node
import { argv } from "node:process";
import { extname } from "node:path";
import { fromRoot, readJson, walkFiles } from "./lib/fs-utils.mjs";

const id = argv[2];
if (!id) {
  console.error("Usage: node scripts/render-harness-scenario.mjs <scenario-id>");
  process.exit(1);
}
const files = await walkFiles(fromRoot("harness/scenarios"), (path) => extname(path) === ".json");
let scenario = null;
for (const path of files) {
  const candidate = await readJson(path);
  if (candidate.id === id) { scenario = candidate; break; }
}
if (!scenario) {
  console.error(`Unknown scenario: ${id}`);
  process.exit(1);
}
const rubric = await readJson(fromRoot(`harness/rubrics/${scenario.rubric_id.replace(/-v\d+$/u, "")}.json`)).catch(async () => {
  const rubricFiles = await walkFiles(fromRoot("harness/rubrics"), (path) => extname(path) === ".json");
  for (const path of rubricFiles) {
    const candidate = await readJson(path);
    if (candidate.id === scenario.rubric_id) return candidate;
  }
  throw new Error(`Rubric not found: ${scenario.rubric_id}`);
});

console.log(`# Harness scenario: ${scenario.id}\n`);
console.log(`Use skill: /${scenario.skill}\n`);
console.log("## Input\n");
console.log("```json");
console.log(JSON.stringify(scenario.input, null, 2));
console.log("```\n");
console.log("## Expected constraints\n");
console.log("```json");
console.log(JSON.stringify(scenario.expected, null, 2));
console.log("```\n");
console.log("## Rubric\n");
for (const criterion of rubric.criteria) {
  console.log(`- ${criterion.id} (${criterion.weight}): ${criterion.description}`);
}
console.log("\nBlocking failures:");
for (const failure of rubric.blocking_failures ?? []) console.log(`- ${failure}`);
