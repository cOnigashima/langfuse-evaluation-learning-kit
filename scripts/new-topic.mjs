#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import { argv } from "node:process";
import { exists, fromRoot } from "./lib/fs-utils.mjs";

const slug = argv[2];
const title = argv.slice(3).join(" ") || slug;
if (!slug || !/^[a-z0-9-]+$/u.test(slug)) {
  console.error("Usage: node scripts/new-topic.mjs <slug> [Japanese title]");
  process.exit(1);
}
const dir = fromRoot(`research/topics/${slug}`);
if (await exists(dir)) throw new Error(`Topic already exists: ${slug}`);
await mkdir(dir, { recursive: true });
const files = {
  "questions.md": `# ${title}: Questions\n\n## 最初に答える問い\n\n- \n\n## 実践で確認する問い\n\n- \n\n## 公開前に再確認する問い\n\n- \n`,
  "brief.md": `# ${title}: Brief\n\n## これだけ先に理解する\n\n## 公式に確認できること\n\n## 実測したこと\n\n## 著者の判断\n\n## 誤解しやすい点\n\n## 未解決\n`,
  "source-map.md": `# ${title}: Source map\n\n| Question / claim | Source ID | Status | Notes |\n|---|---|---|---|\n| | | TODO | |\n`,
  "lab-plan.md": `# ${title}: Lab plan\n\n## 目的\n\n## 前提\n\n## 手順\n\n## 期待する観察\n\n## 失敗させるケース\n\n## 記録先\n`,
};
for (const [name, content] of Object.entries(files)) await writeFile(`${dir}/${name}`, content, "utf8");
console.log(`Created research/topics/${slug}/`);
