#!/usr/bin/env node
/**
 * 一度きりのセットアップ: Langfuse へローカルモデルの価格定義を登録する。
 *
 * Langfuse は Generation の cost を「モデル定義の単価 × usage」で計算する。
 * ローカルモデルは組み込みの価格表に載っていないため、定義を作らないと
 * token は出るのに cost 欄が空のままになる（2026-07-26 実測）。
 *
 * ★ここで登録する単価は架空である。ローカル実行に市場価格は存在しない。
 *   input / output とも $1.00 per 1M tokens に揃えてあるので、UI に出る cost は
 *   「使用トークン数を百万単位でドル表記したもの」と読める。実際の課金額ではない。
 *   本文で cost 欄に触れるときは、この前提を必ず添えること。
 *
 * 実行: node --env-file=.env labs/grading-assistant/src/setup-model-price.mjs
 */
import { env } from "node:process";

const BASE_URL = env.LANGFUSE_BASE_URL;
if (!BASE_URL || !env.LANGFUSE_PUBLIC_KEY || !env.LANGFUSE_SECRET_KEY) {
  throw new Error("LANGFUSE_BASE_URL / _PUBLIC_KEY / _SECRET_KEY が必要（--env-file=.env）");
}
const AUTH = `Basic ${Buffer.from(`${env.LANGFUSE_PUBLIC_KEY}:${env.LANGFUSE_SECRET_KEY}`).toString("base64")}`;

const MODEL_NAME = env.LLM_MODEL ?? "google/gemma-4-26b-a4b-qat";
const PRICE_PER_TOKEN = 0.000001; // = $1.00 / 1M tokens（架空）

const listed = await fetch(new URL("/api/public/models?limit=100", BASE_URL), {
  headers: { authorization: AUTH },
});
const existing = await listed.json();
const already = (existing?.data ?? []).filter((model) => model.modelName === MODEL_NAME);
if (already.length > 0) {
  console.log(`既に登録済み: ${MODEL_NAME}`);
  console.log(JSON.stringify(already, null, 2));
  process.exit(0);
}

const body = {
  modelName: MODEL_NAME,
  matchPattern: `(?i)^${MODEL_NAME.replace(/[.*+?^${}()|[\]\\/-]/gu, "\\$&")}$`,
  unit: "TOKENS",
  inputPrice: PRICE_PER_TOKEN,
  outputPrice: PRICE_PER_TOKEN,
};

const created = await fetch(new URL("/api/public/models", BASE_URL), {
  method: "POST",
  headers: { authorization: AUTH, "content-type": "application/json" },
  body: JSON.stringify(body),
});
const text = await created.text();
console.log(`POST /api/public/models -> ${created.status}`);
console.log(text.slice(0, 1500));
if (created.status >= 300) process.exitCode = 1;
