#!/usr/bin/env node
/**
 * 06章: ローカルの JSONL を Langfuse-hosted Dataset として登録する。
 *
 * 設計判断（2026-07-31）:
 *
 * 1. **Dataset 名に自前の dataset version を入れる**（`it-training-regression-v0.1`）。
 *    Langfuse 側にも版の概念はあるが、それは「item を編集した時点」を指すタイムスタンプ版で、
 *    こちらの `v0.1 / v0.2 / v0.3`（= ルーブリック改訂を含む物差しの版）とは別軸である。
 *    名前を分けておかないと、物差しの違う run が同じ Dataset の下に並んでしまう。
 *    ——「dataset version が違う run を並べない」(05章 §7) を器のレベルで守るための措置。
 *
 * 2. **Dataset Item の id に case_id をそのまま使う**。API は id で upsert するので
 *    再実行が冪等になり、同時に「Langfuse 上で it-http-002 がどれか分からない」
 *    （CONTEXT の持ち越し課題）が解消する。
 *
 * 3. **参照点の状態を item の metadata に焼き込む**。どの行が評価の分母に入るかを、
 *    データ側に書いておく（evaluator のコードだけが知っている状態にしない）。
 *
 * 実行例:
 *   node --env-file=.env labs/grading-assistant/src/register-dataset.mjs \
 *     --dataset datasets/regression/it-training-regression-v0.1.jsonl \
 *     --name it-training-regression-v0.1 --dataset-version 0.1.0
 */
import { resolve } from "node:path";
import { argv, cwd, env } from "node:process";

import { LangfuseClient } from "@langfuse/client";

import { readJsonl } from "./jsonl.mjs";
import { formatReferenceTable, loadReferencePoints } from "./reference-points.mjs";

function parseArgs(args) {
  const options = {
    dataset: "datasets/regression/it-training-regression-v0.1.jsonl",
    name: null,
    datasetVersion: "0.1.0",
    description: null,
    adjudicated: "datasets/adjudicated/it-training-v0.1.jsonl",
    annotations: [
      "datasets/annotations/round-001/annotator-a.jsonl",
      "datasets/annotations/round-001/annotator-b.jsonl",
    ],
    // 参照点の方針。split によって「正解列」の出所が違う:
    //   human-first  … 04章の人間の点。穴（split / unannotated）は評価の分母から外す（regression）
    //   expected-only … 設計時の expected_output を正解にする。人間のアノテーションがまだ無い
    //                   holdout はこちら。**参照点としては regression より弱い**ことを記録に残す
    referencePolicy: "human-first",
    dryRun: false,
  };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--dataset") options.dataset = args[++index];
    else if (arg === "--name") options.name = args[++index];
    else if (arg === "--dataset-version") options.datasetVersion = args[++index];
    else if (arg === "--description") options.description = args[++index];
    else if (arg === "--adjudicated") options.adjudicated = args[++index];
    else if (arg === "--annotations") options.annotations = args[++index].split(",");
    else if (arg === "--reference-policy") options.referencePolicy = args[++index];
    else if (arg === "--dry-run") options.dryRun = true;
    else if (arg) throw new Error(`Unknown argument: ${arg}`);
  }
  if (!options.name) throw new Error("--name（hosted Dataset 名）は必須");
  return options;
}

const options = parseArgs(argv.slice(2));
const projectRoot = cwd();

const items = await readJsonl(resolve(projectRoot, options.dataset));

/** @type {Map<string, any>} */
let referencePoints;
if (options.referencePolicy === "expected-only") {
  // holdout: 人間のアノテーションがまだ無いので、設計時の expected_output を正解にする。
  // regression の参照点（2名の一致＋裁定）より弱い。記録と本文で必ず断ること。
  referencePoints = new Map(
    items.map((item) => [
      String(item.id),
      {
        case_id: String(item.id),
        status: "designed-expected",
        usable: true,
        human_score: Number(item.expected_output?.score),
        expected_score: Number(item.expected_output?.score),
        annotator_scores: {},
        source_note: "設計時の expected_output（人間アノテーション未実施）",
      },
    ]),
  );
} else {
  referencePoints = await loadReferencePoints({
    adjudicatedPath: resolve(projectRoot, options.adjudicated),
    annotationPaths: options.annotations.map((path) => resolve(projectRoot, path)),
  });
}

console.log(
  `dataset: ${options.dataset} → hosted "${options.name}" (${items.length} items) ` +
    `reference-policy=${options.referencePolicy}`,
);
console.log("");
console.log(
  formatReferenceTable(
    referencePoints,
    items.map((item) => String(item.id)),
  ),
);
console.log("");

if (options.dryRun) {
  console.log("--dry-run のため送信しない");
  process.exit(0);
}

if (!env.LANGFUSE_PUBLIC_KEY || !env.LANGFUSE_SECRET_KEY || !env.LANGFUSE_BASE_URL) {
  throw new Error("LANGFUSE_PUBLIC_KEY / _SECRET_KEY / _BASE_URL が必要（--env-file=.env）");
}

const langfuse = new LangfuseClient();

const description =
  options.description ??
  `IT研修・自由記述採点の regression split（dataset version ${options.datasetVersion}）。` +
    `参照点は04章の人間の点。usable=false の行は評価の分母に入れない。`;

const createdAt = Date.now();
await langfuse.api.datasets.create({
  name: options.name,
  description,
  metadata: {
    dataset_version: options.datasetVersion,
    split: options.referencePolicy === "expected-only" ? "holdout" : "regression",
    source_file: options.dataset,
    reference_point_policy:
      options.referencePolicy === "expected-only"
        ? "designed-expected-only"
        : "human-first-holes-excluded",
    registered_by: "labs/grading-assistant/src/register-dataset.mjs",
  },
});
console.log(`dataset created/ensured: ${options.name} (${Date.now() - createdAt} ms)`);

let registered = 0;
for (const item of items) {
  const caseId = String(item.id);
  const reference = referencePoints.get(caseId) ?? {
    status: "unknown",
    usable: false,
    human_score: null,
    source_note: "adjudicated に該当行が無い",
  };

  await langfuse.api.datasetItems.create({
    datasetName: options.name,
    // id で upsert される。case_id をそのまま使うので再実行が冪等になり、
    // UI 上でも「it-http-002 はどれか」が名前で引ける。
    id: caseId,
    input: item.input,
    expectedOutput: item.expected_output,
    metadata: {
      ...item.metadata,
      case_id: caseId,
      dataset_version: options.datasetVersion,
      lifecycle_status: item.lifecycle_status ?? "regression",
      // --- 参照点（この行を評価の分母に入れるかどうか） ---
      reference_status: reference.status,
      reference_usable: reference.usable,
      human_score: reference.human_score,
      expected_score: Number(item.expected_output?.score),
      reference_note: reference.source_note,
    },
  });
  registered += 1;
  console.log(
    `  ${caseId.padEnd(18)} ${String(item.metadata?.case_type ?? "-").padEnd(26)} ` +
      `reference=${reference.status}${reference.usable ? "" : " (評価の分母から除外)"}`,
  );
}

console.log(`\n登録: ${registered} items`);

const fetched = await langfuse.dataset.get(options.name);
console.log(`確認: hosted に ${fetched.items.length} items（id 例: ${fetched.items[0]?.id}）`);
const usable = fetched.items.filter((entry) => entry.metadata?.reference_usable === true).length;
console.log(`参照点が使える item: ${usable} / ${fetched.items.length}`);

await langfuse.flush();
