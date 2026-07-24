import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { LangfuseClient, type ExperimentItem, type ExperimentTask } from "@langfuse/client";
import { LangfuseSpanProcessor } from "@langfuse/otel";
import { NodeSDK } from "@opentelemetry/sdk-node";

import { gradeWithKeywordBaseline } from "./grader.mjs";

type JsonObject = Record<string, unknown>;

type LocalDatasetItem = {
  id: string;
  input: JsonObject;
  expected_output: JsonObject;
  metadata: JsonObject;
};

function parseJsonl(text: string): LocalDatasetItem[] {
  return text
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line) as LocalDatasetItem);
}

function isRecord(value: unknown): value is JsonObject {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

const datasetPath = resolve("datasets/regression/it-training-regression-v0.1.jsonl");
const localItems = parseJsonl(await readFile(datasetPath, "utf8"));

const data: ExperimentItem[] = localItems.map((item) => ({
  input: { ...item.input, externalCaseId: item.id },
  expectedOutput: item.expected_output,
  metadata: {
    ...item.metadata,
    externalCaseId: item.id,
    datasetVersion: "0.1.0",
  },
}));

const task: ExperimentTask = async (item) => {
  return gradeWithKeywordBaseline({ input: item.input });
};

const otelSdk = new NodeSDK({
  spanProcessors: [new LangfuseSpanProcessor()],
});
otelSdk.start();

const langfuse = new LangfuseClient();

try {
  const result = await langfuse.experiment.run({
    name: "it-training-local-keyword-baseline-v0.1",
    description: "Local synthetic dataset with a deterministic keyword baseline",
    data,
    task,
    metadata: {
      datasetVersion: "0.1.0",
      taskVersion: "keyword-baseline-v0.1",
      sourceRepository: "langfuse-evaluation-learning-kit",
    },
    evaluators: [
      async ({ output, expectedOutput }) => {
        if (!isRecord(output) || !isRecord(expectedOutput)) {
          // 算出不能なら score を出さない（null は CreateScoreValue 非許容）。
          return [];
        }
        const predicted = Number(output.score);
        const expected = Number(expectedOutput.score);
        return {
          name: "score_absolute_error",
          value: Math.abs(predicted - expected),
          comment: `predicted=${predicted}, expected=${expected}`,
        };
      },
      async ({ output }) => {
        const valid =
          isRecord(output) &&
          Number.isFinite(output.score) &&
          Number.isFinite(output.max_score) &&
          Number(output.score) >= 0 &&
          Number(output.score) <= Number(output.max_score);
        // Langfuse の BOOLEAN score は value を 0/1(number) + dataType で渡す。
        // 生の boolean を渡すと score 取り込み API が型検証で拒否する（2026-07-24 実測）。
        return {
          name: "format_valid",
          value: valid ? 1 : 0,
          dataType: "BOOLEAN" as const,
          comment: valid ? "Basic grading output shape is valid" : "Invalid grading output",
        };
      },
    ],
    runEvaluators: [
      async ({ itemResults }) => {
        const errors = itemResults
          .flatMap((itemResult) => itemResult.evaluations)
          .filter((evaluation) => evaluation.name === "score_absolute_error")
          .map((evaluation) => evaluation.value)
          .filter((value): value is number => typeof value === "number");
        if (errors.length === 0) {
          // 数値 error が無ければ run 級 score を出さない。
          return [];
        }
        const mean = errors.reduce((sum, value) => sum + value, 0) / errors.length;
        return {
          name: "mean_absolute_error",
          value: mean,
          comment: `MAE=${mean.toFixed(3)}`,
        };
      },
    ],
  });

  console.log(await result.format());
  console.log(
    "Note: local data creates traces and scores, not a Langfuse dataset run. Sync the dataset and use dataset.runExperiment for run comparison.",
  );
} finally {
  // score は LangfuseClient の独自キューで batch 送信される。これを flush せずに
  // プロセス終了すると、キュー内の score が失われる（2026-07-24 実測: 9件中5件しか
  // 取り込まれなかった）。trace 用の otel shutdown だけでは不十分。
  await langfuse.flush();
  await otelSdk.shutdown();
}
