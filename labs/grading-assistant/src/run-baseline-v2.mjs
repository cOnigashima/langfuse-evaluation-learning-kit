#!/usr/bin/env node
/**
 * 第1世代 / 第2世代 / 人間 の3者を並べて比較する CLI。
 *
 * 完全オフライン。外部 API もネットワークも使わない。
 *
 *   node labs/grading-assistant/src/run-baseline-v2.mjs
 *   node labs/grading-assistant/src/run-baseline-v2.mjs --sweep
 *   node labs/grading-assistant/src/run-baseline-v2.mjs --threshold 0.1
 *   node labs/grading-assistant/src/run-baseline-v2.mjs --weighting tf-idf --sweep
 */
import { resolve, relative } from "node:path";
import { cwd, argv } from "node:process";
import { readJsonl, writeJson, writeText } from "./jsonl.mjs";
import { gradeWithKeywordBaseline } from "./grader.mjs";
import { gradeWithCompositeBaseline, COMPOSITE_BASELINE_DEFAULTS } from "./grader-composite.mjs";
import { collectSimilaritySamples, selectThreshold } from "./lexical-threshold.mjs";
import { evaluateItem } from "./metrics.mjs";
import { buildIdf } from "./lexical-similarity.mjs";

const USAGE = `Usage: node run-baseline-v2.mjs [options]

  --dataset <path>     JSONL dataset (default: datasets/adjudicated/it-training-v0.1.jsonl)
  --threshold <n>      Override the similarity threshold
  --weighting <mode>   tf | tf-idf (default: ${COMPOSITE_BASELINE_DEFAULTS.weighting})
  --sweep              Print the threshold search instead of the comparison table
  --sweep-mode <mode>  composite | similarity-only (default: composite)
  --detail             Include per-criterion similarities in the table output
  --json               Print JSON instead of Markdown
  --write              Write reports/experiments/generated/baseline-v2-latest.{json,md}
`;

function parseArgs(args) {
  const options = {
    dataset: "datasets/adjudicated/it-training-v0.1.jsonl",
    threshold: null,
    weighting: COMPOSITE_BASELINE_DEFAULTS.weighting,
    sweep: false,
    sweepMode: "composite",
    detail: false,
    json: false,
    write: false,
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--dataset") options.dataset = args[++index];
    else if (arg === "--threshold") options.threshold = Number(args[++index]);
    else if (arg === "--weighting") options.weighting = args[++index];
    else if (arg === "--sweep") options.sweep = true;
    else if (arg === "--sweep-mode") options.sweepMode = args[++index];
    else if (arg === "--detail") options.detail = true;
    else if (arg === "--json") options.json = true;
    else if (arg === "--write") options.write = true;
    else if (arg === "--help" || arg === "-h") {
      console.log(USAGE);
      process.exit(0);
    } else if (arg) {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (options.weighting !== "tf" && options.weighting !== "tf-idf") {
    throw new Error(`--weighting must be tf or tf-idf, received: ${options.weighting}`);
  }
  if (options.sweepMode !== "composite" && options.sweepMode !== "similarity-only") {
    throw new Error(
      `--sweep-mode must be composite or similarity-only, received: ${options.sweepMode}`,
    );
  }
  if (options.threshold !== null && !Number.isFinite(options.threshold)) {
    throw new Error("--threshold must be a number");
  }
  return options;
}

/** @param {number} value */
function fixed(value) {
  return value.toFixed(4);
}

function sweepMarkdown(dataset, weighting, selection) {
  const highlights = [0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.08, 0.1, 0.15, 0.2, 0.3, 0.5];
  const lines = [
    `# Threshold sweep (${weighting}, mode: ${selection.mode})`,
    "",
    `- Dataset: \`${dataset}\``,
    `- Evaluated criterion pairs: ${selection.evaluated}（\`partial\` ${selection.excluded}件は二値へ落とせないため除外）`,
    `- Best agreement: ${(selection.agreement * 100).toFixed(1)}%`,
    `- Best-agreement plateau: ${selection.plateau.from} – ${selection.plateau.to}`,
    `- Selected threshold (plateau midpoint): **${selection.threshold}**`,
    "",
    "## Agreement curve",
    "",
    "| Threshold | Human-label agreement |",
    "|---:|---:|",
  ];
  for (const threshold of highlights) {
    const point = selection.curve.find((entry) => Math.abs(entry.threshold - threshold) < 1e-9);
    if (point) {
      lines.push(`| ${point.threshold} | ${(point.agreement * 100).toFixed(1)}% |`);
    }
  }
  lines.push("");
  return `${lines.join("\n")}\n`;
}

function comparisonMarkdown(report, detail) {
  const { experiment, rows, aggregate, criteria } = report;
  const lines = [
    "# Baseline generations vs human",
    "",
    `- Dataset: \`${experiment.dataset}\``,
    `- Generation 1: \`${experiment.gen1_model}\``,
    `- Generation 2: \`${experiment.gen2_model}\`（weighting: ${experiment.weighting}, threshold: ${experiment.threshold}）`,
    `- Generated at: ${experiment.generated_at}`,
    "",
    "## Scores",
    "",
    "| Case | Type | Gen1 (keyword) | Gen2 (composite) | Human | Gen1 error | Gen2 error |",
    "|---|---|---:|---:|---:|---:|---:|",
  ];

  for (const row of rows) {
    lines.push(
      `| \`${row.case_id}\` | ${row.case_type} | ${row.gen1_score} | ${row.gen2_score} | ${row.human_score} | ${row.gen1_absolute_error} | ${row.gen2_absolute_error} |`,
    );
  }

  lines.push(
    "",
    "## Aggregate",
    "",
    "| Metric | Gen1 | Gen2 |",
    "|---|---:|---:|",
    `| Exact match | ${(aggregate.gen1.exact_match_rate * 100).toFixed(1)}% | ${(aggregate.gen2.exact_match_rate * 100).toFixed(1)}% |`,
    `| Mean absolute error | ${aggregate.gen1.mean_absolute_error.toFixed(3)} | ${aggregate.gen2.mean_absolute_error.toFixed(3)} |`,
    `| Criterion agreement | ${(aggregate.gen1.criterion_agreement_rate * 100).toFixed(1)}% | ${(aggregate.gen2.criterion_agreement_rate * 100).toFixed(1)}% |`,
    `| Format valid | ${(aggregate.gen1.format_valid_rate * 100).toFixed(1)}% | ${(aggregate.gen2.format_valid_rate * 100).toFixed(1)}% |`,
    "",
    "## What produced each met (Gen2)",
    "",
    "| matched_by | Count |",
    "|---|---:|",
    `| keyword（キーワードのみ） | ${aggregate.matched_by.keyword} |`,
    `| similarity（類似度のみ） | ${aggregate.matched_by.similarity} |`,
    `| both（両方） | ${aggregate.matched_by.both} |`,
    `| null（not_met） | ${aggregate.matched_by.none} |`,
    "",
  );

  if (detail) {
    lines.push(
      "## Criterion detail",
      "",
      "| Case | Criterion | Similarity | Keywords | matched_by | Gen1 | Gen2 | Human |",
      "|---|---|---:|---|---|---|---|---|",
    );
    for (const row of criteria) {
      const keywords = row.matched_keywords.length ? row.matched_keywords.join("、") : "-";
      lines.push(
        `| \`${row.case_id}\` | ${row.criterion_id} | ${fixed(row.similarity)} | ${keywords} | ${row.matched_by ?? "-"} | ${row.gen1_label} | ${row.gen2_label} | ${row.human_label} |`,
      );
    }
    lines.push("");
  }

  return `${lines.join("\n")}\n`;
}

try {
  const options = parseArgs(argv.slice(2));
  const projectRoot = cwd();
  const datasetPath = resolve(projectRoot, options.dataset);
  const datasetLabel = relative(projectRoot, datasetPath);
  const items = await readJsonl(datasetPath);

  // tf-idf を選んだ場合のみ、データセット全体から IDF を作る
  let idf = null;
  if (options.weighting === "tf-idf") {
    const documents = [];
    for (const item of items) {
      if (typeof item?.input?.answer === "string") documents.push(item.input.answer);
      for (const criterion of item?.input?.rubric ?? []) {
        if (typeof criterion?.description === "string") documents.push(criterion.description);
      }
    }
    idf = buildIdf(documents, COMPOSITE_BASELINE_DEFAULTS.ngramSize);
  }

  if (options.sweep) {
    const { samples } = collectSimilaritySamples(items, { weighting: options.weighting });
    const selection = selectThreshold(samples, { mode: options.sweepMode });
    if (options.json) {
      console.log(JSON.stringify({ dataset: datasetLabel, ...selection, samples }, null, 2));
    } else {
      console.log(sweepMarkdown(datasetLabel, options.weighting, selection));
    }
    process.exit(0);
  }

  const threshold = options.threshold ?? COMPOSITE_BASELINE_DEFAULTS.threshold;
  const rows = [];
  const criteria = [];
  const gen1Evaluations = [];
  const gen2Evaluations = [];

  for (const item of items) {
    const gen1 = gradeWithKeywordBaseline(item);
    const gen2 = gradeWithCompositeBaseline(item, { threshold, idf });
    const gen1Evaluation = evaluateItem(item, gen1);
    const gen2Evaluation = evaluateItem(item, gen2);
    gen1Evaluations.push(gen1Evaluation);
    gen2Evaluations.push(gen2Evaluation);

    rows.push({
      case_id: gen1Evaluation.case_id,
      case_type: gen1Evaluation.case_type,
      gen1_score: gen1.score,
      gen2_score: gen2.score,
      human_score: gen1Evaluation.expected_score,
      gen1_absolute_error: gen1Evaluation.absolute_error,
      gen2_absolute_error: gen2Evaluation.absolute_error,
    });

    const humanLabels = new Map(
      (item?.expected_output?.criterion_results ?? []).map((result) => [
        String(result.criterion_id),
        String(result.label),
      ]),
    );
    const gen1Labels = new Map(
      gen1.criterion_results.map((result) => [result.criterion_id, result.label]),
    );
    for (const result of gen2.criterion_results) {
      criteria.push({
        case_id: gen1Evaluation.case_id,
        criterion_id: result.criterion_id,
        similarity: result.similarity,
        matched_keywords: result.matched_keywords,
        matched_by: result.matched_by,
        gen1_label: gen1Labels.get(result.criterion_id) ?? "missing",
        gen2_label: result.label,
        human_label: humanLabels.get(result.criterion_id) ?? "unknown",
      });
    }
  }

  const summarize = (evaluations) => {
    const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
    const agreements = evaluations
      .map((evaluation) => evaluation.criterion_agreement)
      .filter((value) => typeof value === "number");
    return {
      count: evaluations.length,
      exact_match_rate: mean(evaluations.map((e) => (e.exact_match ? 1 : 0))),
      mean_absolute_error: mean(evaluations.map((e) => e.absolute_error)),
      criterion_agreement_rate: agreements.length ? mean(agreements) : 0,
      format_valid_rate: mean(evaluations.map((e) => (e.format_valid ? 1 : 0))),
    };
  };

  const matchedByCounts = {
    keyword: criteria.filter((row) => row.matched_by === "keyword").length,
    similarity: criteria.filter((row) => row.matched_by === "similarity").length,
    both: criteria.filter((row) => row.matched_by === "both").length,
    none: criteria.filter((row) => row.matched_by === null).length,
  };

  const report = {
    schema_version: 1,
    experiment: {
      name: "Baseline generations vs human",
      dataset: datasetLabel,
      gen1_model: "keyword-baseline-v0.1",
      gen2_model: "composite-baseline-v0.2",
      // 将来 Langfuse へ送るときの割り当て（ADR-0006 補足。この CLI では送信しない）:
      //   case_type → trace tag / 世代 → version / similarity・matched_by → metadata
      weighting: options.weighting,
      threshold,
      generated_at: new Date().toISOString(),
      reproducible: true,
      offline: true,
    },
    aggregate: {
      gen1: summarize(gen1Evaluations),
      gen2: summarize(gen2Evaluations),
      matched_by: matchedByCounts,
    },
    rows,
    criteria,
  };

  if (options.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(comparisonMarkdown(report, options.detail));
  }

  if (options.write) {
    const base = resolve(projectRoot, "reports/experiments/generated/baseline-v2-latest");
    await writeJson(`${base}.json`, report);
    await writeText(`${base}.md`, comparisonMarkdown(report, true));
    console.error(`Wrote ${relative(projectRoot, base)}.{json,md}`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.stack : String(error));
  process.exitCode = 1;
}
