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
// 2026-08-12: フォルダ整理の移動先マップ（記録: my_learning_notes/runs/2026-08-12-phase2-repo-slim.md）。
// labs・datasets・prompts・experiments と実験レポートの正本は eval-lab リポジトリ（ADR-0009）。
// 兄弟ディレクトリに eval-lab の checkout があれば、そちらで実在確認する。
const movedPrefixes = [["reports/learning/", "my_learning_notes/reports/learning/"]];
const evalLabPrefixes = ["labs/", "datasets/", "prompts/", "experiments/", "reports/experiments/", "scripts/"];
const evalLabRoot = fromRoot("../langfuse-learning-kit-eval-lab");
// これから作るファイルを参照する文書（作業指示など）は、冒頭で宣言すれば個別に除外できる。
// 書式: HTML コメントで planned-paths: に続けてカンマ区切りのパスを並べる。
//   例) planned-paths: labs/<name>/src/<file>.mjs, labs/<name>/src/<other>.mjs
// 宣言はその文書の中だけで効く。宣言し忘れた参照は今までどおり error になるので、
// 「作業指示だから丸ごと除外」より安全（typo は引き続き捕まる）。
const plannedPathsPattern = /<!--\s*planned-paths:\s*([^>]*?)-->/gu;

const seen = new Set();
let checked = 0;
let plannedTotal = 0;
for (const file of files) {
  const display = displayPath(file);
  if (ignoredPrefixes.some((prefix) => display.startsWith(prefix))) continue;
  const text = await readFile(file, "utf8");
  const planned = new Set();
  for (const declaration of text.matchAll(plannedPathsPattern)) {
    for (const entry of declaration[1].split(/[,\s]+/u)) {
      const value = entry.replaceAll("`", "").trim();
      if (value) planned.add(value);
    }
  }
  for (const value of planned) {
    if (await exists(fromRoot(value))) {
      report.warn(`${display}: planned-paths に宣言されているが、もう存在する: ${value}（宣言を外す）`);
    }
  }
  plannedTotal += planned.size;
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
    if (planned.has(referenced)) continue;
    const key = `${display}:${referenced}`;
    if (seen.has(key)) continue;
    seen.add(key);
    checked += 1;
    if (!(await exists(fromRoot(referenced)))) {
      const moved = movedPrefixes.find(([from]) => referenced.startsWith(from));
      if (moved && (await exists(fromRoot(moved[1] + referenced.slice(moved[0].length))))) continue;
      if (
        evalLabPrefixes.some((prefix) => referenced.startsWith(prefix)) &&
        (await exists(`${evalLabRoot}/${referenced}`))
      ) {
        continue;
      }
      report.error(`${display}: referenced local path does not exist: ${referenced}`);
    }
  }
}

report.info(`${files.length} file(s), ${checked} unique local reference(s), ${plannedTotal} planned path(s)`);
report.finish();
