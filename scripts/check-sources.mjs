#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import {
  createReporter,
  displayPath,
  fromRoot,
  parseFrontmatter,
  readJson,
  walkFiles,
} from "./lib/fs-utils.mjs";

const report = createReporter("sources");
const registryPath = fromRoot("research/sources/registry.json");
const registry = await readJson(registryPath);
if (!Array.isArray(registry.sources)) report.error("registry.sources must be an array");

const sources = Array.isArray(registry.sources) ? registry.sources : [];
const ids = new Map();
const urls = new Map();
const required = ["id", "title", "url", "kind", "publisher", "language", "authority", "status", "topics", "retrieved_at"];
const datePattern = /^\d{4}-\d{2}-\d{2}$/u;

for (const [index, source] of sources.entries()) {
  const prefix = `registry.sources[${index}]`;
  for (const field of required) {
    if (!(field in source) || source[field] === "" || source[field] == null) {
      report.error(`${prefix}: missing ${field}`);
    }
  }
  if (typeof source.id !== "string" || !/^[A-Z][A-Z0-9-]+$/u.test(source.id)) {
    report.error(`${prefix}: invalid source id ${JSON.stringify(source.id)}`);
  } else if (ids.has(source.id)) {
    report.error(`${prefix}: duplicate id ${source.id} (first at ${ids.get(source.id)})`);
  } else ids.set(source.id, prefix);

  try {
    const parsed = new URL(source.url);
    if (!/^https?:$/u.test(parsed.protocol)) throw new Error("not HTTP(S)");
  } catch {
    report.error(`${prefix}: invalid URL ${JSON.stringify(source.url)}`);
  }
  if (urls.has(source.url)) report.warn(`${prefix}: URL duplicates ${urls.get(source.url)}`);
  else urls.set(source.url, source.id);

  if (!Array.isArray(source.topics) || source.topics.length === 0) {
    report.error(`${prefix}: topics must be a non-empty array`);
  }
  if (typeof source.retrieved_at !== "string" || !datePattern.test(source.retrieved_at)) {
    report.error(`${prefix}: retrieved_at must be YYYY-MM-DD`);
  }
  if (source.status === "reviewed") {
    if (typeof source.last_verified_at !== "string" || !datePattern.test(source.last_verified_at)) {
      report.error(`${prefix}: reviewed source requires last_verified_at as YYYY-MM-DD`);
    }
  } else if (source.last_verified_at && !datePattern.test(source.last_verified_at)) {
    report.error(`${prefix}: last_verified_at must be empty or YYYY-MM-DD`);
  }
}

const cardFiles = await walkFiles(fromRoot("research/sources/cards"), (path) => extname(path) === ".md");
const cardIds = new Map();
for (const path of cardFiles) {
  const text = await readFile(path, "utf8");
  const frontmatter = parseFrontmatter(text);
  if (!frontmatter.hasFrontmatter) {
    report.error(`${displayPath(path)}: missing YAML frontmatter`);
    continue;
  }
  const sourceId = frontmatter.data.source_id;
  if (typeof sourceId !== "string" || !sourceId) {
    report.error(`${displayPath(path)}: missing source_id`);
    continue;
  }
  if (!ids.has(sourceId)) report.error(`${displayPath(path)}: unknown source_id ${sourceId}`);
  if (cardIds.has(sourceId)) {
    report.error(`${displayPath(path)}: duplicate card for ${sourceId}; first is ${cardIds.get(sourceId)}`);
  } else cardIds.set(sourceId, displayPath(path));
  if (!/^#\s+30秒要約/mu.test(text)) report.warn(`${displayPath(path)}: no '30秒要約' section`);
  if (!/取得日/u.test(text) && !frontmatter.data.last_verified_at) {
    report.warn(`${displayPath(path)}: no retrieval/verification date`);
  }
}

// Validate source IDs referenced from knowledge and authoring materials.
const scanRoots = ["research/topics", "books", "articles", "my_learning_notes/reports/learning", "authoring"];
const sourceIdPattern = /\b(?:LF|PAPER|JP|ZENN|CLAUDE)(?:-[A-Z0-9]+)+\b/gu;
for (const root of scanRoots) {
  const files = await walkFiles(fromRoot(root), (path) => extname(path) === ".md");
  for (const path of files) {
    const text = await readFile(path, "utf8");
    for (const match of text.matchAll(sourceIdPattern)) {
      if (!ids.has(match[0])) report.error(`${displayPath(path)}: unregistered source id ${match[0]}`);
    }
  }
}

const reviewedWithoutCards = sources.filter((source) => source.status === "reviewed" && !cardIds.has(source.id));
if (reviewedWithoutCards.length) {
  report.warn(`${reviewedWithoutCards.length} reviewed source(s) have no source card yet: ${reviewedWithoutCards.map((source) => source.id).join(", ")}`);
}
report.info(`${sources.length} registry entries, ${cardFiles.length} source cards`);
report.finish();
