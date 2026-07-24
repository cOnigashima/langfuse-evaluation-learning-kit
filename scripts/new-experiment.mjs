#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { argv } from "node:process";
import { exists, fromRoot } from "./lib/fs-utils.mjs";

const id = argv[2];
if (!id || !/^[a-z0-9][a-z0-9.-]+$/u.test(id)) {
  console.error("Usage: node scripts/new-experiment.mjs <experiment-id>");
  process.exit(1);
}
const path = fromRoot(`experiments/definitions/${id}.md`);
if (await exists(path)) throw new Error(`Experiment already exists: ${id}`);
const template = await readFile(fromRoot("experiments/templates/experiment-plan.md"), "utf8");
await writeFile(path, template.replace("<ID>", id), "utf8");
console.log(`Created experiments/definitions/${id}.md`);
