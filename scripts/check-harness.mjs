#!/usr/bin/env node
import { basename, dirname, extname } from "node:path";
import { readFile, stat } from "node:fs/promises";
import {
  createReporter,
  displayPath,
  exists,
  fromRoot,
  parseFrontmatter,
  readJson,
  walkFiles,
} from "./lib/fs-utils.mjs";

const report = createReporter("harness");
const rubricFiles = await walkFiles(fromRoot("harness/rubrics"), (path) => extname(path) === ".json");
const rubrics = new Map();
for (const path of rubricFiles) {
  const rubric = await readJson(path);
  if (!rubric.id) report.error(`${displayPath(path)}: missing id`);
  else if (rubrics.has(rubric.id)) report.error(`${displayPath(path)}: duplicate rubric id ${rubric.id}`);
  else rubrics.set(rubric.id, rubric);
  if (!Array.isArray(rubric.criteria) || rubric.criteria.length === 0) report.error(`${displayPath(path)}: criteria must be non-empty`);
  for (const criterion of rubric.criteria ?? []) {
    if (!criterion.id || !criterion.description || !Number.isFinite(criterion.weight)) report.error(`${displayPath(path)}: invalid criterion`);
  }
}

const scenarioFiles = await walkFiles(fromRoot("harness/scenarios"), (path) => extname(path) === ".json");
const scenarioIds = new Set();
for (const path of scenarioFiles) {
  const scenario = await readJson(path);
  if (!scenario.id) report.error(`${displayPath(path)}: missing id`);
  else if (scenarioIds.has(scenario.id)) report.error(`${displayPath(path)}: duplicate id ${scenario.id}`);
  else scenarioIds.add(scenario.id);
  if (!scenario.skill) report.error(`${displayPath(path)}: missing skill`);
  if (!scenario.rubric_id || !rubrics.has(scenario.rubric_id)) report.error(`${displayPath(path)}: unknown rubric_id ${scenario.rubric_id}`);
  if (!scenario.input || typeof scenario.input !== "object") report.error(`${displayPath(path)}: missing input`);
  for (const requiredPath of scenario.expected?.required_paths ?? []) {
    if (!(await exists(fromRoot(requiredPath)))) report.warn(`${displayPath(path)}: expected path not currently present: ${requiredPath}`);
  }
}

// Validate Claude Code project components that the harness invokes.
const skillFiles = await walkFiles(fromRoot(".claude/skills"), (path) => basename(path) === "SKILL.md");
const skillNames = new Set();
for (const path of skillFiles) {
  const text = await readFile(path, "utf8");
  const fm = parseFrontmatter(text);
  const directoryName = basename(dirname(path));
  if (!fm.hasFrontmatter) report.error(`${displayPath(path)}: missing frontmatter`);
  if (fm.data.name !== directoryName) report.error(`${displayPath(path)}: name ${fm.data.name} != directory ${directoryName}`);
  if (typeof fm.data.description !== "string" || fm.data.description.length < 20) report.error(`${displayPath(path)}: missing useful description`);
  if (skillNames.has(fm.data.name)) report.error(`${displayPath(path)}: duplicate skill name ${fm.data.name}`);
  skillNames.add(fm.data.name);
}
for (const scenarioPath of scenarioFiles) {
  const scenario = await readJson(scenarioPath);
  if (scenario.skill && !skillNames.has(scenario.skill)) report.error(`${displayPath(scenarioPath)}: skill ${scenario.skill} is not defined`);
}

const agentFiles = await walkFiles(fromRoot(".claude/agents"), (path) => extname(path) === ".md");
const agentNames = new Set();
for (const path of agentFiles) {
  const text = await readFile(path, "utf8");
  const fm = parseFrontmatter(text);
  if (!fm.hasFrontmatter) report.error(`${displayPath(path)}: missing frontmatter`);
  if (typeof fm.data.name !== "string" || !fm.data.name) report.error(`${displayPath(path)}: missing name`);
  else if (agentNames.has(fm.data.name)) report.error(`${displayPath(path)}: duplicate agent name ${fm.data.name}`);
  else agentNames.add(fm.data.name);
  if (typeof fm.data.description !== "string" || fm.data.description.length < 20) report.error(`${displayPath(path)}: missing useful description`);
  if (typeof fm.data.tools !== "string" || !fm.data.tools) report.warn(`${displayPath(path)}: no explicit tool list`);
}

const settings = await readJson(fromRoot(".claude/settings.json"));
if (!settings.hooks || typeof settings.hooks !== "object") report.error(".claude/settings.json: missing hooks");
const hookFiles = await walkFiles(fromRoot(".claude/hooks"), (path) => extname(path) === ".mjs" && basename(path) !== "_input.mjs");
for (const path of hookFiles) {
  const info = await stat(path);
  if ((info.mode & 0o111) === 0) report.warn(`${displayPath(path)}: hook is not executable`);
}

if (scenarioFiles.length === 0) report.error("No harness scenarios found");
if (rubricFiles.length === 0) report.error("No harness rubrics found");
report.info(`${scenarioFiles.length} scenario(s), ${rubricFiles.length} rubric(s), ${skillFiles.length} skill(s), ${agentFiles.length} agent(s), ${hookFiles.length} hook(s)`);
report.finish();
