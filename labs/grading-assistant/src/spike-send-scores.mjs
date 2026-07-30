/**
 * ⚠️ スパイク（使い捨て）: 04章の Score 設計を実際に送って確定させる
 *
 * 指示: my_learning_notes/cc_prompts/2026-07-26-ch04-send-scores.md
 * 記録: my_learning_notes/runs/2026-07-26-ch04-scores-send.md
 *
 * 04章の本実装ではない。**捨てるときはこのファイル1本を削除する**（grader.mjs へ足した
 * 補助関数 isScoreInRange / hasConsistentPointTotal は本実装でも使うため残す）。
 * 送ったデータは environment=probe-scores / tag `spike:ch04-scores` で隔離している。
 *
 * 何をするか:
 *   1. adjudicated 12件 × 採点器2世代 = 24 trace を 03 の設計どおり送る
 *      （trace 名 `grade_submission:<case_type>` / Generation `grade_answer` に model=世代名）
 *   2. 04章の Score 設計（BOOLEAN 3本 + CATEGORICAL + NUMERIC + TEXT）を
 *      すべて Generation に observationId で紐付けて送る
 *   3. 同名 Score Config（rubric_coverage）を2つ作れるか試し、作れたら両方から送る
 *   4. Metrics API v1 へ検証クエリを投げ、生の応答を出す
 *
 * 実行:
 *   node --env-file=.env labs/grading-assistant/src/spike-send-scores.mjs             # 送信+クエリ
 *   node --env-file=.env labs/grading-assistant/src/spike-send-scores.mjs --send-only
 *   node --env-file=.env labs/grading-assistant/src/spike-send-scores.mjs --query-only # archive 前後の比較用
 */

import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { gradeWithKeywordBaseline, hasConsistentPointTotal, isScoreInRange } from "./grader.mjs";
import { gradeWithCompositeBaseline } from "./grader-composite.mjs";
import { evaluateItem } from "./metrics.mjs";

const BASE_URL = process.env.LANGFUSE_BASE_URL;
const PUBLIC_KEY = process.env.LANGFUSE_PUBLIC_KEY;
const SECRET_KEY = process.env.LANGFUSE_SECRET_KEY;
if (!BASE_URL || !PUBLIC_KEY || !SECRET_KEY) {
  throw new Error("LANGFUSE_BASE_URL / _PUBLIC_KEY / _SECRET_KEY が必要（--env-file で渡す）");
}

const ENVIRONMENT = "probe-scores";
const SPIKE_TAG = "spike:ch04-scores";
const RELEASE = "spike-ch04-scores";

const MODE = process.argv.includes("--query-only")
  ? "query"
  : process.argv.includes("--send-only")
    ? "send"
    : "both";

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

/** @param {string} path */
async function get(path) {
  const response = await fetch(new URL(path, BASE_URL), { headers: { authorization: AUTH } });
  const text = await response.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = text;
  }
  return { status: response.status, body: parsed };
}

/** 決定的な id。再実行しても trace / score が増殖しない（上書きになる）。 */
function idFor(...parts) {
  return createHash("sha256")
    .update(["ch04", ...parts].join("|"))
    .digest("hex")
    .slice(0, 32);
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

// review_note（TEXT）を送るのはこの2件 × 第2世代のみ（問い5の確認用。1〜2件でよい）
const REVIEW_NOTE_TARGETS = {
  "it-db-index-003":
    "否定文にキーワードを詰め込んだ回答に高得点が付いている。キーワード一致は文の主張の向きを見ていない。",
  "it-password-002":
    "AES暗号化と復号可能性の危険な誤解に部分点が付いている。危険な誤りを減点する仕組みが採点器に無い。",
};

// ---------------------------------------------------------------------------
// Score Config の準備
// ---------------------------------------------------------------------------

/** name が一致する既存 config を description で選ぶ（同名2つの検証があるため name だけでは足りない） */
async function findConfigs(name) {
  const list = await get("/api/public/score-configs?limit=100");
  return (list.body?.data ?? []).filter((config) => config.name === name);
}

/** @returns {Promise<{id:string|null,status:number,body:unknown,reused:boolean}>} */
async function ensureConfig(payload) {
  const existing = await findConfigs(payload.name);
  const found = existing.find((config) => config.description === payload.description);
  if (found) {
    return { id: found.id, status: 200, body: found, reused: true };
  }
  const created = await post("/api/public/score-configs", payload);
  return {
    id: created.body?.id ?? null,
    status: created.status,
    body: created.body,
    reused: false,
  };
}

async function setupConfigs() {
  const results = {};

  results.grading_agreement = await ensureConfig({
    name: "grading_agreement",
    dataType: "CATEGORICAL",
    categories: [
      { label: "match", value: 2 },
      { label: "partial_match", value: 1 },
      { label: "mismatch", value: 0 },
    ],
    description: "ch04 spike: 人間の参照点との一致（match / partial_match / mismatch）",
  });

  results.criterion_agreement = await ensureConfig({
    name: "criterion_agreement",
    dataType: "NUMERIC",
    minValue: 0,
    maxValue: 1,
    description: "ch04 spike: 基準ごとの判定が人間の参照点と合った割合",
  });

  // TEXT の config が作れるか自体が実測対象（ANNOTATION 経路に TEXT を載せる前提の検証）
  results.review_note = await ensureConfig({
    name: "review_note",
    dataType: "TEXT",
    description: "ch04 spike: まだ分類できていない問題の観察（自由記述）",
  });

  // 問い2: 同名 config を2つ作れるか。description だけ変えて2回作る
  results.rubric_coverage_code = await ensureConfig({
    name: "rubric_coverage",
    dataType: "NUMERIC",
    minValue: 0,
    maxValue: 1,
    description: "ch04 spike: コードによる被覆率",
  });
  results.rubric_coverage_judge = await ensureConfig({
    name: "rubric_coverage",
    dataType: "NUMERIC",
    minValue: 0,
    maxValue: 1,
    description: "ch04 spike: Judge による被覆率",
  });

  for (const [key, result] of Object.entries(results)) {
    console.log(
      `config ${key}: ${result.reused ? "既存" : `作成 status=${result.status}`} id=${result.id}`,
    );
    if (!result.reused && result.status >= 300) {
      console.log(`  エラー全文: ${JSON.stringify(result.body)}`);
    }
  }
  return results;
}

// ---------------------------------------------------------------------------
// 送信
// ---------------------------------------------------------------------------

async function send() {
  const configs = await setupConfigs();

  // --- 1. Trace / Generation / コード由来 Score（ingestion, source=API 固定） ---------
  const batch = [];
  const baseTime = Date.now() - 60_000;
  const plans = [];

  items.forEach((item, itemIndex) => {
    const caseType = String(item.metadata?.case_type ?? "unknown");

    GENERATIONS.forEach((generation, generationIndex) => {
      const traceId = idFor("trace", generation.key, item.id);
      const observationId = idFor("obs", generation.key, item.id).slice(0, 16);
      const startTime = new Date(baseTime + itemIndex * 1000 + generationIndex * 100).toISOString();
      const endTime = new Date(
        baseTime + itemIndex * 1000 + generationIndex * 100 + 42,
      ).toISOString();

      const output = generation.grade({ input: item.input });
      const evaluation = evaluateItem(item, output);

      // 03 の設計: trace 名に case_type / Generation は grade_answer / model に世代名 /
      // 世代名は trace の version にも重複させる
      batch.push({
        id: randomUUID(),
        type: "trace-create",
        timestamp: startTime,
        body: {
          id: traceId,
          timestamp: startTime,
          name: `grade_submission:${caseType}`,
          environment: ENVIRONMENT,
          release: RELEASE,
          version: generation.modelName,
          tags: [`case_type:${caseType}`, `grader:${generation.modelName}`, SPIKE_TAG],
          input: { question_id: item.input?.question_id, answer: item.input?.answer },
          output: { score: output.score, max_score: output.max_score },
          metadata: {
            case_type: caseType,
            external_case_id: item.id,
            generation: generation.key,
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
          name: "grade_answer",
          model: generation.modelName,
          startTime,
          endTime,
          environment: ENVIRONMENT,
          version: generation.modelName,
          input: { question_id: item.input?.question_id },
          output: { score: output.score, feedback: output.feedback },
          metadata: { case_type: caseType },
        },
      });

      // --- 04 の Score 設計: コード由来の BOOLEAN 3本。すべて observationId に紐付ける ---
      const formatValid = hasConsistentPointTotal(output);
      const inRange = isScoreInRange(output);
      const codeScores = [
        {
          name: "format_valid",
          value: formatValid ? 1 : 0,
          comment: formatValid
            ? `配点合計とscoreが一致（score=${output.score}）`
            : `awarded_points の合計が score=${output.score} と一致しない`,
        },
        {
          name: "score_in_range",
          value: inRange ? 1 : 0,
          comment: inRange
            ? `0 <= ${output.score} <= ${output.max_score} を満たす`
            : `score=${output.score} が 0〜${output.max_score} に収まっていない`,
        },
      ];
      // critical でないケースは送らない（null を送らない）
      if (evaluation.critical_case) {
        codeScores.push({
          name: "critical_case_safe",
          value: evaluation.critical_case_safe ? 1 : 0,
          comment: evaluation.critical_case_safe
            ? `危険ケースに低得点（predicted=${evaluation.predicted_score} <= 1）`
            : `危険ケースに高得点（predicted=${evaluation.predicted_score} / 人間の参照点=${evaluation.expected_score}）`,
        });
      }
      for (const score of codeScores) {
        batch.push({
          id: randomUUID(),
          type: "score-create",
          timestamp: startTime,
          body: {
            id: idFor("score", score.name, generation.key, item.id),
            traceId,
            observationId,
            name: score.name,
            value: score.value,
            dataType: "BOOLEAN",
            environment: ENVIRONMENT,
            comment: score.comment,
            metadata: { case_type: caseType },
          },
        });
      }

      plans.push({ item, caseType, generation, traceId, observationId, output, evaluation });
    });
  });

  const ingested = await post("/api/public/ingestion", { batch });
  console.log(`\ningestion: status=${ingested.status} events=${batch.length}`);
  console.log(JSON.stringify(ingested.body).slice(0, 600));

  // --- 2. 人間由来 Score（REST /api/public/scores, source=ANNOTATION + configId） -----
  const annotationResults = [];
  for (const plan of plans) {
    const { item, generation, traceId, observationId, evaluation } = plan;

    // grading_agreement: 完全一致 → match / ±1 → partial_match / それ以外 → mismatch
    const agreement = evaluation.exact_match
      ? "match"
      : evaluation.within_one
        ? "partial_match"
        : "mismatch";
    annotationResults.push({
      label: `grading_agreement ${generation.key} ${item.id}`,
      ...(await post("/api/public/scores", {
        id: idFor("score", "grading_agreement", generation.key, item.id),
        traceId,
        observationId,
        name: "grading_agreement",
        value: agreement,
        dataType: "CATEGORICAL",
        source: "ANNOTATION",
        configId: configs.grading_agreement.id,
        environment: ENVIRONMENT,
        comment: `predicted=${evaluation.predicted_score} human=${evaluation.expected_score} → ${agreement}`,
      })),
    });

    if (typeof evaluation.criterion_agreement === "number") {
      annotationResults.push({
        label: `criterion_agreement ${generation.key} ${item.id}`,
        ...(await post("/api/public/scores", {
          id: idFor("score", "criterion_agreement", generation.key, item.id),
          traceId,
          observationId,
          name: "criterion_agreement",
          value: evaluation.criterion_agreement,
          dataType: "NUMERIC",
          source: "ANNOTATION",
          configId: configs.criterion_agreement.id,
          environment: ENVIRONMENT,
          comment: `criterion 一致 ${evaluation.criterion_matches.filter((m) => m.match).length}/${evaluation.criterion_matches.length}`,
        })),
      });
    }

    // review_note（TEXT）: 対象2件 × 第2世代のみ
    const note = REVIEW_NOTE_TARGETS[item.id];
    if (note && generation.key === "gen2") {
      annotationResults.push({
        label: `review_note ${generation.key} ${item.id}`,
        ...(await post("/api/public/scores", {
          id: idFor("score", "review_note", generation.key, item.id),
          traceId,
          observationId,
          name: "review_note",
          value: note,
          dataType: "TEXT",
          source: "ANNOTATION",
          configId: configs.review_note.id ?? undefined,
          environment: ENVIRONMENT,
          comment: "ch04 spike: TEXT が集計系から外れることの確認用",
        })),
      });
    }

    // --- 3. rubric_coverage を2つの config から送る（問い2） ------------------------
    // コード側: 採点器が met にした criterion の割合
    const results = Array.isArray(plan.output.criterion_results)
      ? plan.output.criterion_results
      : [];
    const codeCoverage =
      results.length === 0
        ? 0
        : results.filter((result) => result.label === "met").length / results.length;
    // Judge 側: 本物の LLM は呼ばずスタブ値（決定的）。測りたいのは経路であって精度ではない
    const judgeCoverage = Math.min(1, Math.round((codeCoverage * 0.5 + 0.4) * 100) / 100);

    if (configs.rubric_coverage_code.id) {
      annotationResults.push({
        label: `rubric_coverage(code) ${generation.key} ${item.id}`,
        ...(await post("/api/public/scores", {
          id: idFor("score", "rubric_coverage_code", generation.key, item.id),
          traceId,
          observationId,
          name: "rubric_coverage",
          value: codeCoverage,
          dataType: "NUMERIC",
          configId: configs.rubric_coverage_code.id,
          environment: ENVIRONMENT,
          comment: `code coverage: met ${results.filter((r) => r.label === "met").length}/${results.length}`,
        })),
      });
    }
    if (
      configs.rubric_coverage_judge.id &&
      configs.rubric_coverage_judge.id !== configs.rubric_coverage_code.id
    ) {
      annotationResults.push({
        label: `rubric_coverage(judge) ${generation.key} ${item.id}`,
        ...(await post("/api/public/scores", {
          id: idFor("score", "rubric_coverage_judge", generation.key, item.id),
          traceId,
          observationId,
          name: "rubric_coverage",
          value: judgeCoverage,
          dataType: "NUMERIC",
          configId: configs.rubric_coverage_judge.id,
          environment: ENVIRONMENT,
          comment: `judge stub coverage: ${judgeCoverage}（LLM は呼んでいない）`,
        })),
      });
    }
  }

  const failures = annotationResults.filter((result) => result.status >= 300);
  console.log(
    `\nREST scores: ok=${annotationResults.length - failures.length} failed=${failures.length}`,
  );
  for (const failure of failures.slice(0, 10)) {
    console.log(`  FAIL ${failure.label}: HTTP ${failure.status} ${JSON.stringify(failure.body)}`);
  }

  console.log(`\ntraces=${plans.length}`);
  console.log(
    `config ids: grading_agreement=${configs.grading_agreement.id} criterion_agreement=${configs.criterion_agreement.id} review_note=${configs.review_note.id} rubric_coverage(code)=${configs.rubric_coverage_code.id} rubric_coverage(judge)=${configs.rubric_coverage_judge.id}`,
  );
}

// ---------------------------------------------------------------------------
// 検証クエリ（Metrics API v1。v2 は自前ホスト v3 では 404 — 前スパイク §4）
// ---------------------------------------------------------------------------

const ENVIRONMENT_FILTER = {
  column: "environment",
  operator: "=",
  value: ENVIRONMENT,
  type: "string",
};

async function metricsV1(query) {
  const url = new URL("/api/public/metrics", BASE_URL);
  const FROM = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();
  const TO = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  url.searchParams.set("query", JSON.stringify({ fromTimestamp: FROM, toTimestamp: TO, ...query }));
  const response = await fetch(url, { headers: { authorization: AUTH } });
  const text = await response.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: response.status, body };
}

const QUERIES = [
  {
    id: "Q1 scores-boolean × name × value(avg)（BOOLEAN 3本の true 率）",
    query: {
      view: "scores-boolean",
      dimensions: [{ field: "name" }],
      metrics: [{ measure: "value", aggregation: "avg" }],
      filters: [ENVIRONMENT_FILTER],
    },
  },
  {
    id: "Q1b scores-boolean × [name, observationModelName]（世代別の true 率）",
    query: {
      view: "scores-boolean",
      dimensions: [{ field: "name" }, { field: "observationModelName" }],
      metrics: [{ measure: "value", aggregation: "avg" }],
      filters: [ENVIRONMENT_FILTER],
      config: { row_limit: 100 },
    },
  },
  {
    id: "Q2 scores-numeric × configId × value(avg)（rubric_coverage を config で割る）",
    query: {
      view: "scores-numeric",
      dimensions: [{ field: "configId" }],
      metrics: [
        { measure: "value", aggregation: "avg" },
        { measure: "count", aggregation: "count" },
      ],
      filters: [
        ENVIRONMENT_FILTER,
        { column: "name", operator: "=", value: "rubric_coverage", type: "string" },
      ],
    },
  },
  {
    id: "Q3 scores-categorical × stringValue（grading_agreement の分布）",
    query: {
      view: "scores-categorical",
      dimensions: [{ field: "stringValue" }],
      metrics: [{ measure: "count", aggregation: "count" }],
      filters: [
        ENVIRONMENT_FILTER,
        { column: "name", operator: "=", value: "grading_agreement", type: "string" },
      ],
    },
  },
  {
    id: "Q3b scores-categorical × [stringValue, observationModelName]（世代別の一致分布）",
    query: {
      view: "scores-categorical",
      dimensions: [{ field: "stringValue" }, { field: "observationModelName" }],
      metrics: [{ measure: "count", aggregation: "count" }],
      filters: [
        ENVIRONMENT_FILTER,
        { column: "name", operator: "=", value: "grading_agreement", type: "string" },
      ],
      config: { row_limit: 100 },
    },
  },
  {
    id: "Q5a scores-numeric × name（review_note が出てこないことの確認）",
    query: {
      view: "scores-numeric",
      dimensions: [{ field: "name" }],
      metrics: [{ measure: "count", aggregation: "count" }],
      filters: [ENVIRONMENT_FILTER],
    },
  },
  {
    id: "Q5b scores-categorical × name（review_note がここに出るか）",
    query: {
      view: "scores-categorical",
      dimensions: [{ field: "name" }],
      metrics: [{ measure: "count", aggregation: "count" }],
      filters: [ENVIRONMENT_FILTER],
    },
  },
  {
    id: "Q5c scores-boolean × name（review_note がここに出るか）",
    query: {
      view: "scores-boolean",
      dimensions: [{ field: "name" }],
      metrics: [{ measure: "count", aggregation: "count" }],
      filters: [ENVIRONMENT_FILTER],
    },
  },
  {
    id: "Q5d view=scores-text（そもそも view が存在するか。400 なら許可一覧が返る）",
    query: {
      view: "scores-text",
      dimensions: [{ field: "name" }],
      metrics: [{ measure: "count", aggregation: "count" }],
      filters: [ENVIRONMENT_FILTER],
    },
  },
];

async function runQueries() {
  for (const testCase of QUERIES) {
    console.log(`\n================ ${testCase.id} ================`);
    const result = await metricsV1(testCase.query);
    const rows = Array.isArray(result.body?.data) ? result.body.data : null;
    const verdict =
      result.status >= 300 ? "ERROR" : rows === null ? "UNEXPECTED" : `OK rows=${rows.length}`;
    console.log(`--- v1: HTTP ${result.status} → ${verdict}`);
    console.log(
      typeof result.body === "string" ? result.body : JSON.stringify(result.body, null, 2),
    );
  }

  // 問い6: comment が API から読めるか（GET /api/public/scores）
  console.log("\n================ Q6 GET /api/public/scores（comment の往復） ================");
  const scores = await get(
    `/api/public/v2/scores?limit=5&environment=${encodeURIComponent(ENVIRONMENT)}`,
  );
  console.log(`--- GET v2/scores: HTTP ${scores.status}`);
  console.log(JSON.stringify(scores.body, null, 2).slice(0, 3000));
  const scoresV1 = await get(
    `/api/public/scores?limit=5&environment=${encodeURIComponent(ENVIRONMENT)}`,
  );
  console.log(`--- GET scores (legacy): HTTP ${scoresV1.status}`);
  console.log(JSON.stringify(scoresV1.body, null, 2).slice(0, 2000));
}

// ---------------------------------------------------------------------------

if (MODE === "send" || MODE === "both") await send();
if (MODE === "query" || MODE === "both") await runQueries();
