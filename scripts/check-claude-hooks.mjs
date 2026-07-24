#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { execPath } from "node:process";
import { createReporter, fromRoot } from "./lib/fs-utils.mjs";

const report = createReporter("claude hooks");
const env = { ...process.env, CLAUDE_PROJECT_DIR: fromRoot(".") };

function runHook(path, payload) {
  return spawnSync(execPath, [fromRoot(path)], {
    cwd: fromRoot("."),
    env,
    input: JSON.stringify(payload),
    encoding: "utf8",
  });
}

const cases = [
  {
    name: "allow normal Bash",
    path: ".claude/hooks/guard-bash.mjs",
    input: { tool_input: { command: "npm run check:base" } },
    status: 0,
  },
  {
    name: "block destructive Git",
    path: ".claude/hooks/guard-bash.mjs",
    input: { tool_input: { command: "git reset --hard HEAD" } },
    status: 2,
  },
  {
    name: "block .env read",
    path: ".claude/hooks/guard-bash.mjs",
    input: { tool_input: { command: "cat .env" } },
    status: 2,
  },
  {
    name: "allow public chapter edit",
    path: ".claude/hooks/protect-files.mjs",
    input: {
      cwd: fromRoot("."),
      tool_input: { file_path: "books/langfuse-evaluation-notes/04-scores.md" },
    },
    status: 0,
  },
  {
    name: "allow private Source material edit",
    path: ".claude/hooks/protect-files.mjs",
    input: {
      cwd: fromRoot("."),
      tool_input: { file_path: "research/sources/materials/LF-YT-002/private/transcript.en.txt" },
    },
    status: 0,
  },
  {
    name: "allow private Source material read",
    path: ".claude/hooks/guard-bash.mjs",
    input: { tool_input: { command: "cat research/sources/materials/LF-YT-002/private/transcript.en.txt" } },
    status: 0,
  },
  {
    name: "block secret edit",
    path: ".claude/hooks/protect-files.mjs",
    input: { cwd: fromRoot("."), tool_input: { file_path: ".env" } },
    status: 2,
  },
  {
    name: "block outside edit",
    path: ".claude/hooks/protect-files.mjs",
    input: { cwd: fromRoot("."), tool_input: { file_path: "../outside.md" } },
    status: 2,
  },
];

for (const test of cases) {
  const result = runHook(test.path, test.input);
  if (result.status !== test.status) {
    report.error(
      `${test.name}: expected exit ${test.status}, got ${String(result.status)}; ${result.stderr || result.stdout}`,
    );
  }
}

const session = spawnSync(execPath, [fromRoot(".claude/hooks/session-context.mjs")], {
  cwd: fromRoot("."),
  env,
  encoding: "utf8",
});
if (session.status !== 0) report.error(`session-context failed: ${session.stderr}`);
if (!session.stdout.includes("Project reminder:")) {
  report.error("session-context did not emit the expected reminder");
}

report.info(`${cases.length} blocking/allowing case(s) plus SessionStart context`);
report.finish();
