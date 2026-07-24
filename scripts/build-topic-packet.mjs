#!/usr/bin/env node
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { basename, resolve } from "node:path";
import { argv } from "node:process";
import { displayPath, exists, fromRoot } from "./lib/fs-utils.mjs";

const topic = argv.slice(2).find((value) => !value.startsWith("--"));
const stdoutOnly = argv.includes("--stdout");
if (!topic || !/^[a-z0-9-]+$/u.test(topic)) {
  console.error("Usage: npm run topic:packet -- <topic-slug> [--stdout]");
  process.exit(1);
}

const directory = fromRoot(`research/topics/${topic}`);
if (!(await exists(directory))) {
  console.error(`Unknown topic: ${topic}`);
  process.exit(1);
}

const sections = [
  ["Questions", "questions.md"],
  ["Brief", "brief.md"],
  ["Source map", "source-map.md"],
  ["Lab plan", "lab-plan.md"],
];
const chunks = [
  `# Learning Packet: ${topic}`,
  "",
  "> Generated composition. The source files remain the editable originals.",
  "",
];
for (const [label, filename] of sections) {
  const path = resolve(directory, filename);
  if (!(await exists(path))) continue;
  const content = await readFile(path, "utf8");
  chunks.push(`<!-- BEGIN ${filename} -->`, `## ${label}`, "", content.trim(), `<!-- END ${filename} -->`, "");
}
const outputText = `${chunks.join("\n")}\n`;
if (stdoutOnly) console.log(outputText);
else {
  await mkdir(fromRoot("research/generated"), { recursive: true });
  const output = fromRoot(`research/generated/${topic}-packet.md`);
  await writeFile(output, outputText, "utf8");
  console.log(`Wrote ${displayPath(output)}`);
}
