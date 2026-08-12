#!/usr/bin/env node
import { resolve, relative, isAbsolute } from "node:path";
import { readHookInput } from "./_input.mjs";

const input = await readHookInput();
const cwd = String(input.cwd ?? process.env.CLAUDE_PROJECT_DIR ?? process.cwd());
const rawPath = String(input?.tool_input?.file_path ?? input?.tool_input?.path ?? "");
if (!rawPath) process.exit(0);

const absolute = isAbsolute(rawPath) ? resolve(rawPath) : resolve(cwd, rawPath);
const projectRoot = resolve(process.env.CLAUDE_PROJECT_DIR ?? cwd);

// 壁の例外は eval-lab だけ（2026-08-10 著者判断）。ADR-0009 の分離は保つが、
// 章の実測セッションは両リポジトリを行き来するので、実装リポジトリだけ通す。
const allowedRoots = [
  projectRoot,
  ...[process.env.EVAL_LAB_DIR, resolve(projectRoot, "../langfuse-learning-kit-eval-lab")]
    .filter(Boolean)
    .map((root) => resolve(root)),
];

/** absolute が root の中なら root からの相対パスを返す。外なら null。 */
function relativeWithin(root) {
  const rel = relative(root, absolute).replaceAll("\\", "/");
  if (rel.startsWith("../") || rel === "..") return null;
  return rel;
}

let rel = null;
for (const root of allowedRoots) {
  rel = relativeWithin(root);
  if (rel !== null) break;
}

// 許可したルートのどれにも入っていなければ書かせない。labs/datasets/prompts の
// 編集・実行は eval-lab 側が正で、それ以外の場所へ書き散らさないための壁（ADR-0009）。
if (rel === null) {
  console.error(`Blocked edit outside allowed roots: ${rawPath}`);
  process.exit(2);
}

// 保護パスは、どのルート配下でも同じようにかける。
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
