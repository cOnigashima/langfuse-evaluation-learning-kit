#!/usr/bin/env node
/**
 * 本文に埋めた書き直しマーカーを集める。
 *
 *   <!-- TODO(rewrite:種別): 直す内容 -->
 *
 * 章横断の方針問題と章ごとの構造問題は `my_learning_notes/REVISIONS.md` に書く。
 * このスクリプトが拾うのは「その行・その節で直すこと」だけ。
 *
 * 実行例:
 *   npm run revisions:list
 *   npm run revisions:list -- --category hands-on
 *   npm run revisions:list -- --chapter 06
 *   npm run revisions:list -- --markdown        # REVISIONS.md へ貼れる形で出す
 */
import { readdir, readFile } from "node:fs/promises";
import { extname, join, relative, resolve } from "node:path";
import { argv, cwd, exit } from "node:process";

/** 種別。AUTHORING.md の方針に対応させる。 */
export const CATEGORIES = {
  "hands-on": "操作・実装の手順が足りない（前提／コマンド／画面のどこ／コードのどこ／確認方法）",
  term: "用語の初出定義が無い、または内部語が読者向けに漏れている",
  density: "分量・密度が過多。削る／分ける／付録へ送る",
  structure: "節の順序・章の骨格の問題",
  reader: "読者の前提を置きすぎている（初見で追えない）",
  figure: "図・スクリーンショットが要る",
};

const SCAN_ROOTS = ["books", "my_learning_notes", "datasets", "labs", "prompts"];
const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "_to_delete",
  "archive",
  "superseded-2026-07-27",
]);
const MARKER = /<!--\s*TODO\(rewrite(?::([a-z-]+))?\)\s*:?\s*([\s\S]*?)-->/giu;

const args = argv.slice(2);
let categoryFilter = null;
let chapterFilter = null;
let asMarkdown = false;
for (let index = 0; index < args.length; index += 1) {
  if (args[index] === "--category") categoryFilter = args[++index];
  else if (args[index] === "--chapter") chapterFilter = args[++index];
  else if (args[index] === "--markdown") asMarkdown = true;
  else if (args[index] === "--help") {
    console.log(
      "Usage: node scripts/collect-revisions.mjs [--category <c>] [--chapter <NN>] [--markdown]",
    );
    console.log(`categories: ${Object.keys(CATEGORIES).join(" / ")}`);
    exit(0);
  }
}

const root = cwd();

/** @param {string} dir */
async function* walk(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name.startsWith(".") && entry.name !== ".claude") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      yield* walk(full);
    } else if (extname(entry.name) === ".md") {
      yield full;
    }
  }
}

/** ファイルパスから章番号を推測する（books/…/NN-*.md）。 */
function chapterOf(relPath) {
  const match = /books\/[^/]+\/(\d{2})-/u.exec(relPath);
  if (match) return match[1];
  if (relPath.includes("90-appendix")) return "90";
  return "-";
}

const found = [];
for (const scanRoot of SCAN_ROOTS) {
  for await (const path of walk(resolve(root, scanRoot))) {
    const text = await readFile(path, "utf8");
    if (!text.includes("TODO(rewrite")) continue;
    const relPath = relative(root, path);
    const lines = text.split(/\r?\n/u);
    for (const match of text.matchAll(MARKER)) {
      const category = match[1] ?? "uncategorized";
      const body = match[2].trim().replace(/\s+/gu, " ");
      const before = text.slice(0, match.index).split(/\r?\n/u).length;
      found.push({
        file: relPath,
        line: before,
        chapter: chapterOf(relPath),
        category,
        body,
        context: (lines[before - 1] ?? "").trim().slice(0, 0),
      });
    }
  }
}

let rows = found;
if (categoryFilter) rows = rows.filter((row) => row.category === categoryFilter);
if (chapterFilter) rows = rows.filter((row) => row.chapter === chapterFilter);

if (rows.length === 0) {
  console.log("書き直しマーカーは見つからなかった。");
  exit(0);
}

const unknown = [...new Set(rows.map((row) => row.category))].filter(
  (category) => category !== "uncategorized" && !(category in CATEGORIES),
);

const byChapter = new Map();
for (const row of rows.sort((a, b) => a.chapter.localeCompare(b.chapter) || a.line - b.line)) {
  byChapter.set(row.chapter, [...(byChapter.get(row.chapter) ?? []), row]);
}

if (asMarkdown) {
  for (const [chapter, entries] of byChapter) {
    console.log(`\n### ${chapter === "-" ? "章外" : `${chapter} 章`}（${entries.length}件）\n`);
    for (const entry of entries) {
      console.log(`- \`${entry.category}\` ${entry.body} — \`${entry.file}:${entry.line}\``);
    }
  }
} else {
  for (const [chapter, entries] of byChapter) {
    console.log(`\n## ${chapter === "-" ? "章外" : `${chapter} 章`}（${entries.length}件）`);
    for (const entry of entries) {
      console.log(`  [${entry.category}] ${entry.file}:${entry.line}`);
      console.log(`      ${entry.body}`);
    }
  }
}

const counts = {};
for (const row of rows) counts[row.category] = (counts[row.category] ?? 0) + 1;
console.log(`\n--- 合計 ${rows.length}件 ---`);
for (const [category, count] of Object.entries(counts).sort((a, b) => b[1] - a[1])) {
  console.log(
    `  ${category.padEnd(16)} ${String(count).padStart(3)}  ${CATEGORIES[category] ?? ""}`,
  );
}
if (unknown.length) {
  console.log(`\n⚠ 未定義の種別: ${unknown.join(", ")}（CATEGORIES に足すか、綴りを直す）`);
}
console.log("\n章横断の方針問題は my_learning_notes/REVISIONS.md を見ること。");
