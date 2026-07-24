import { readdir, readFile, stat } from "node:fs/promises";
import { resolve, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const projectRoot = resolve(fileURLToPath(new URL("../..", import.meta.url)));

/** @param {string} path */
export function fromRoot(path) {
  return resolve(projectRoot, path);
}

/** @param {string} path */
export function displayPath(path) {
  return relative(projectRoot, path).split(sep).join("/");
}

/**
 * @param {string} directory
 * @param {(path:string)=>boolean} [predicate]
 */
export async function walkFiles(directory, predicate = () => true) {
  const output = [];
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error && typeof error === "object" && error.code === "ENOENT") return output;
    throw error;
  }
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) output.push(...(await walkFiles(path, predicate)));
    else if (entry.isFile() && predicate(path)) output.push(path);
  }
  return output;
}

/** @param {string} path */
export async function readJson(path) {
  const text = await readFile(path, "utf8");
  try {
    return JSON.parse(text);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`${displayPath(path)}: invalid JSON: ${reason}`);
  }
}

/** @param {string} path */
export async function readJsonl(path) {
  const text = await readFile(path, "utf8");
  const values = [];
  for (const [index, rawLine] of text.split(/\r?\n/u).entries()) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    try {
      values.push(JSON.parse(line));
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`${displayPath(path)}:${index + 1}: invalid JSON: ${reason}`);
    }
  }
  return values;
}

/** @param {string} text */
export function parseFrontmatter(text) {
  const lines = text.replace(/^\uFEFF/u, "").split(/\r?\n/u);
  if (lines[0]?.trim() !== "---") return { data: {}, body: text, hasFrontmatter: false };
  const end = lines.slice(1).findIndex((line) => line.trim() === "---");
  if (end < 0) return { data: {}, body: text, hasFrontmatter: false };
  const fmLines = lines.slice(1, end + 1);
  const data = {};
  for (const rawLine of fmLines) {
    const match = rawLine.match(/^([A-Za-z0-9_-]+):\s*(.*)$/u);
    if (!match) continue;
    let value = match[2].trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    } else if (value === "true" || value === "false") {
      value = value === "true";
    } else if (value.startsWith("[") && value.endsWith("]")) {
      try {
        value = JSON.parse(value.replace(/'/gu, '"'));
      } catch {
        // Keep the raw value. This parser intentionally supports only the subset used here.
      }
    }
    data[match[1]] = value;
  }
  return {
    data,
    body: lines.slice(end + 2).join("\n"),
    hasFrontmatter: true,
  };
}

/** @param {string} path */
export async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch (error) {
    if (error && typeof error === "object" && error.code === "ENOENT") return false;
    throw error;
  }
}

export function createReporter(name) {
  const errors = [];
  const warnings = [];
  const infos = [];
  return {
    error(message) { errors.push(message); },
    warn(message) { warnings.push(message); },
    info(message) { infos.push(message); },
    get errors() { return errors; },
    get warnings() { return warnings; },
    finish() {
      for (const message of infos) console.log(`ℹ ${message}`);
      for (const message of warnings) console.warn(`⚠ ${message}`);
      for (const message of errors) console.error(`✖ ${message}`);
      if (errors.length) {
        console.error(`${name}: ${errors.length} error(s), ${warnings.length} warning(s)`);
        process.exitCode = 1;
      } else {
        console.log(`✔ ${name}: OK${warnings.length ? ` (${warnings.length} warning(s))` : ""}`);
      }
      return errors.length === 0;
    },
  };
}
