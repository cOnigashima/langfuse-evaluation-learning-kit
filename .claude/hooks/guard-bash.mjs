#!/usr/bin/env node
import { readHookInput } from "./_input.mjs";

const input = await readHookInput();
const command = String(input?.tool_input?.command ?? "");

const rules = [
  [/(^|[;&|]\s*)sudo\b/u, "sudo is not allowed from this project hook"],
  [/\bgit\s+reset\s+--hard\b/u, "git reset --hard can destroy uncommitted work"],
  [/\bgit\s+clean\s+[^\n]*-[^\n]*f/u, "git clean with force can delete untracked research and drafts"],
  [/\bgit\s+push\b[^\n]*(--force|-f\b)/u, "force-push is blocked"],
  [/\bgit\s+(checkout\s+--\s+\.|restore\s+\.)/u, "bulk restoration can discard edits"],
  [/\brm\s+-(?:[^\s]*r[^\s]*f|[^\s]*f[^\s]*r)\b/u, "recursive force deletion is blocked; remove targeted files explicitly"],
  [/\bfind\b[^\n]*\s-delete\b/u, "find -delete is blocked"],
  [/\b(?:curl|wget)\b[^\n]*\|\s*(?:sh|bash|zsh)\b/u, "piping network content into a shell is blocked"],
  [/\b(?:mkfs|fdisk|parted)\b/u, "disk modification command is blocked"],
  [/\bdd\s+[^\n]*\bof=/u, "raw disk/file overwrite command is blocked"],
  [/\bnpm\s+publish\b/u, "publishing packages is outside this repository workflow"],
  [/\bchmod\s+-R\s+777\b/u, "recursive world-writable permissions are blocked"],
  [/(?:^|[\s/])\.env(?:[\s'";]|$)/u, "do not read or print .env from Claude Bash; use .env.example and let the user manage secrets"],
  [/datasets\/raw\/private\//u, "private raw datasets must not be read through Claude Bash"],
  [/research\/raw\//u, "unreviewed raw source copies are outside the public workflow"],
];

for (const [pattern, reason] of rules) {
  if (pattern.test(command)) {
    console.error(`Blocked command: ${reason}`);
    process.exit(2);
  }
}
process.exit(0);
