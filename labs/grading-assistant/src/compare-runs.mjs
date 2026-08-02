#!/usr/bin/env node
/**
 * 06章: Experiment run の生値レポートを横に並べる。
 *
 * Langfuse の run 比較画面と同じことを手元でもやる。画面は集計値を見せてくれるが、
 * 「どのケースがどう動いたか」を章の突合表に書き写すには case 単位の生値が要る。
 *
 * 注意: SDK の `ExperimentItemResult` は metadata を持たない（output と evaluations だけ）。
 * したがって case_id は **evaluator が metadata に載せた値**から拾う。参照点の列は
 * ローカルのデータセットと reference-points.mjs から引き直す。
 *
 * 実行例:
 *   node labs/grading-assistant/src/compare-runs.mjs --prefix ch06-
 *   node labs/grading-assistant/src/compare-runs.mjs ch06-gen2 ch06-v004-r1 \
 *     --dataset-file datasets/holdout/it-training-holdout-v0.1.jsonl --reference-policy expected-only
 */
import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { argv, cwd } from "node:process";

import { readJsonl } from "./jsonl.mjs";
import { loadReferencePoints } from "./reference-points.mjs";

let REPORT_DIR = "reports/experiments/generated"; // --report-dir で examples/chXX も指定可（コミット済み raw からの再計算用・2026-08-01）

const args = argv.slice(2);
let prefix = null;
let datasetFile = "datasets/regression/it-training-regression-v0.1.jsonl";
let referencePolicy = "human-first";
const wanted = [];
for (let index = 0; index < args.length; index += 1) {
  if (args[index] === "--prefix") prefix = args[++index];
  else if (args[index] === "--report-dir") REPORT_DIR = args[++index];
  else if (args[index] === "--dataset-file") datasetFile = args[++index];
  else if (args[index] === "--reference-policy") referencePolicy = args[++index];
  else wanted.push(args[index]);
}

// --- 参照点とケース属性をローカルから引き直す ---
const datasetItems = await readJsonl(resolve(cwd(), datasetFile));
const caseInfo = new Map(
  datasetItems.map((item) => [
    String(item.id),
    {
      case_type: String(item.metadata?.case_type ?? "-"),
      expected: Number(item.expected_output?.score),
    },
  ]),
);
let references = new Map();
if (referencePolicy === "expected-only") {
  references = new Map(
    datasetItems.map((item) => [
      String(item.id),
      {
        status: "designed-expected",
        usable: true,
        human_score: Number(item.expected_output?.score),
      },
    ]),
  );
} else {
  references = await loadReferencePoints({
    adjudicatedPath: resolve(cwd(), "datasets/adjudicated/it-training-v0.1.jsonl"),
    annotationPaths: [
      resolve(cwd(), "datasets/annotations/round-001/annotator-a.jsonl"),
      resolve(cwd(), "datasets/annotations/round-001/annotator-b.jsonl"),
    ],
  });
}

// --- レポートを読む ---
const dir = resolve(cwd(), REPORT_DIR);
const files = (await readdir(dir)).filter((name) => name.endsWith(".json"));

/** run 名 → 最新のレポート（同名 run を再実行したら後勝ち）。 */
const byRun = new Map();
for (const name of files.sort()) {
  const raw = JSON.parse(await readFile(resolve(dir, name), "utf8"));
  const runName = raw.options?.runName;
  if (!runName) continue;
  if (prefix && !runName.startsWith(prefix)) continue;
  if (wanted.length && !wanted.includes(runName)) continue;
  byRun.set(runName, { file: name, ...raw });
}

const runNames = wanted.length ? wanted.filter((name) => byRun.has(name)) : [...byRun.keys()];
if (runNames.length === 0) {
  console.error("該当する run がない");
  process.exit(1);
}

/** ExperimentItemResult から case_id を復元する。 */
function caseIdOf(item) {
  for (const evaluation of item.evaluations ?? []) {
    const caseId = evaluation?.metadata?.case_id;
    if (caseId) return String(caseId);
  }
  return null;
}

function scoreMapOf(runName) {
  const map = new Map();
  for (const item of byRun.get(runName).items ?? []) {
    const caseId = caseIdOf(item);
    if (caseId) map.set(caseId, item);
  }
  return map;
}
const scoresByRun = new Map(runNames.map((name) => [name, scoreMapOf(name)]));

// --- run 級の集計 ---
const RUN_METRICS = [
  "exact_match_rate",
  "mean_absolute_error",
  "criterion_agreement_rate",
  "critical_case_pass_rate",
  "average_score",
];

console.log("## run 級の集計\n");
console.log(`| run | ${RUN_METRICS.join(" | ")} | 所要秒 | dataset |`);
console.log(`| --- | ${RUN_METRICS.map(() => "---:").join(" | ")} | ---: | --- |`);
for (const runName of runNames) {
  const report = byRun.get(runName);
  const lookup = Object.fromEntries(
    (report.run_evaluations ?? []).map((entry) => [entry.name, entry.value]),
  );
  const cells = RUN_METRICS.map((metric) =>
    typeof lookup[metric] === "number" ? lookup[metric].toFixed(3) : "-",
  );
  console.log(
    `| ${runName} | ${cells.join(" | ")} | ${((report.elapsed_ms ?? 0) / 1000).toFixed(0)} | ${report.options?.datasetName ?? "-"} |`,
  );
}

// --- case 単位 ---
const caseIds = datasetItems.map((item) => String(item.id));

console.log("\n## case 単位の点数\n");
console.log(`| case | case_type | 参照点の状態 | 人間 | expected | ${runNames.join(" | ")} |`);
console.log(`| --- | --- | --- | ---: | ---: | ${runNames.map(() => "---:").join(" | ")} |`);
for (const caseId of caseIds) {
  const info = caseInfo.get(caseId) ?? { case_type: "-", expected: null };
  const reference = references.get(caseId) ?? { status: "-", usable: false, human_score: null };
  const cells = runNames.map((runName) => {
    const item = scoresByRun.get(runName).get(caseId);
    if (!item) return "-";
    return `${item.predicted_score}${item.guard_blocked ? "*" : ""}`;
  });
  console.log(
    `| ${caseId} | ${info.case_type} | ${reference.status}${reference.usable ? "" : "（分母外）"} | ` +
      `${reference.usable ? (reference.human_score ?? "-") : "—"} | ${info.expected ?? "-"} | ${cells.join(" | ")} |`,
  );
}
console.log("\n（* = 前段ガードが LLM を呼ばずに確定した点。人間「—」= 評価の分母から外した行）");

// --- 反復 run の一致 ---
const groups = new Map();
for (const name of runNames.filter((entry) => /-r\d+$/u.test(entry))) {
  const key = name.replace(/-r\d+$/u, "");
  groups.set(key, [...(groups.get(key) ?? []), name]);
}
for (const [key, names] of groups) {
  if (names.length < 2) continue;
  console.log(`\n## 同一設定の反復: ${key}（${names.length} 回）\n`);
  let moved = 0;
  for (const caseId of caseIds) {
    const scores = names.map((name) => scoresByRun.get(name).get(caseId)?.predicted_score);
    if (!scores.every((score) => score === scores[0])) {
      moved += 1;
      console.log(`- ${caseId}: ${scores.join(" / ")} ← **回によって動いた**`);
    }
  }
  console.log(
    moved === 0
      ? `- ${caseIds.length} 件すべてで ${names.length} 回とも同一の点だった`
      : `- 動いたのは ${moved} / ${caseIds.length} 件`,
  );
}
