#!/usr/bin/env node
import { resolve, relative } from "node:path";
import { cwd, argv, exitCode } from "node:process";
import { readJsonl, writeJson, writeText } from "./jsonl.mjs";
import { gradeWithKeywordBaseline } from "./grader.mjs";
import { evaluateItem, aggregateEvaluations } from "./metrics.mjs";
import { toMarkdown } from "./report.mjs";

function parseArgs(args) {
  const options = {
    dataset: "datasets/regression/it-training-regression-v0.1.jsonl",
    limit: null,
    write: true,
    jsonOnly: false,
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--dataset") options.dataset = args[++index];
    else if (arg === "--limit") options.limit = Number(args[++index]);
    else if (arg === "--no-write") options.write = false;
    else if (arg === "--json") options.jsonOnly = true;
    else if (arg === "--help" || arg === "-h") {
      console.log(`Usage: node run-local-experiment.mjs [options]\n\n  --dataset <path>  JSONL dataset\n  --limit <n>       Run first n cases\n  --no-write        Do not write reports\n  --json            Print JSON instead of table\n`);
      process.exit(0);
    } else if (arg) {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return options;
}

try {
  const options = parseArgs(argv.slice(2));
  const projectRoot = cwd();
  const datasetPath = resolve(projectRoot, options.dataset);
  const loaded = await readJsonl(datasetPath);
  const items = options.limit ? loaded.slice(0, options.limit) : loaded;

  const results = items.map((item) => {
    const output = gradeWithKeywordBaseline(item);
    return {
      item,
      output,
      evaluation: evaluateItem(item, output),
    };
  });
  const evaluations = results.map((result) => result.evaluation);
  const aggregate = aggregateEvaluations(evaluations);
  const report = {
    schema_version: 1,
    experiment: {
      name: "Local keyword baseline v0.1",
      task: "keyword-baseline-v0.1",
      dataset: relative(projectRoot, datasetPath),
      dataset_version: "0.1.0",
      generated_at: new Date().toISOString(),
      reproducible: true,
    },
    aggregate,
    items: results.map((result) => ({
      ...result.evaluation,
      output: result.output,
    })),
  };

  if (options.jsonOnly) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(toMarkdown(report));
  }

  if (options.write) {
    const base = resolve(projectRoot, "reports/experiments/generated/local-baseline-latest");
    await writeJson(`${base}.json`, report);
    await writeText(`${base}.md`, toMarkdown(report));
    console.error(`Wrote ${relative(projectRoot, base)}.{json,md}`);
  }
} catch (error) {
  console.error(error instanceof Error ? error.stack : String(error));
  process.exitCode = 1;
}
