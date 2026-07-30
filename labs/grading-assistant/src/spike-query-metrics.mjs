/**
 * ⚠️ スパイク（使い捨て）: Metrics API の dimension を実測するスクリプト
 *
 * 指示: my_learning_notes/cc_prompts/2026-07-25-spike-segment-dimensions.md
 * 記録: my_learning_notes/runs/2026-07-25-spike-segment-dimensions.md
 * 対になる送信側: labs/grading-assistant/src/spike-send-probe.mjs（捨てるときは両方）
 *
 * v1 (`/api/public/metrics`) と v2 (`/api/public/v2/metrics`) の両方へ同じクエリを投げ、
 * dimension ごとに「通る / エラー / 空が返る」を記録する。エラー本文は切らずに出す。
 *
 * 実行: node --env-file=.env labs/grading-assistant/src/spike-query-metrics.mjs
 */

const BASE_URL = process.env.LANGFUSE_BASE_URL;
const AUTH = `Basic ${Buffer.from(`${process.env.LANGFUSE_PUBLIC_KEY}:${process.env.LANGFUSE_SECRET_KEY}`).toString("base64")}`;

const FROM = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();
const TO = new Date(Date.now() + 60 * 60 * 1000).toISOString();
const ENVIRONMENT_FILTER = {
  column: "environment",
  operator: "=",
  value: "probe",
  type: "string",
};

/** @param {"v1"|"v2"} version @param {object} query */
async function metrics(version, query) {
  const path = version === "v1" ? "/api/public/metrics" : "/api/public/v2/metrics";
  const url = new URL(path, BASE_URL);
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

const CASES = [
  {
    id: "Q1 scores-numeric × observationModelName（世代別の平均スコア）",
    query: {
      view: "scores-numeric",
      dimensions: [{ field: "observationModelName" }],
      metrics: [{ measure: "value", aggregation: "avg" }],
      filters: [
        ENVIRONMENT_FILTER,
        { column: "name", operator: "=", value: "grade_score", type: "string" },
      ],
    },
  },
  {
    id: "Q2-1 scores-numeric × traceName（case_type を trace 名へ）",
    query: {
      view: "scores-numeric",
      dimensions: [{ field: "traceName" }],
      metrics: [{ measure: "value", aggregation: "avg" }],
      filters: [
        ENVIRONMENT_FILTER,
        { column: "name", operator: "=", value: "grade_score", type: "string" },
      ],
    },
  },
  {
    id: "Q2-3 scores-numeric × name（case_type を score 名へ）",
    query: {
      view: "scores-numeric",
      dimensions: [{ field: "name" }],
      metrics: [{ measure: "value", aggregation: "avg" }],
      filters: [ENVIRONMENT_FILTER],
    },
  },
  {
    id: "Q2-2 scores-numeric × tags（v1 のドキュメントには無い＝失敗予想）",
    query: {
      view: "scores-numeric",
      dimensions: [{ field: "tags" }],
      metrics: [{ measure: "value", aggregation: "avg" }],
      filters: [
        ENVIRONMENT_FILTER,
        { column: "name", operator: "=", value: "grade_score", type: "string" },
      ],
    },
  },
  {
    id: "Q3 scores-numeric × source（人間 ANNOTATION / コード API）",
    query: {
      view: "scores-numeric",
      dimensions: [{ field: "source" }],
      metrics: [{ measure: "value", aggregation: "avg" }],
      filters: [ENVIRONMENT_FILTER],
    },
  },
  {
    id: "Q4 observations × tags",
    query: {
      view: "observations",
      dimensions: [{ field: "tags" }],
      metrics: [{ measure: "count", aggregation: "count" }],
      filters: [ENVIRONMENT_FILTER],
    },
  },
  {
    id: "★2次元同時 scores-numeric × [observationModelName, traceName]（05の本命）",
    query: {
      view: "scores-numeric",
      dimensions: [{ field: "observationModelName" }, { field: "traceName" }],
      metrics: [{ measure: "value", aggregation: "avg" }],
      filters: [
        ENVIRONMENT_FILTER,
        { column: "name", operator: "=", value: "grade_score", type: "string" },
      ],
      config: { row_limit: 100 },
    },
  },
  {
    id: "★2次元同時 scores-numeric × [observationModelName, tags]",
    query: {
      view: "scores-numeric",
      dimensions: [{ field: "observationModelName" }, { field: "tags" }],
      metrics: [{ measure: "value", aggregation: "avg" }],
      filters: [
        ENVIRONMENT_FILTER,
        { column: "name", operator: "=", value: "grade_score", type: "string" },
      ],
      config: { row_limit: 200 },
    },
  },
  {
    id: "対照 scores-numeric × metadata（次元にならないことの確認）",
    query: {
      view: "scores-numeric",
      dimensions: [{ field: "metadata" }],
      metrics: [{ measure: "value", aggregation: "avg" }],
      filters: [ENVIRONMENT_FILTER],
    },
  },
  {
    id: "対照 scores-numeric × case_type（存在しない次元名）",
    query: {
      view: "scores-numeric",
      dimensions: [{ field: "case_type" }],
      metrics: [{ measure: "value", aggregation: "avg" }],
      filters: [ENVIRONMENT_FILTER],
    },
  },
  {
    id: "参考 scores-numeric × observationName（case_type を observation 名へ）",
    query: {
      view: "scores-numeric",
      dimensions: [{ field: "observationName" }],
      metrics: [{ measure: "value", aggregation: "avg" }],
      filters: [
        ENVIRONMENT_FILTER,
        { column: "name", operator: "=", value: "grade_score", type: "string" },
      ],
    },
  },
  {
    id: "参考 scores-numeric × version",
    query: {
      view: "scores-numeric",
      dimensions: [{ field: "traceVersion" }],
      metrics: [{ measure: "value", aggregation: "avg" }],
      filters: [
        ENVIRONMENT_FILTER,
        { column: "name", operator: "=", value: "grade_score", type: "string" },
      ],
    },
  },
  {
    id: "参考 traces × tags（v1 のみ。metric にスコア値が無いことの確認）",
    query: {
      view: "traces",
      dimensions: [{ field: "tags" }],
      metrics: [{ measure: "count", aggregation: "count" }],
      filters: [ENVIRONMENT_FILTER],
    },
  },
  {
    id: "参考 human スコアを observationModelName × source で割る",
    query: {
      view: "scores-numeric",
      dimensions: [{ field: "source" }, { field: "observationModelName" }],
      metrics: [{ measure: "value", aggregation: "avg" }],
      filters: [ENVIRONMENT_FILTER],
      config: { row_limit: 100 },
    },
  },
];

for (const testCase of CASES) {
  console.log(`\n================ ${testCase.id} ================`);
  for (const version of ["v1", "v2"]) {
    const result = await metrics(version, testCase.query);
    const rows = Array.isArray(result.body?.data) ? result.body.data : null;
    const verdict =
      result.status >= 300
        ? "ERROR"
        : rows === null
          ? "UNEXPECTED"
          : rows.length === 0
            ? "EMPTY"
            : `OK rows=${rows.length}`;
    console.log(`--- ${version}: HTTP ${result.status} → ${verdict}`);
    if (result.status >= 300) {
      console.log(
        typeof result.body === "string" ? result.body : JSON.stringify(result.body, null, 2),
      );
    } else if (rows) {
      console.log(JSON.stringify(rows, null, 2));
    } else {
      console.log(JSON.stringify(result.body, null, 2));
    }
  }
}
