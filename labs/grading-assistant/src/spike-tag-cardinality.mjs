/**
 * ⚠️ スパイク（使い捨て）: `tags` 次元のグループ化単位を確定させる追加プローブ
 *
 * 指示: my_learning_notes/cc_prompts/2026-07-25-spike-segment-dimensions.md
 * 記録: my_learning_notes/runs/2026-07-25-spike-segment-dimensions.md
 * 3点セットで捨てる: spike-send-probe.mjs / spike-query-metrics.mjs / spike-tag-cardinality.mjs
 *
 * 問い: `tags` を dimension にしたとき、グループ化のキーは
 *   (A) 個々のタグ  なのか
 *   (B) タグ配列そのもの（集合単位） なのか。
 * (B) なら「無関係なタグが1つ増えるだけでセグメントが割れる」ため、
 * case_type の置き場として tag は実用にならない。
 *
 * やること: 同じ case_type=complete / 同じ世代の trace を2本追加送信し、
 * 一方にだけ無関係なタグ `noise:extra` を足して、行が割れるかを見る。
 * environment は probe-tagcard に分けて既存24件と混ざらないようにする。
 *
 * 実行: node --env-file=.env labs/grading-assistant/src/spike-tag-cardinality.mjs
 */

import { createHash, randomUUID } from "node:crypto";

const BASE_URL = process.env.LANGFUSE_BASE_URL;
const AUTH = `Basic ${Buffer.from(`${process.env.LANGFUSE_PUBLIC_KEY}:${process.env.LANGFUSE_SECRET_KEY}`).toString("base64")}`;
const ENVIRONMENT = "probe-tagcard";

const idFor = (...parts) => createHash("sha256").update(parts.join("|")).digest("hex").slice(0, 32);

const batch = [];
const now = Date.now() - 30_000;
const variants = [
  { key: "plain", tags: ["case_type:complete", "spike:tag-cardinality"], value: 4 },
  { key: "noisy", tags: ["case_type:complete", "spike:tag-cardinality", "noise:extra"], value: 2 },
];

for (const [index, variant] of variants.entries()) {
  const traceId = idFor("tagcard-trace", variant.key);
  const observationId = idFor("tagcard-obs", variant.key).slice(0, 16);
  const startTime = new Date(now + index * 1000).toISOString();
  batch.push({
    id: randomUUID(),
    type: "trace-create",
    timestamp: startTime,
    body: {
      id: traceId,
      timestamp: startTime,
      name: "grade_submission:complete",
      environment: ENVIRONMENT,
      tags: variant.tags,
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
      name: "grade:complete",
      model: "keyword-baseline-v0.1",
      startTime,
      endTime: new Date(now + index * 1000 + 10).toISOString(),
      environment: ENVIRONMENT,
    },
  });
  batch.push({
    id: randomUUID(),
    type: "score-create",
    timestamp: startTime,
    body: {
      id: idFor("tagcard-score", variant.key),
      traceId,
      observationId,
      name: "grade_score",
      value: variant.value,
      dataType: "NUMERIC",
      environment: ENVIRONMENT,
    },
  });
}

const ingest = await fetch(new URL("/api/public/ingestion", BASE_URL), {
  method: "POST",
  headers: { authorization: AUTH, "content-type": "application/json" },
  body: JSON.stringify({ batch }),
});
console.log("ingestion:", ingest.status);

// ClickHouse への反映を待つ
await new Promise((resolve) => setTimeout(resolve, 8000));

const from = new Date(Date.now() - 60 * 60 * 1000).toISOString();
const to = new Date(Date.now() + 60 * 60 * 1000).toISOString();
const environmentFilter = {
  column: "environment",
  operator: "=",
  value: ENVIRONMENT,
  type: "string",
};

async function metrics(query, label) {
  const url = new URL("/api/public/metrics", BASE_URL);
  url.searchParams.set("query", JSON.stringify({ fromTimestamp: from, toTimestamp: to, ...query }));
  const response = await fetch(url, { headers: { authorization: AUTH } });
  const text = await response.text();
  console.log(`\n--- ${label}: HTTP ${response.status}`);
  console.log(text);
}

await metrics(
  {
    view: "scores-numeric",
    dimensions: [{ field: "tags" }],
    metrics: [{ measure: "value", aggregation: "avg" }],
    filters: [environmentFilter],
  },
  "tags 次元（plain と noisy が同じ行になるか）",
);

await metrics(
  {
    view: "scores-numeric",
    dimensions: [{ field: "traceName" }],
    metrics: [{ measure: "value", aggregation: "avg" }],
    filters: [environmentFilter],
  },
  "traceName 次元（対照: タグの有無に影響されないはず）",
);

// タグはフィルタとしては効くのか（arrayOptions any of）
await metrics(
  {
    view: "scores-numeric",
    dimensions: [{ field: "traceName" }],
    metrics: [{ measure: "value", aggregation: "avg" }],
    filters: [
      environmentFilter,
      { column: "tags", operator: "any of", value: ["case_type:complete"], type: "arrayOptions" },
    ],
  },
  "tags フィルタ any of（部分一致で絞れるか）",
);

// metadata はフィルタとして効くのか（ドキュメントの非対称性の確認）
await metrics(
  {
    view: "scores-numeric",
    dimensions: [{ field: "traceName" }],
    metrics: [{ measure: "value", aggregation: "avg" }],
    filters: [
      environmentFilter,
      {
        column: "metadata",
        operator: "contains",
        key: "case_type",
        value: "complete",
        type: "stringObject",
      },
    ],
  },
  "metadata フィルタ（次元は不可でもフィルタは可か）",
);
