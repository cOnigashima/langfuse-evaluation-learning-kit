import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

/**
 * @param {string} filePath
 * @returns {Promise<unknown[]>}
 */
export async function readJsonl(filePath) {
  const text = await readFile(filePath, "utf8");
  const records = [];

  for (const [index, rawLine] of text.split(/\r?\n/u).entries()) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    try {
      records.push(JSON.parse(line));
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`${filePath}:${index + 1}: invalid JSON: ${reason}`);
    }
  }

  return records;
}

/**
 * @param {string} filePath
 * @param {unknown} value
 */
export async function writeJson(filePath, value) {
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

/**
 * @param {string} filePath
 * @param {string} text
 */
export async function writeText(filePath, text) {
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(filePath, text.endsWith("\n") ? text : `${text}\n`, "utf8");
}
