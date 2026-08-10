#!/usr/bin/env node
import { resolve, relative, isAbsolute } from "node:path";
import { readHookInput } from "./_input.mjs";

const input = await readHookInput();
const cwd = String(input.cwd ?? process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
const rawPath = String(input?.tool_input?.file_path ?? input?.tool_input?.path ?? "");
if (!rawPath) process.exit(0);

const absolute = isAbsolute(rawPath) ? resolve(rawPath) : resolve(cwd, rawPath);
const projectRoot = resolve(process.env.CLAUDE_PROJECT_DIR ?? cwd);
const rel = relative(projectRoot, absolute).replaceAll("\\", "/");

// project root の外は書かせない。labs/datasets/prompts の編集・実行は eval-lab 側が正で、
// 執筆側セッションから直接触らせないための壁（ADR-0009）。
if (rel.startsWith("../") || rel === "..") {
  console.error(`Blocked edit outside project root: ${rawPath}`);
  process.exit(2);
}

const protectedPatterns = [
  /^\.git(?:\/|$)/u,
  /^\.env$/u,
  /^datasets\/raw\/private(?:\/|$)/u,
  /^node_modules(?:\/|$)/u,
];
for (const pattern of protectedPatterns) {
  if (pattern.test(rel)) {
    console.error(`Blocked edit to protected path: ${rel}`);
    process.exit(2);
  }
}
process.exit(0);
