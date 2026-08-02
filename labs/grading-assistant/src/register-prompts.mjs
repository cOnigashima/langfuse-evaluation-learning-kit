#!/usr/bin/env node
/**
 * 05章: prompts/grading/ のローカル正本を Langfuse Prompt Management へ登録する。
 *
 * - ローカルの vNNN.md を番号順に hosted の version 1..N へ対応させる
 * - 既存 hosted 版とはローカルの System/User 本文で突き合わせ、欠けている版だけ作る
 * - `--set-label <label> --version <n>` で label を付け替える（ロールバックもこれ）
 * - 登録・label 変更のあと、registry.json の langfuse_version / labels を実測値で埋める
 *
 * 実行例:
 *   node --env-file=.env labs/grading-assistant/src/register-prompts.mjs
 *   node --env-file=.env labs/grading-assistant/src/register-prompts.mjs --status
 *   node --env-file=.env labs/grading-assistant/src/register-prompts.mjs --set-label production --version 3
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

import { LangfuseClient } from "@langfuse/client";

import { parsePromptFile } from "./grader-llm.mjs";

// 07章: Judge のプロンプト（層2）も同じ仕組みで登録する。新しい機能は要らない——
// 対象のディレクトリと名前を差し替えられるようにしただけである（既定値は層1のまま）。
//   node --env-file=.env labs/grading-assistant/src/register-prompts.mjs \
//     --dir prompts/judge --name it-training-grading-judge
let PROMPT_NAME = "it-training-grader";
let GRADING_DIR = "prompts/grading";
const REGISTRY_PATH = "prompts/registry.json";

const args = process.argv.slice(2);
let mode = "register";
let label = null;
let version = null;

for (let index = 0; index < args.length; index += 1) {
  const arg = args[index];
  if (arg === "--status") mode = "status";
  else if (arg === "--set-label") {
    mode = "set-label";
    label = args[++index];
  } else if (arg === "--version") version = Number(args[++index]);
  else if (arg === "--dir") GRADING_DIR = args[++index];
  else if (arg === "--name") PROMPT_NAME = args[++index];
  else throw new Error(`Unknown argument: ${arg}`);
}

if (!process.env.LANGFUSE_PUBLIC_KEY || !process.env.LANGFUSE_SECRET_KEY) {
  throw new Error("LANGFUSE_PUBLIC_KEY / _SECRET_KEY / _BASE_URL が必要（--env-file=.env）");
}

const langfuse = new LangfuseClient();

// --- ローカル正本の読み込み（vNNN.md を番号順に） -----------------------------------

const files = (await readdir(resolve(GRADING_DIR)))
  .filter((file) => /^v\d+\.md$/u.test(file))
  .sort();
const locals = [];
for (const file of files) {
  const text = await readFile(resolve(GRADING_DIR, file), "utf8");
  locals.push({ file, ...parsePromptFile(text, `${GRADING_DIR}/${file}`) });
}

// --- hosted 側の取得と突き合わせ ----------------------------------------------------

async function fetchHostedVersions() {
  // 存在しない版を 404 で探る方式は SDK が ERROR ログを吐き、読者の画面が
  // 「壊れているように見える」ため廃止（2026-08-01 著者FB）。
  // 一覧 API で実在する版番号を先に取り、その版だけを取得する。
  const baseUrl = process.env.LANGFUSE_BASE_URL ?? "http://localhost:3000";
  const auth = Buffer.from(
    `${process.env.LANGFUSE_PUBLIC_KEY}:${process.env.LANGFUSE_SECRET_KEY}`,
  ).toString("base64");
  const response = await fetch(
    `${baseUrl}/api/public/v2/prompts?name=${encodeURIComponent(PROMPT_NAME)}`,
    { headers: { Authorization: `Basic ${auth}` } },
  );
  if (!response.ok) {
    throw new Error(`Prompt 一覧の取得に失敗: ${response.status} ${response.statusText}`);
  }
  const body = await response.json();
  const entry = (body.data ?? []).find((prompt) => prompt.name === PROMPT_NAME);
  const versionNumbers = (entry?.versions ?? []).slice().sort((a, b) => a - b);

  const versions = [];
  for (const versionNumber of versionNumbers) {
    versions.push(
      await langfuse.prompt.get(PROMPT_NAME, {
        version: versionNumber,
        type: "chat",
        cacheTtlSeconds: 0,
      }),
    );
  }
  return versions;
}

/** @param {any} hostedVersion */
function messagesOf(hostedVersion) {
  return hostedVersion.prompt.map((message) => ({
    role: message.role,
    content: message.content,
  }));
}

/** @param {any} local */
function localMessages(local) {
  return [
    { role: "system", content: local.system },
    { role: "user", content: local.user },
  ];
}

/** @param {any} hostedVersion @param {any} local */
function sameContent(hostedVersion, local) {
  const hosted = messagesOf(hostedVersion);
  const expected = localMessages(local);
  return (
    hosted.length === expected.length &&
    hosted.every(
      (message, i) =>
        message.role === expected[i].role && message.content === expected[i].content,
    )
  );
}

// --- registry.json の同期（実測値で埋める。手書きしない） ---------------------------

async function syncRegistry() {
  const hostedNow = await fetchHostedVersions();
  const registry = JSON.parse(await readFile(resolve(REGISTRY_PATH), "utf8"));
  for (const entry of registry.prompts) {
    if (entry.langfuse_prompt_name !== PROMPT_NAME) continue;
    const index = locals.findIndex((local) => `${GRADING_DIR}/${local.file}` === entry.path);
    if (index === -1 || !hostedNow[index]) continue;
    entry.langfuse_version = hostedNow[index].version;
    // "latest" は Langfuse が最新版に自動で付ける可動 label なので registry には書かない
    entry.labels = hostedNow[index].labels.filter((name) => name !== "latest");
  }
  registry.updated_at = new Date().toISOString().slice(0, 10);
  await writeFile(resolve(REGISTRY_PATH), `${JSON.stringify(registry, null, 2)}\n`);
  console.log(
    "registry.json 同期: " +
      registry.prompts
        .map(
          (entry) =>
            `${entry.id}=>${entry.langfuse_version ?? "null"}` +
            (entry.labels?.length ? `[${entry.labels.join(",")}]` : ""),
        )
        .join(" / "),
  );
}

// --- label の付け替え（デプロイもロールバックも同じ操作） ---------------------------

if (mode === "set-label") {
  if (!label || !Number.isFinite(version)) {
    throw new Error("--set-label <label> --version <n> の両方が必要");
  }
  const startedAt = Date.now();
  const updated = await langfuse.prompt.update({
    name: PROMPT_NAME,
    version,
    newLabels: [label],
  });
  console.log(`label '${label}' -> version ${version}（所要 ${Date.now() - startedAt} ms）`);
  console.log(`hosted: version=${updated.version} labels=${JSON.stringify(updated.labels)}`);
  await syncRegistry();
  process.exit(0);
}

// --- 登録（既存版はローカル本文と突き合わせ、欠けている版だけ作る） ------------------

const hosted = await fetchHostedVersions();
console.log(`hosted 既存: ${hosted.length}版 / ローカル: ${locals.length}版`);

if (mode === "register") {
  for (let index = 0; index < locals.length; index += 1) {
    const local = locals[index];
    const existing = hosted[index];
    if (existing) {
      const match = sameContent(existing, local);
      console.log(
        `  version ${existing.version}: 既存（${local.file} と本文${match ? "一致" : "不一致 !!"}）`,
      );
      if (!match) console.log("    ! ローカルと hosted が食い違っている。突き合わせて原因を確認すること");
      continue;
    }
    const created = await langfuse.prompt.create({
      name: PROMPT_NAME,
      type: "chat",
      prompt: localMessages(local),
      labels: [],
      commitMessage: `${local.meta.id ?? local.file}: ${local.meta.hypothesis ?? "(no hypothesis)"}`.slice(
        0,
        500,
      ),
      // config にモデルパラメータを載せる実験（[TODO-VERIFY] プロンプトだけ版管理しても
      // モデル名・温度が漏れると再現できない、への回答候補。読み出して効かせるのは実行側の責務）
      config: {
        local_id: local.meta.id ?? null,
        local_path: `${GRADING_DIR}/${local.file}`,
        output_schema: local.meta.output_schema ?? null,
        variables: local.meta.variables
          ? local.meta.variables.replace(/[\[\]]/gu, "").split(",").map((v) => v.trim()).filter(Boolean)
          : ["question", "rubric_json", "answer"],
        model: "google/gemma-4-26b-a4b-qat",
        temperature: null,
        max_tokens: 8000,
      },
    });
    console.log(`  version ${created.version} <- ${local.file} を登録`);
    hosted[index] = created;
  }
}

// --- 現在地の表示と registry 同期 ---------------------------------------------------

for (let index = 0; index < hosted.length; index += 1) {
  const hostedVersion = hosted[index];
  const local = locals[index];
  console.log(
    `version ${hostedVersion.version}: labels=[${hostedVersion.labels.join(",")}]` +
      (local ? ` <-> ${local.file}（本文${sameContent(hostedVersion, local) ? "一致" : "不一致 !!"}）` : " <-> ローカル対応なし"),
  );
}
await syncRegistry();
