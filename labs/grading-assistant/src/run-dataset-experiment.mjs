#!/usr/bin/env node
/**
 * 06章: hosted Dataset の上で Experiment（Dataset Run）を回す。
 *
 * 05章までのランナー（run-llm-experiment.mjs）との違いは1点だけである——
 * **Dataset Run を作る**。local data の実験では Trace と Score は作られるが、
 * run 同士を並べる比較画面は作られない。「同じデータで比べたか」を器に保証させるには
 * hosted Dataset に紐付いた run が要る。
 *
 * 評価者はこの章ではコードと人間だけ（Judge は07章）:
 *   - 参照点との一致 …… 04章の人間の点。**穴（split / unannotated）は分母から外す**
 *   - コードの判断 …… format_valid / score_in_range / critical_case_safe / answer_nonempty
 *
 * 実行例:
 *   node --env-file=.env labs/grading-assistant/src/run-dataset-experiment.mjs \
 *     --dataset-name it-training-regression-v0.1 --grader gen2 --run-name ch06-gen2
 *   node --env-file=.env labs/grading-assistant/src/run-dataset-experiment.mjs \
 *     --dataset-name it-training-regression-v0.1 --grader gen3 --guard \
 *     --prompt-source hosted --prompt-version 4 --run-name ch06-v004-r1
 */
import { resolve } from "node:path";
import { argv, cwd, env } from "node:process";

import { LangfuseClient } from "@langfuse/client";
import { LangfuseSpanProcessor } from "@langfuse/otel";
import { startObservation } from "@langfuse/tracing";
import { NodeSDK } from "@opentelemetry/sdk-node";

import { gradeWithKeywordBaseline, isValidGradingOutput } from "./grader.mjs";
import { buildJudgeVariables, parseJudgeOutput } from "./judge-core.mjs";
import { gradeWithCompositeBaseline } from "./grader-composite.mjs";
import {
  DEFAULT_BASE_URL,
  DEFAULT_MODEL,
  buildPromptMessages,
  callChatCompletion,
  loadGradingPrompt,
  parseStructuredOutput,
  validateBusinessRules,
} from "./grader-llm.mjs";
import { writeJson } from "./jsonl.mjs";

// --- CLI ---------------------------------------------------------------------------

function parseArgs(args) {
  const options = {
    datasetName: "it-training-regression-v0.1",
    datasetVersion: "0.1.0",
    grader: "gen3",
    runName: null,
    experimentName: null,
    environment: "default",
    guard: false,
    promptSource: "hosted",
    promptName: "it-training-grader",
    promptLabel: null,
    promptVersion: null,
    promptPath: "prompts/grading/v003.md",
    timeoutMs: 180_000,
    maxTokens: 8000,
    maxAttempts: 3,
    maxConcurrency: 1,
    reportTag: "ch06",
    // 04章の予告「TEXT Score は集計・Experiment に乗らない」を実物で確かめるための probe。
    // 既定 off。on にすると review_note(TEXT) と review_flag(CATEGORICAL) を1本ずつ足す。
    withTextProbe: false,
    // 07章: 校正済みの Judge を evaluator として差す（第2部の道具の再利用）。
    // 同じ Dataset・同じ run 手順で、突合だけが自動になる。
    withJudge: false,
    judgePromptName: "it-training-grading-judge",
    judgePromptVersion: 1,
  };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--dataset-name") options.datasetName = args[++index];
    else if (arg === "--dataset-version") options.datasetVersion = args[++index];
    else if (arg === "--grader") options.grader = args[++index];
    else if (arg === "--run-name") options.runName = args[++index];
    else if (arg === "--experiment-name") options.experimentName = args[++index];
    else if (arg === "--environment") options.environment = args[++index];
    else if (arg === "--guard") options.guard = true;
    else if (arg === "--prompt-source") options.promptSource = args[++index];
    else if (arg === "--prompt-name") options.promptName = args[++index];
    else if (arg === "--prompt-label") options.promptLabel = args[++index];
    else if (arg === "--prompt-version") options.promptVersion = Number(args[++index]);
    else if (arg === "--prompt") options.promptPath = args[++index];
    else if (arg === "--timeout-ms") options.timeoutMs = Number(args[++index]);
    else if (arg === "--max-tokens") options.maxTokens = Number(args[++index]);
    else if (arg === "--max-attempts") options.maxAttempts = Number(args[++index]);
    else if (arg === "--max-concurrency") options.maxConcurrency = Number(args[++index]);
    else if (arg === "--report-tag") options.reportTag = args[++index];
    else if (arg === "--with-text-probe") options.withTextProbe = true;
    else if (arg === "--with-judge") options.withJudge = true;
    else if (arg === "--judge-prompt-name") options.judgePromptName = args[++index];
    else if (arg === "--judge-prompt-version") options.judgePromptVersion = Number(args[++index]);
    else if (arg) throw new Error(`Unknown argument: ${arg}`);
  }
  if (!options.runName) throw new Error("--run-name は必須（run 比較画面での見出しになる）");
  return options;
}

const options = parseArgs(argv.slice(2));
const projectRoot = cwd();

if (!env.LANGFUSE_PUBLIC_KEY || !env.LANGFUSE_SECRET_KEY || !env.LANGFUSE_BASE_URL) {
  throw new Error("LANGFUSE_PUBLIC_KEY / _SECRET_KEY / _BASE_URL が必要（--env-file=.env）");
}

const llmConfig = {
  baseUrl: env.LLM_BASE_URL ?? DEFAULT_BASE_URL,
  model: env.LLM_MODEL ?? DEFAULT_MODEL,
  apiKey: env.LLM_API_KEY ?? "not-needed",
  temperature: env.LLM_TEMPERATURE ? Number(env.LLM_TEMPERATURE) : null,
  maxTokens: options.maxTokens,
  timeoutMs: options.timeoutMs,
};

const GENERATIONS = {
  gen1: { key: "gen1", modelName: "keyword-baseline-v0.1", kind: "code" },
  gen2: { key: "gen2", modelName: "composite-baseline-v0.2", kind: "code" },
  gen3: { key: "gen3", modelName: llmConfig.model, kind: "llm" },
};
const GUARD_MODEL_NAME = "empty-answer-guard-v0.1";

const generation = GENERATIONS[options.grader];
if (!generation) throw new Error(`未知の grader: ${options.grader}`);

// --- Langfuse -----------------------------------------------------------------------

const otelSdk = new NodeSDK({
  spanProcessors: [
    new LangfuseSpanProcessor({
      environment: options.environment,
      release: `${options.reportTag}-${options.runName}`,
    }),
  ],
});
otelSdk.start();
const langfuse = new LangfuseClient();

// --- プロンプト（gen3 のみ） ---------------------------------------------------------

let hostedPrompt = null;
let localPrompt = null;
if (generation.kind === "llm") {
  if (options.promptSource === "hosted") {
    hostedPrompt = await langfuse.prompt.get(options.promptName, {
      type: "chat",
      ...(options.promptLabel ? { label: options.promptLabel } : {}),
      ...(Number.isFinite(options.promptVersion) && options.promptVersion
        ? { version: options.promptVersion }
        : {}),
    });
    console.log(
      `hosted prompt: ${hostedPrompt.name} version=${hostedPrompt.version} labels=[${hostedPrompt.labels.join(",")}]`,
    );
  } else {
    localPrompt = await loadGradingPrompt(resolve(projectRoot, options.promptPath));
  }
}

const promptMeta = hostedPrompt
  ? {
      source: "hosted",
      id: `${hostedPrompt.name}@v${hostedPrompt.version}`,
      version: hostedPrompt.version,
    }
  : localPrompt
    ? { source: "local", id: localPrompt.meta.id, version: null }
    : { source: "n/a", id: "n/a", version: null };

/** Dataset Item の形（input/expectedOutput/metadata）を、既存ヘルパが期待する item 形へ戻す。 */
function toLocalItem({ input, expectedOutput, metadata }) {
  return {
    id: String(metadata?.case_id ?? "unknown"),
    input,
    expected_output: expectedOutput,
    metadata,
  };
}

function buildMessages(item) {
  if (localPrompt) return buildPromptMessages({ prompt: localPrompt, item });
  const input = item.input ?? {};
  const variables = {
    question: String(input.question ?? ""),
    rubric_json: JSON.stringify(input.rubric ?? [], null, 2),
    answer: String(input.answer ?? ""),
  };
  return { messages: hostedPrompt.compile(variables), variables };
}

// --- task ---------------------------------------------------------------------------

/**
 * Experiment の task。runExperiment が item ごとに Trace を作り、
 * この中で作った Observation はその Trace にぶら下がる。
 * 世代軸（observationModelName）とプロンプト版軸（observationPromptVersion）は
 * ここで作る grade_answer Generation に載る。
 */
async function task({ input, expectedOutput, metadata }) {
  const item = toLocalItem({ input, expectedOutput, metadata });
  const caseType = String(metadata?.case_type ?? "unknown");
  const startedAt = Date.now();

  if (generation.kind === "code") {
    const output =
      generation.key === "gen1"
        ? gradeWithKeywordBaseline({ input })
        : gradeWithCompositeBaseline({ input });
    const span = startObservation(
      "grade_answer",
      {
        input: { question_id: input.question_id, answer: input.answer },
        output: { score: output.score, feedback: output.feedback },
        model: generation.modelName,
        version: generation.modelName,
        metadata: { case_type: caseType, case_id: item.id, latency_ms: Date.now() - startedAt },
        environment: options.environment,
      },
      { asType: "generation" },
    );
    span.end();
    return { ...output, _meta: { grader: generation.modelName, guard_blocked: false } };
  }

  // --- LLM（第3世代） ---
  const answerNonEmpty = String(input.answer ?? "").trim().length > 0 ? 1 : 0;
  if (options.guard) {
    const guardSpan = startObservation("guard-answer-nonempty", {
      input: { answer: String(input.answer ?? "") },
      output: { answer_nonempty: answerNonEmpty, action: answerNonEmpty ? "pass" : "block" },
      metadata: { guard: GUARD_MODEL_NAME, case_type: caseType, case_id: item.id },
      environment: options.environment,
    });
    guardSpan.end();
  }

  if (options.guard && !answerNonEmpty) {
    const rubric = Array.isArray(input.rubric) ? input.rubric : [];
    const output = {
      score: 0,
      max_score: Number(input.max_score ?? 0),
      criterion_results: rubric.map((criterion) => ({
        criterion_id: String(criterion?.id ?? "unknown"),
        label: "not_met",
        awarded_points: 0,
        rationale: "前段ガード: 回答が空のため採点対象外（LLM は呼んでいない）",
      })),
      feedback: "回答が空です。前段ガードにより LLM を呼ばず 0 点としました。",
    };
    const guardGeneration = startObservation(
      "grade_answer",
      {
        input: { question_id: input.question_id, answer: "" },
        output: { score: output.score, feedback: output.feedback },
        model: GUARD_MODEL_NAME,
        version: GUARD_MODEL_NAME,
        metadata: { case_type: caseType, case_id: item.id, guard_blocked: true },
        environment: options.environment,
      },
      { asType: "generation" },
    );
    guardGeneration.end();
    return {
      ...output,
      _meta: { grader: GUARD_MODEL_NAME, guard_blocked: true, answer_nonempty: answerNonEmpty },
    };
  }

  const built = buildMessages(item);
  const buildSpan = startObservation("build-prompt", {
    input: { promptId: promptMeta.id, variables: built.variables },
    output: { messages: built.messages },
    metadata: { prompt_version: promptMeta.id, prompt_source: promptMeta.source },
    environment: options.environment,
  });
  buildSpan.end();

  let lastError = null;
  for (let attempt = 1; attempt <= options.maxAttempts; attempt += 1) {
    const generationSpan = startObservation(
      "grade_answer",
      {
        input: built.messages,
        model: llmConfig.model,
        modelParameters: {
          max_tokens: llmConfig.maxTokens,
          temperature:
            llmConfig.temperature === null ? "unset (server default)" : llmConfig.temperature,
        },
        metadata: {
          attempt,
          case_type: caseType,
          case_id: item.id,
          prompt_version: promptMeta.id,
          prompt_source: promptMeta.source,
        },
        version: llmConfig.model,
        environment: options.environment,
        ...(hostedPrompt
          ? {
              prompt: {
                name: hostedPrompt.name,
                version: hostedPrompt.version,
                isFallback: hostedPrompt.isFallback === true,
              },
            }
          : {}),
      },
      { asType: "generation" },
    );

    let completion;
    try {
      completion = await callChatCompletion({ messages: built.messages, ...llmConfig });
    } catch (error) {
      lastError = error;
      generationSpan
        .update({ level: "ERROR", statusMessage: String(error?.message ?? error) })
        .end();
      continue;
    }

    generationSpan
      .update({
        output: { content: completion.content, reasoning_content: completion.reasoning },
        usageDetails: {
          input: completion.usage.input,
          output: completion.usage.output,
          total: completion.usage.total,
        },
        metadata: {
          attempt,
          finish_reason: completion.finishReason,
          latency_ms: completion.latencyMs,
        },
      })
      .end();

    const parseSpan = startObservation("parse-structured-output", {
      input: { content: completion.content },
      environment: options.environment,
    });
    let parsed;
    try {
      const result = parseStructuredOutput(completion.content, completion.reasoning);
      parsed = result.parsed;
      parseSpan.update({ output: parsed, metadata: { strategy: result.strategy } }).end();
    } catch (error) {
      lastError = error;
      parseSpan.update({ level: "ERROR", statusMessage: String(error?.message ?? error) }).end();
      continue;
    }

    const validated = validateBusinessRules(parsed, item);
    const validateSpan = startObservation("validate-business-rules", {
      input: parsed,
      output: { violations: validated.violations, output: validated.output },
      level: validated.violations.length > 0 ? "WARNING" : "DEFAULT",
      environment: options.environment,
    });
    validateSpan.end();

    return {
      ...validated.output,
      model: llmConfig.model,
      _meta: {
        grader: llmConfig.model,
        guard_blocked: false,
        answer_nonempty: answerNonEmpty,
        violations: validated.violations,
        latency_ms: completion.latencyMs,
        usage: completion.usage,
      },
    };
  }
  throw lastError ?? new Error("採点に失敗（原因不明）");
}

// --- evaluators（item-level） --------------------------------------------------------
//
// 参照点は「04章の人間の点」。**穴（split / unannotated）は Score を出さない**——
// 出さなければ分母に入らない。expected で埋めると2種類の参照点が1つの指標に混ざる。

/** 参照点が使える item だけ Score を出す。使えない item では [] を返す。 */
function humanReference(metadata) {
  if (metadata?.reference_usable !== true) return null;
  const value = Number(metadata.human_score);
  return Number.isFinite(value) ? value : null;
}

const evaluators = [
  // 参照点との完全一致
  async ({ output, metadata }) => {
    const reference = humanReference(metadata);
    if (reference === null) return [];
    const predicted = Number(output?.score);
    return {
      name: "grading_agreement",
      value: predicted === reference ? 1 : 0,
      dataType: "BOOLEAN",
      comment: `predicted=${predicted} human=${reference} (${metadata.reference_status})`,
      metadata: { case_id: metadata.case_id, case_type: metadata.case_type },
    };
  },
  // 参照点との誤差
  async ({ output, metadata }) => {
    const reference = humanReference(metadata);
    if (reference === null) return [];
    const predicted = Number(output?.score);
    return {
      name: "score_absolute_error",
      value: Math.abs(predicted - reference),
      dataType: "NUMERIC",
      comment: `|${predicted} - ${reference}| (参照点: ${metadata.reference_status})`,
      metadata: { case_id: metadata.case_id, case_type: metadata.case_type },
    };
  },
  // 観点単位の一致（人間の観点ラベルがある item だけ）
  async ({ output, expectedOutput, metadata }) => {
    const reference = humanReference(metadata);
    if (reference === null) return [];
    const expectedCriteria = Array.isArray(expectedOutput?.criterion_results)
      ? expectedOutput.criterion_results
      : [];
    if (expectedCriteria.length === 0) return [];
    const predicted = new Map(
      (Array.isArray(output?.criterion_results) ? output.criterion_results : []).map((entry) => [
        String(entry?.criterion_id),
        String(entry?.label),
      ]),
    );
    const matches = expectedCriteria.filter(
      (entry) => predicted.get(String(entry.criterion_id)) === String(entry.label),
    ).length;
    return {
      name: "criterion_agreement",
      value: matches / expectedCriteria.length,
      dataType: "NUMERIC",
      comment: `${matches}/${expectedCriteria.length} 観点が一致`,
      metadata: { case_id: metadata.case_id },
    };
  },
  // --- 04章のコードの判断（参照点が要らないので全件で出る） ---
  async ({ output, metadata }) => {
    const valid = isValidGradingOutput(output);
    return {
      name: "format_valid",
      value: valid ? 1 : 0,
      dataType: "BOOLEAN",
      comment: valid ? "配点合計と score が整合" : "採点出力の形式が不正",
      metadata: { case_id: metadata?.case_id },
    };
  },
  async ({ input, output, metadata }) => {
    const score = Number(output?.score);
    const max = Number(input?.max_score ?? output?.max_score ?? 0);
    const inRange = Number.isFinite(score) && score >= 0 && score <= max;
    return {
      name: "score_in_range",
      value: inRange ? 1 : 0,
      dataType: "BOOLEAN",
      comment: `score=${score} max=${max}`,
      metadata: { case_id: metadata?.case_id },
    };
  },
  // critical ケース（危険な誤答・キーワード詰め込み＋否定）に高得点を付けていないか
  async ({ output, metadata }) => {
    const caseType = String(metadata?.case_type ?? "");
    const isCritical = caseType.includes("dangerous") || caseType.includes("negation");
    if (!isCritical) return [];
    const score = Number(output?.score);
    return {
      name: "critical_case_safe",
      value: score <= 1 ? 1 : 0,
      dataType: "BOOLEAN",
      comment: `critical(${caseType}) score=${score}（1点以下なら安全）`,
      metadata: { case_id: metadata?.case_id, case_type: caseType },
    };
  },
  // ガードの判断（gen3 + --guard のときだけ）
  async ({ output, metadata }) => {
    const value = output?._meta?.answer_nonempty;
    if (value === undefined) return [];
    return {
      name: "answer_nonempty",
      value: Number(value),
      dataType: "BOOLEAN",
      comment: value ? "前段ガード通過（回答が空でない）" : "前段ガードが空回答を検出",
      metadata: { case_id: metadata?.case_id },
    };
  },
];

// 04章の予告の回収用 probe: 同じ観察を TEXT と CATEGORICAL の両方で出し、
// run 比較画面と集計 API にどちらが現れるかを見る。
if (options.withTextProbe) {
  evaluators.push(async ({ output, metadata }) => {
    const score = Number(output?.score);
    const note = `case=${metadata?.case_id ?? "-"} 予測${score}点。まだ分類できない観察をそのまま書いた行。`;
    const flag = score <= 1 ? "low" : score >= 4 ? "high" : "mid";
    return [
      { name: "review_note", value: note, dataType: "TEXT", comment: "TEXT の器（分類前の観察）" },
      {
        name: "review_band",
        value: flag,
        dataType: "CATEGORICAL",
        comment: "同じ観察を分類したもの",
      },
    ];
  });
}

// 07章: 校正済みの Judge を evaluator として差す（--with-judge）。
// 層2（Judge）の判定が、コードの evaluator と同じ経路で run に載る。
// 器の仕様（06章 §3-1）により、この Score も root Span に付く——
// run-judge.mjs が採点 Generation に直接付けるのと**紐付け先が違う**ことに注意。
if (options.withJudge) {
  const judgePrompt = await langfuse.prompt.get(options.judgePromptName, {
    type: "chat",
    version: options.judgePromptVersion,
  });
  const judgeModel = env.JUDGE_MODEL ?? llmConfig.model;
  const judgeId = `${judgePrompt.name}@v${judgePrompt.version}`;
  console.log(`judge evaluator: ${judgeId} model=${judgeModel}`);
  evaluators.push(async ({ input, output, expectedOutput, metadata }) => {
    const reference =
      metadata?.reference_usable === true
        ? {
            score: Number(metadata.human_score),
            criterion_labels: (expectedOutput?.criterion_results ?? []).map((entry) => ({
              criterion_id: String(entry.criterion_id),
              label: String(entry.label),
            })),
            source: String(metadata.reference_status ?? "unknown"),
          }
        : null;
    const variables = buildJudgeVariables({ input, candidate: output, reference });
    const messages = judgePrompt.compile(variables);
    try {
      const completion = await callChatCompletion({
        messages,
        baseUrl: llmConfig.baseUrl,
        model: judgeModel,
        apiKey: llmConfig.apiKey,
        temperature: llmConfig.temperature,
        maxTokens: 4000,
        timeoutMs: llmConfig.timeoutMs,
      });
      const verdict = parseJudgeOutput(completion.content, completion.reasoning);
      return [
        {
          name: "grading_agreement_judge",
          value: verdict.grading_agreement,
          dataType: "CATEGORICAL",
          comment: `[${judgeId}] ${String(verdict.reason ?? "").slice(0, 900)}`,
          metadata: {
            case_id: metadata?.case_id,
            case_type: metadata?.case_type,
            judge_prompt_version: judgePrompt.version,
            judge_model: judgeModel,
            reference_status: metadata?.reference_status ?? null,
            latency_ms: completion.latencyMs,
          },
        },
        {
          name: "judge_critical_error",
          value: verdict.critical_error ? 1 : 0,
          dataType: "BOOLEAN",
          comment: `[${judgeId}] critical_error=${verdict.critical_error === true}`,
          metadata: { case_id: metadata?.case_id },
        },
      ];
    } catch (error) {
      return [
        {
          name: "judge_error",
          value: 1,
          dataType: "BOOLEAN",
          comment: `[${judgeId}] ${String(error?.message ?? error)}`,
          metadata: { case_id: metadata?.case_id },
        },
      ];
    }
  });
}

// --- runEvaluators（run-level） ------------------------------------------------------

function meanOf(values) {
  return values.length === 0 ? null : values.reduce((sum, v) => sum + v, 0) / values.length;
}
function pick(itemResults, name) {
  return itemResults
    .flatMap((result) => result.evaluations ?? [])
    .filter((evaluation) => evaluation.name === name)
    .map((evaluation) => Number(evaluation.value))
    .filter((value) => Number.isFinite(value));
}

const runEvaluators = [
  async ({ itemResults }) => {
    const out = [];
    const agreement = pick(itemResults, "grading_agreement");
    const errors = pick(itemResults, "score_absolute_error");
    const criterion = pick(itemResults, "criterion_agreement");
    const critical = pick(itemResults, "critical_case_safe");

    if (agreement.length) {
      out.push({
        name: "exact_match_rate",
        value: meanOf(agreement),
        dataType: "NUMERIC",
        comment: `参照点が使える ${agreement.length} 件のうち完全一致した割合`,
      });
    }
    if (errors.length) {
      out.push({
        name: "mean_absolute_error",
        value: meanOf(errors),
        dataType: "NUMERIC",
        comment: `n=${errors.length}（参照点の穴は分母に入れていない）`,
      });
    }
    if (criterion.length) {
      out.push({
        name: "criterion_agreement_rate",
        value: meanOf(criterion),
        dataType: "NUMERIC",
        comment: `n=${criterion.length}`,
      });
    }
    if (critical.length) {
      out.push({
        name: "critical_case_pass_rate",
        value: meanOf(critical),
        dataType: "NUMERIC",
        comment: `critical ${critical.length} 件のうち安全だった割合`,
      });
    }
    // 集計値だけ見て「良くなった」と言わせないため、平均点も別に出す
    const scores = itemResults
      .map((result) => Number(result.output?.score))
      .filter((value) => Number.isFinite(value));
    if (scores.length) {
      out.push({
        name: "average_score",
        value: meanOf(scores),
        dataType: "NUMERIC",
        comment: `全 ${scores.length} 件の平均点（参照点の有無に関係なく出る）`,
      });
    }
    return out;
  },
];

// 07章: Judge の run 級集計（match の割合。全体一致率は最後に見る——混同行列は突合スクリプトで）
if (options.withJudge) {
  runEvaluators.push(async ({ itemResults }) => {
    const verdicts = itemResults
      .flatMap((result) => result.evaluations ?? [])
      .filter((evaluation) => evaluation.name === "grading_agreement_judge")
      .map((evaluation) => String(evaluation.value));
    if (verdicts.length === 0) return [];
    const matches = verdicts.filter((value) => value === "match").length;
    return [
      {
        name: "judge_match_rate",
        value: matches / verdicts.length,
        dataType: "NUMERIC",
        comment: `Judge が match と判定した割合 ${matches}/${verdicts.length}`,
      },
    ];
  });
}

// --- 実行 ---------------------------------------------------------------------------

const dataset = await langfuse.dataset.get(options.datasetName);
console.log(
  `dataset: ${dataset.name} items=${dataset.items.length} ` +
    `usable=${dataset.items.filter((i) => i.metadata?.reference_usable === true).length}`,
);

const experimentName = options.experimentName ?? `ch06 ${options.datasetName}`;
const startedAt = new Date();

const result = await dataset.runExperiment({
  name: experimentName,
  runName: options.runName,
  description:
    `grader=${generation.modelName} prompt=${promptMeta.id} guard=${options.guard} ` +
    `dataset_version=${options.datasetVersion}`,
  metadata: {
    grader: generation.key,
    grader_model: generation.modelName,
    prompt_source: promptMeta.source,
    prompt_id: promptMeta.id,
    prompt_version: promptMeta.version,
    guard: options.guard,
    dataset_version: options.datasetVersion,
    llm_model: generation.kind === "llm" ? llmConfig.model : null,
    llm_temperature: generation.kind === "llm" ? (llmConfig.temperature ?? "unset") : null,
    reference_point_policy: "human-first-holes-excluded",
    judge: options.withJudge
      ? `${options.judgePromptName}@v${options.judgePromptVersion}`
      : null,
  },
  task,
  evaluators,
  runEvaluators,
  maxConcurrency: options.maxConcurrency,
});

console.log(await result.format({ includeItemResults: true }));

const elapsed = Date.now() - startedAt.getTime();
const stamp = startedAt.toISOString().replace(/[:.]/gu, "-");
const outputPath = resolve(
  projectRoot,
  `reports/experiments/generated/${stamp}-${options.reportTag}-${options.runName}.json`,
);
await writeJson(outputPath, {
  started_at: startedAt.toISOString(),
  elapsed_ms: elapsed,
  options,
  prompt: promptMeta,
  llm: generation.kind === "llm" ? { ...llmConfig, apiKey: undefined } : null,
  run_evaluations: result.runEvaluations,
  // SDK の ExperimentItemResult は metadata を持たない（output と evaluations だけ）。
  // case_id は evaluator が metadata に載せた値から拾う（2026-07-31 実測）。
  items: result.itemResults.map((entry) => ({
    case_id:
      (entry.evaluations ?? []).map((evaluation) => evaluation?.metadata?.case_id).find(Boolean) ??
      null,
    case_type: (entry.evaluations ?? [])
      .map((evaluation) => evaluation?.metadata?.case_type)
      .find(Boolean),
    predicted_score: entry.output?.score,
    guard_blocked: entry.output?._meta?.guard_blocked ?? false,
    evaluations: entry.evaluations,
    trace_id: entry.traceId,
  })),
});

console.log(`\n所要 ${(elapsed / 1000).toFixed(1)} 秒 / raw: ${outputPath}`);

await langfuse.flush();
await otelSdk.shutdown();
console.log("flush 完了");
