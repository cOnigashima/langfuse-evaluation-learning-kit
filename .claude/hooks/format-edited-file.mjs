#!/usr/bin/env node
import { existsSync } from "node:fs";
import { extname, isAbsolute, resolve, relative } from "node:path";
import { spawnSync } from "node:child_process";
import { readHookInput } from "./_input.mjs";

const input = await readHookInput();
const cwd = String(input.cwd ?? process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
const rawPath = String(input?.tool_input?.file_path ?? input?.tool_input?.path ?? "");
if (!rawPath) process.exit(0);

const projectRoot = resolve(process.env.CLAUDE_PROJECT_DIR ?? cwd);
const filePath = isAbsolute(rawPath) ? resolve(rawPath) : resolve(cwd, rawPath);
const rel = relative(projectRoot, filePath);
if (rel.startsWith("..")) process.exit(0);

const supported = new Set([".md", ".json", ".yaml", ".yml", ".js", ".mjs", ".ts", ".tsx"]);
if (!supported.has(extname(filePath))) process.exit(0);

const prettier = resolve(projectRoot, "node_modules/.bin/prettier");
if (!existsSync(prettier) || !existsSync(filePath)) process.exit(0);

const result = spawnSync(prettier, ["--write", filePath], {
  cwd: projectRoot,
  stdio: "ignore",
});
// Formatting must never block the original edit. The normal checks will report issues later.
process.exit(result.error ? 0 : 0);
