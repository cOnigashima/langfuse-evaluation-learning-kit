#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { createReporter, displayPath, exists, fromRoot, walkFiles } from "./lib/fs-utils.mjs";

const report = createReporter("local references");
// archive/ は凍結ゾーンのため走査対象から除外する（ADR-0004）。
// harness / manuscript / authoring / START_HERE / REPOSITORY_MAP は archive へ移動済み。
const scanRoots = [
  "README.md",
  "CLAUDE.md",
  "AUTHORING.md",
  ".claude",
  "articles",
  "books",
  "datasets",
  "experiments",
  "labs",
  "my_learning_notes",
  "prompts",
  "reports",
  "research",
  "scripts",
];
const repositoryRoots = [
  ".claude",
  ".github",
  "articles",
  "authoring",
  "books",
  "datasets",
  "experiments",
  "harness",
  "labs",
  "manuscript",
  "prompts",
  "reports",
  "research",
  "scripts",
];
const rootPattern = repositoryRoots.map((value) => value.replaceAll(".", "\\.")).join("|");
const pathPattern = new RegExp(
  `(?:^|[\\s('"\\x60])((?:${rootPattern})(?:\\/[A-Za-z0-9_.@\\-]+)+\\/?)`,
  "gmu",
);

const files = [];
for (const root of scanRoots) {
  const path = fromRoot(root);
  if (!(await exists(path))) continue;
  if ([".md", ".json", ".yaml", ".yml", ".mjs", ".ts"].includes(extname(path))) {
    files.push(path);
    continue;
  }
  files.push(
    ...(await walkFiles(path, (candidate) =>
      [".md", ".json", ".yaml", ".yml", ".mjs", ".ts"].includes(extname(candidate)),
    )),
  );
}

const ignoredPrefixes = [
  "research/contexts/generated/",
  "research/generated/",
  "research/sources/materials/",
  "reports/experiments/generated/",
  "reports/tmp/",
];
const optionalReferences = new Set([".claude/settings.local.json"]);
const optionalReferencePrefixes = [
  "research/contexts/generated/",
  "research/sources/materials/cache/",
  "reports/experiments/generated/",
  "reports/tmp/",
  "research/raw/private/",
];
const seen = new Set();
let checked = 0;
for (const file of files) {
  const display = displayPath(file);
  if (ignoredPrefixes.some((prefix) => display.startsWith(prefix))) continue;
  const text = await readFile(file, "utf8");
  for (const match of text.matchAll(pathPattern)) {
    let referenced = match[1].replace(/[.,;:]+$/u, "");
    if (
      referenced.includes("...") ||
      referenced.includes("$ARGUMENTS") ||
      referenced.includes("EXAMPLE") ||
      referenced.endsWith("/.gitkeep")
    ) {
      continue;
    }
    if (
      optionalReferences.has(referenced) ||
      optionalReferencePrefixes.some((prefix) => referenced.startsWith(prefix)) ||
      /^research\/sources\/materials\/[^/]+\/private\//u.test(referenced)
    ) {
      continue;
    }
    const key = `${display}:${referenced}`;
    if (seen.has(key)) continue;
    seen.add(key);
    checked += 1;
    if (!(await exists(fromRoot(referenced)))) {
      report.error(`${display}: referenced local path does not exist: ${referenced}`);
    }
  }
}

report.info(`${files.length} file(s), ${checked} unique local reference(s)`);
report.finish();
