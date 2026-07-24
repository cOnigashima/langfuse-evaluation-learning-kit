#!/usr/bin/env node
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { argv } from "node:process";
import { fromRoot, readJson } from "./lib/fs-utils.mjs";

function parseArgs(values) {
  const output = { topics: [] };
  for (let index = 0; index < values.length; index += 1) {
    const token = values[index];
    if (!token.startsWith("--")) throw new Error(`Unexpected argument: ${token}`);
    const key = token.slice(2).replace(/-([a-z])/gu, (_, char) => char.toUpperCase());
    const value = values[++index];
    if (value == null || value.startsWith("--")) throw new Error(`Missing value for ${token}`);
    output[key] = key === "topics" ? value.split(",").map((part) => part.trim()).filter(Boolean) : value;
  }
  return output;
}

const args = parseArgs(argv.slice(2));
for (const key of ["id", "title", "url", "kind", "publisher", "language", "authority"]) {
  if (!args[key]) {
    console.error(`Missing --${key.replace(/[A-Z]/gu, (char) => `-${char.toLowerCase()}`)}`);
    process.exit(1);
  }
}
if (!/^[A-Z][A-Z0-9-]+$/u.test(args.id)) throw new Error("--id must be uppercase source ID");
new URL(args.url);
const today = new Date().toISOString().slice(0, 10);
const registryPath = fromRoot("research/sources/registry.json");
const registry = await readJson(registryPath);
if (registry.sources.some((source) => source.id === args.id)) throw new Error(`Source ID already exists: ${args.id}`);
if (registry.sources.some((source) => source.url === args.url)) throw new Error(`URL already exists in registry: ${args.url}`);

registry.sources.push({
  id: args.id,
  title: args.title,
  url: args.url,
  kind: args.kind,
  publisher: args.publisher,
  language: args.language,
  authority: args.authority,
  status: "indexed",
  topics: args.topics.length ? args.topics : ["unclassified"],
  retrieved_at: today,
  last_verified_at: "",
  notes: args.notes ?? "Added by register-source; content review pending."
});
registry.updated_at = today;
await writeFile(registryPath, `${JSON.stringify(registry, null, 2)}\n`, "utf8");

const slug = args.id.toLowerCase();
const cardPath = fromRoot(`research/sources/cards/inbox/${slug}.md`);
await mkdir(resolve(cardPath, ".."), { recursive: true });
const card = `---
source_id: ${args.id}
title: ${JSON.stringify(args.title)}
kind: ${args.kind}
status: indexed
last_verified_at:
topics: [${(args.topics.length ? args.topics : ["unclassified"]).join(", ")}]
---

# 30秒要約

[TODO-VERIFY] 原典を読み、自分の言葉で要約する。

# この資料が答える問い

- [TODO-VERIFY]

# 重要な主張

- [TODO-VERIFY] \`source_id: ${args.id}\`

# 制約・変更されやすい点

- [TODO-VERIFY]

# 実践・原稿への適用

- [TODO-VERIFY]

# 原典

- URL: ${args.url}
- 取得日: ${today}

# 未解決の問い

- 原典をレビューし、status と last_verified_at を更新する。
`;
await writeFile(cardPath, card, "utf8");

const manifestPath = fromRoot(`research/sources/materials/${args.id}/manifest.json`);
await mkdir(resolve(manifestPath, ".."), { recursive: true });
const manifest = {
  schema_version: 1,
  source_id: args.id,
  capture_status: "planned",
  rights: {
    redistribution: "unassessed",
    translation: "unassessed",
    basis: "",
    checked_at: null,
    notes: "Created with registry entry; assess before capturing or publishing artifacts.",
  },
  artifacts: [],
};
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

console.log(`Registered ${args.id}`);
console.log(`Created research/sources/cards/inbox/${slug}.md`);
console.log(`Created research/sources/materials/${args.id}/manifest.json`);
console.log("Next: assess artifact storage, review the source, move the card, set status=reviewed, then run source/material checks and index.");
