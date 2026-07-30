/**
 * ⚠️ スパイク（使い捨て）: セグメント次元の検証用プローブ送信スクリプト
 *
 * 指示: my_learning_notes/cc_prompts/2026-07-25-spike-segment-dimensions.md
 * 記録: my_learning_notes/runs/2026-07-25-spike-segment-dimensions.md
 *
 * 03章の本実装ではない。**捨てるときは以下の2ファイルをセットで削除する**:
 *   - labs/grading-assistant/src/spike-send-probe.mjs   (これ)
 *   - labs/grading-assistant/src/spike-query-metrics.mjs (計測側)
 * 送ったデータは environment=probe / tag `spike:segment-dimensions` で隔離しているため、
 * UI の Environment フィルタで除外・削除できる。
 *
 * 何をするか:
 *   adjudicated 12件 × 採点器2世代 = 24 trace を Ingestion API で送る。
 *   `case_type` を「次元になりうる置き場」すべてへ冗長に載せる（trace 名 / tag / score 名 /
 *   observation 名 / metadata）。trace とタグは immutable なので一度で試し切る。
 *
 * 実行: node --env-file=.env labs/grading-assistant/src/spike-send-probe.mjs
 */

import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { gradeWithKeywordBaseline } from "./grader.mjs";
import { gradeWithCompositeBaseline } from "./grader-composite.mjs";

const BASE_URL = process.env.LANGFUSE_BASE_URL;
const PUBLIC_KEY = process.env.LANGFUSE_PUBLIC_KEY;
const SECRET_KEY = process.env.LANGFUSE_SECRET_KEY;
if (!BASE_URL || !PUBLIC_KEY || !SECRET_KEY) {
  throw new Error("LANGFUSE_BASE_URL / _PUBLIC_KEY / _SECRET_KEY が必要（--env-file で渡す）");
}

const ENVIRONMENT = "probe";
const SPIKE_TAG = "spike:segment-dimensions";
const RELEASE = "spike-segment-dimensions";

const AUTH = `Basic ${Buffer.from(`${PUBLIC_KEY}:${SECRET_KEY}`).toString("base64")}`;

/** @param {string} path @param {unknown} body */
async function post(path, body) {
  const response = await fetch(new URL(path, BASE_URL), {
    method: "POST",
    headers: { authorization: AUTH, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = text;
  }
  return { status: response.status, body: parsed };
}

/** 決定的な id。再実行しても trace が増殖しない（上書きになる）。 */
function idFor(...parts) {
  return createHash("sha256").update(parts.join("|")).digest("hex").slice(0, 32);
}

const GENERATIONS = [
  {
    key: "gen1",
    modelName: "keyword-baseline-v0.1",
    grade: (item) => gradeWithKeywordBaseline(item),
  },
  {
    key: "gen2",
    modelName: "composite-baseline-v0.2",
    grade: (item) => gradeWithCompositeBaseline(item),
  },
];

const datasetPath = resolve("datasets/adjudicated/it-training-v0.1.jsonl");
const items = (await readFile(datasetPath, "utf8"))
  .split(/\r?\n/u)
  .map((line) => line.trim())
  .filter(Boolean)
  .map((line) => JSON.parse(line));

console.log(`items=${items.length} generations=${GENERATIONS.length}`);

// --- 1. 人間スコア用の score config（source=ANNOTATION は configId 必須） -------------
// 公式 spec 実測: legacyCreateScoreSource は API | ANNOTATION のみ。EVAL は受け付けない。
const HUMAN_SCORE_NAME = "human_reference_score";
let humanConfigId = null;
{
  const list = await fetch(new URL("/api/public/score-configs?limit=100", BASE_URL), {
    headers: { authorization: AUTH },
  });
  const existing = await list.json();
  const found = (existing?.data ?? []).find((config) => config.name === HUMAN_SCORE_NAME);
  if (found) {
    humanConfigId = found.id;
    console.log(`score-config 既存: ${HUMAN_SCORE_NAME} -> ${humanConfigId}`);
  } else {
    const created = await post("/api/public/score-configs", {
      name: HUMAN_SCORE_NAME,
      dataType: "NUMERIC",
      minValue: 0,
      maxValue: 5,
      description: "spike: 人間の正解点（source=ANNOTATION が次元として割れるかの検証用）",
    });
    console.log("score-config 作成:", created.status, JSON.stringify(created.body).slice(0, 300));
    humanConfigId = created.body?.id ?? null;
  }
}

// --- 2. Trace / Generation / コード由来 Score を Ingestion API で送る ----------------
const batch = [];
const baseTime = Date.now() - 60_000;
const sent = [];

items.forEach((item, itemIndex) => {
  const caseType = String(item.metadata?.case_type ?? "unknown");
  const expectedScore = Number(item.expected_output?.score ?? 0);

  GENERATIONS.forEach((generation, generationIndex) => {
    const traceId = idFor("trace", generation.key, item.id);
    const observationId = idFor("obs", generation.key, item.id).slice(0, 16);
    const startTime = new Date(baseTime + itemIndex * 1000 + generationIndex * 100).toISOString();
    const endTime = new Date(
      baseTime + itemIndex * 1000 + generationIndex * 100 + 42,
    ).toISOString();

    const output = generation.grade({ input: item.input });
    const matchedBy = (output.criterion_results ?? [])
      .map((result) => result.matched_by ?? "keyword-only")
      .join(",");
    const similarity = (output.criterion_results ?? [])
      .map((result) => (typeof result.similarity === "number" ? result.similarity : null))
      .filter((value) => value !== null);

    // case_type を「次元になりうる置き場」すべてへ冗長に載せる。
    const traceName = `grade_submission:${caseType}`; // ① trace 名
    const traceTags = [`case_type:${caseType}`, `grader:${generation.modelName}`, SPIKE_TAG]; // ② tag
    const scoreNameWithCaseType = `grade.${caseType}`; // ③ score 名
    const observationName = `grade:${caseType}`; // ④ observation 名

    batch.push({
      id: randomUUID(),
      type: "trace-create",
      timestamp: startTime,
      body: {
        id: traceId,
        timestamp: startTime,
        name: traceName,
        environment: ENVIRONMENT,
        release: RELEASE,
        version: generation.modelName,
        tags: traceTags,
        input: { question_id: item.input?.question_id, answer: item.input?.answer },
        output: { score: output.score, max_score: output.max_score },
        metadata: {
          case_type: caseType, // 対照: metadata は次元にならないはず
          topic: item.metadata?.topic,
          difficulty: item.metadata?.difficulty,
          generation: generation.key,
          external_case_id: item.id,
          spike: SPIKE_TAG,
        },
      },
    });

    batch.push({
      id: randomUUID(),
      type: "generation-create",
      timestamp: startTime,
      body: {
        id: observationId,
        traceId,
        type: "GENERATION",
        name: observationName,
        model: generation.modelName, // ← 世代を observationModelName へ載せる（本命）
        startTime,
        endTime,
        environment: ENVIRONMENT,
        version: generation.modelName,
        input: { question_id: item.input?.question_id },
        output: { score: output.score, feedback: output.feedback },
        metadata: {
          case_type: caseType,
          matched_by: matchedBy,
          similarity_values: similarity,
          threshold: output.threshold ?? null,
        },
      },
    });

    // コード由来スコア（ingestion 経路 = source は API 固定。ScoreBody に source 欄が無い）
    for (const scoreName of [scoreNameWithCaseType, "grade_score"]) {
      batch.push({
        id: randomUUID(),
        type: "score-create",
        timestamp: startTime,
        body: {
          id: idFor("score", scoreName, generation.key, item.id),
          traceId,
          observationId, // observation に紐付けないと observationModelName が付かない
          name: scoreName,
          value: output.score,
          dataType: "NUMERIC",
          environment: ENVIRONMENT,
          comment: `spike: predicted=${output.score} expected=${expectedScore}`,
          metadata: { case_type: caseType, matched_by: matchedBy },
        },
      });
    }

    sent.push({ item: item.id, caseType, generation: generation.key, traceId, observationId });
  });
});

const ingested = await post("/api/public/ingestion", { batch });
console.log(`ingestion: status=${ingested.status} events=${batch.length}`);
console.log(JSON.stringify(ingested.body).slice(0, 600));

// --- 3. 人間の正解点は REST /api/public/scores で source=ANNOTATION として送る ---------
// 軸3（人間 / コード / LLM）が `source` 次元で割れるかの検証。
const humanResults = [];
for (const item of items) {
  const caseType = String(item.metadata?.case_type ?? "unknown");
  for (const generation of GENERATIONS) {
    const traceId = idFor("trace", generation.key, item.id);
    const observationId = idFor("obs", generation.key, item.id).slice(0, 16);
    const result = await post("/api/public/scores", {
      id: idFor("human-score", generation.key, item.id),
      traceId,
      observationId,
      name: HUMAN_SCORE_NAME,
      value: Number(item.expected_output?.score ?? 0),
      source: "ANNOTATION",
      configId: humanConfigId,
      environment: ENVIRONMENT,
      comment: `spike: human reference for ${item.id}`,
      metadata: { case_type: caseType },
    });
    humanResults.push({
      item: item.id,
      generation: generation.key,
      status: result.status,
      body: result.body,
    });
  }
}
const humanFailures = humanResults.filter((result) => result.status >= 300);
console.log(
  `human scores: ok=${humanResults.length - humanFailures.length} failed=${humanFailures.length}`,
);
if (humanFailures.length > 0) {
  console.log("最初の失敗:", JSON.stringify(humanFailures[0]).slice(0, 800));
}

console.log(`traces=${sent.length} 例: ${sent[0].traceId} (${sent[0].caseType})`);
console.log(
  `case_type 一覧: ${[...new Set(sent.map((entry) => entry.caseType))].sort().join(", ")}`,
);
