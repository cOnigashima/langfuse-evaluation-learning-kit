#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import {
  createReporter,
  displayPath,
  exists,
  fromRoot,
  parseFrontmatter,
  readJson,
} from "./lib/fs-utils.mjs";

const report = createReporter("prompts");
const registry = await readJson(fromRoot("prompts/registry.json"));
if (!Array.isArray(registry.prompts)) report.error("prompts/registry.json: prompts must be an array");
const ids = new Set();
for (const prompt of registry.prompts ?? []) {
  if (ids.has(prompt.id)) report.error(`duplicate prompt id ${prompt.id}`);
  ids.add(prompt.id);
  const path = fromRoot(prompt.path);
  if (!(await exists(path))) { report.error(`${prompt.id}: missing ${prompt.path}`); continue; }
  const text = await readFile(path, "utf8");
  const fm = parseFrontmatter(text);
  if (!fm.hasFrontmatter) report.error(`${displayPath(path)}: missing frontmatter`);
  if (fm.data.id !== prompt.id) report.error(`${displayPath(path)}: frontmatter id ${fm.data.id} != registry id ${prompt.id}`);
  for (const variable of prompt.variables ?? []) {
    if (!text.includes(`{{${variable}}}`)) report.error(`${displayPath(path)}: variable {{${variable}}} is declared but not used`);
  }
  if (!/hypothesis:/u.test(text)) report.warn(`${displayPath(path)}: no hypothesis in frontmatter`);
  if (!/```json/u.test(text)) report.warn(`${displayPath(path)}: no explicit JSON output example`);
}
report.info(`${registry.prompts?.length ?? 0} prompt versions`);
report.finish();
