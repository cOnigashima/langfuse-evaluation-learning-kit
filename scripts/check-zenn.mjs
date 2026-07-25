#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { basename, dirname, extname, resolve } from "node:path";
import {
  createReporter,
  displayPath,
  exists,
  fromRoot,
  parseFrontmatter,
  walkFiles,
} from "./lib/fs-utils.mjs";

// 公開稿に残ってはいけない内部語。draft と本稿を1ファイルで運用する方針（2026-07-25 著者判断）の
// 歯止めとして、published: true の本では error、まだ非公開なら warn にする。
// `[MEASURED]` などの証拠ラベルは読者向けに凡例を置く方針なので、ここでは検出しない。
// tier "leak": 読者に見える地の文へ内部語が漏れた事故。非公開でも warn で知らせる。
// tier "production": 制作中は意図して置いている HTML コメント。published: true のときだけ error にする。
const INTERNAL_MARKERS = [
  { pattern: /叩き台/u, label: "内部の状態語", tier: "leak" },
  {
    pattern: /\b(rough-draft|evidence-reviewed|author-rewrite|publish-ready|review-ready|lab-ready|source-reviewed)\b/u,
    label: "AUTHORING の状態語彙",
    tier: "leak",
  },
  { pattern: /<!--\s*status:/u, label: "status コメント", tier: "production" },
  { pattern: /<!--\s*source_ids:/u, label: "source_ids コメント", tier: "production" },
];

const report = createReporter("zenn");
const configFiles = await walkFiles(fromRoot("books"), (path) => basename(path) === "config.yaml");
if (configFiles.length === 0) report.error("No books/*/config.yaml found");

for (const configPath of configFiles) {
  const text = await readFile(configPath, "utf8");
  const bookDir = dirname(configPath);
  for (const key of ["title:", "summary:", "topics:", "published:", "chapters:"]) {
    if (!text.includes(key)) report.error(`${displayPath(configPath)}: missing ${key.slice(0, -1)}`);
  }
  const isPublished = /^published:\s*true\s*$/mu.test(text);
  const chapters = [];
  let inChapters = false;
  for (const line of text.split(/\r?\n/u)) {
    if (/^chapters:\s*$/u.test(line)) {
      inChapters = true;
      continue;
    }
    if (inChapters) {
      const match = line.match(/^\s+-\s+([a-z0-9][a-z0-9-]*)\s*$/u);
      if (match) chapters.push(match[1]);
      else if (/^[A-Za-z_]/u.test(line)) inChapters = false;
    }
  }
  if (chapters.length === 0) report.error(`${displayPath(configPath)}: no explicit chapters`);
  const seen = new Set();
  for (const chapter of chapters) {
    if (seen.has(chapter)) report.error(`${displayPath(configPath)}: duplicate chapter ${chapter}`);
    seen.add(chapter);
    const path = resolve(bookDir, `${chapter}.md`);
    if (!(await exists(path))) {
      report.error(`${displayPath(configPath)}: missing chapter file ${chapter}.md`);
      continue;
    }
    const content = await readFile(path, "utf8");
    const fm = parseFrontmatter(content);
    if (!fm.hasFrontmatter) report.error(`${displayPath(path)}: missing frontmatter`);
    if (typeof fm.data.title !== "string" || fm.data.title.trim().length === 0) {
      report.error(`${displayPath(path)}: missing title`);
    }
    if (fm.body.trim().length < 400) report.warn(`${displayPath(path)}: chapter is very short`);
    if (/\b(TODO|TBD|FILL_ME)\b/u.test(content)) report.warn(`${displayPath(path)}: contains unfinished marker`);
    for (const { pattern, label, tier } of INTERNAL_MARKERS) {
      const match = content.match(pattern);
      if (!match) continue;
      const message = `${displayPath(path)}: 公開稿に内部語が残っている（${label}: ${match[0]}）`;
      if (isPublished) report.error(message);
      else if (tier === "leak") report.warn(message);
    }
  }
  const unlisted = (await walkFiles(bookDir, (path) => extname(path) === ".md" && basename(path) !== "README.md"))
    .map((path) => basename(path, ".md"))
    .filter((slug) => !seen.has(slug));
  if (unlisted.length) report.warn(`${displayPath(bookDir)}: unlisted chapter files: ${unlisted.join(", ")}`);
}

const articles = await walkFiles(fromRoot("articles"), (path) => extname(path) === ".md");
for (const path of articles) {
  const content = await readFile(path, "utf8");
  const fm = parseFrontmatter(content);
  if (!fm.hasFrontmatter) report.error(`${displayPath(path)}: missing frontmatter`);
  for (const key of ["title", "emoji", "type", "topics", "published"]) {
    if (!(key in fm.data)) report.error(`${displayPath(path)}: missing ${key}`);
  }
  if (!/^[a-z0-9_-]{12,50}\.md$/u.test(basename(path))) {
    report.warn(`${displayPath(path)}: Zenn article slug should usually be 12-50 lowercase characters, digits, hyphen or underscore`);
  }
}
report.info(`${configFiles.length} book(s), ${articles.length} article(s)`);
report.finish();
