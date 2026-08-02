#!/usr/bin/env node
/**
 * 03章 A-2 の実測ランナー。adjudicated 12件を三世代の採点器で採点し、
 * Trace / Generation / Score を Langfuse へ送る。
 *
 * Trace 設計は journeys/ch03.md（2026-07-26 スパイクで確定）のとおり:
 *
 *   Trace: grade_submission:<case_type>
 *   ├─ Span: build-prompt
 *   ├─ Generation: grade_answer          ← model に採点器の世代名
 *   ├─ Span: parse-structured-output
 *   └─ Span: validate-business-rules
 *
 * 実行例:
 *   npm run lab:llm -- --environment probe-ch03 --label smoke --cases it-http-001
 *   npm run lab:llm -- --environment default --label main-v002 --repeat 1
 */
import { resolve } from "node:path";
import { argv, cwd, env } from "node:process";

import { LangfuseClient } from "@langfuse/client";
import { LangfuseSpanProcessor } from "@langfuse/otel";
import { propagateAttributes, startActiveObservation, startObservation } from "@langfuse/tracing";
import { NodeSDK } from "@opentelemetry/sdk-node";

import { gradeWithKeywordBaseline } from "./grader.mjs";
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
import { readJsonl, writeJson } from "./jsonl.mjs";
import { aggregateEvaluations, evaluateItem } from "./metrics.mjs";

// --- CLI ---------------------------------------------------------------------------

function parseArgs(args) {
  const options = {
    dataset: "datasets/adjudicated/it-training-v0.1.jsonl",
    prompt: "prompts/grading/v002.md",
    environment: "probe-ch03",
    label: "adhoc",
    generations: ["gen1", "gen2", "gen3"],
    repeat: 1,
    cases: null,
    limit: null,
    timeoutMs: 180_000,
    // 思考を先に出すモデルでは reasoning が completion_tokens を食う。
    // v002 プロンプトの 1件で reasoning だけ約 2,000 tokens 使う（2026-07-26 実測）ため、
    // 2,000 では最終 JSON まで到達せず finish_reason=length で空応答になる。
    maxTokens: 8000,
    maxAttempts: 3,
    send: true,
    // --- ch05 追加分 -------------------------------------------------------------
    // guard: 空回答を LLM に渡さず 0 点にする前段ガード（03章 §6.4 の実測への回収）
    guard: false,
    // promptSource: local = prompts/ のファイル正本 / hosted = Langfuse Prompt Management
    promptSource: "local",
    promptName: "it-training-grader",
    promptLabel: null,
    promptVersion: null,
    reportTag: "ch03-llm",
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--dataset") options.dataset = args[++index];
    else if (arg === "--prompt") options.prompt = args[++index];
    else if (arg === "--environment") options.environment = args[++index];
    else if (arg === "--label") options.label = args[++index];
    else if (arg === "--generations") options.generations = args[++index].split(",");
    else if (arg === "--repeat") options.repeat = Number(args[++index]);
    else if (arg === "--cases") options.cases = args[++index].split(",");
    else if (arg === "--limit") options.limit = Number(args[++index]);
    else if (arg === "--timeout-ms") options.timeoutMs = Number(args[++index]);
    else if (arg === "--max-tokens") options.maxTokens = Number(args[++index]);
    else if (arg === "--max-attempts") options.maxAttempts = Number(args[++index]);
    else if (arg === "--no-send") options.send = false;
    else if (arg === "--guard") options.guard = true;
    else if (arg === "--prompt-source") options.promptSource = args[++index];
    else if (arg === "--prompt-name") options.promptName = args[++index];
    else if (arg === "--prompt-label") options.promptLabel = args[++index];
    else if (arg === "--prompt-version") options.promptVersion = Number(args[++index]);
    else if (arg === "--report-tag") options.reportTag = args[++index];
    else if (arg === "--help" || arg === "-h") {
      console.log(
        [
          "Usage: node run-llm-experiment.mjs [options]",
          "",
          "  --dataset <path>        JSONL（既定: datasets/adjudicated/it-training-v0.1.jsonl）",
          "  --prompt <path>         採点プロンプトの正本（既定: prompts/grading/v002.md）",
          "  --environment <name>    Langfuse environment（既定: probe-ch03。本収録は default）",
          "  --label <name>          run のラベル。tag と出力ファイル名に入る",
          "  --generations <list>    gen1,gen2,gen3 のうち走らせるもの",
          "  --repeat <n>            同じ回答を n 回採点する（安定性の実測）",
          "  --cases <ids>           ケース ID をカンマ区切りで指定",
          "  --limit <n>             先頭 n 件",
          "  --timeout-ms <n>        LLM 1呼び出しのタイムアウト",
          "  --max-attempts <n>      パース失敗時の再試行を含む試行回数",
          "  --no-send               Langfuse へ送らずローカル集計だけ行う",
        ].join("\n"),
      );
      process.exit(0);
    } else if (arg) {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return options;
}

const options = parseArgs(argv.slice(2));
const projectRoot = cwd();

const llmConfig = {
  baseUrl: env.LLM_BASE_URL ?? DEFAULT_BASE_URL,
  model: env.LLM_MODEL ?? DEFAULT_MODEL,
  apiKey: env.LLM_API_KEY ?? "not-needed",
  // temperature は既定では送らない（サーバ／モデル既定のまま測る実測条件）。
  temperature: env.LLM_TEMPERATURE ? Number(env.LLM_TEMPERATURE) : null,
  maxTokens: options.maxTokens,
  timeoutMs: options.timeoutMs,
};

// local 正本のプロンプト。hosted のときは読まない（実行時取得に一本化して二重取得を避ける）。
const prompt =
  options.promptSource === "hosted"
    ? null
    : await loadGradingPrompt(resolve(projectRoot, options.prompt));

const allItems = await readJsonl(resolve(projectRoot, options.dataset));
let items = allItems;
if (options.cases) items = items.filter((item) => options.cases.includes(item.id));
if (options.limit) items = items.slice(0, options.limit);
if (items.length === 0) throw new Error("対象ケースが0件");

// --- 三世代の定義 -------------------------------------------------------------------
// model 名がそのまま Langfuse の `observationModelName` になり、05章の世代軸になる。

const GENERATIONS = {
  gen1: { key: "gen1", modelName: "keyword-baseline-v0.1", kind: "code" },
  gen2: { key: "gen2", modelName: "composite-baseline-v0.2", kind: "code" },
  gen3: { key: "gen3", modelName: llmConfig.model, kind: "llm" },
};

// 前段ガードが空回答を弾いたとき、grade_answer の model にはこの名前が入る。
// LLM を呼んでいないのに LLM の名前を記録すると「誰が0点を付けたか」が偽りになるため、
// ガード自身の名前を残す（世代軸 observationModelName にもガード行として現れる）。
const GUARD_MODEL_NAME = "empty-answer-guard-v0.1";

const selected = options.generations.map((key) => {
  const generation = GENERATIONS[key];
  if (!generation) throw new Error(`未知の世代: ${key}`);
  return generation;
});

// --- Langfuse ----------------------------------------------------------------------

let otelSdk = null;
let langfuse = null;
if (options.send) {
  if (!env.LANGFUSE_PUBLIC_KEY || !env.LANGFUSE_SECRET_KEY || !env.LANGFUSE_BASE_URL) {
    throw new Error("LANGFUSE_PUBLIC_KEY / _SECRET_KEY / _BASE_URL が必要（--env-file=.env）");
  }
  otelSdk = new NodeSDK({
    spanProcessors: [
      new LangfuseSpanProcessor({
        environment: options.environment,
        release: `${options.reportTag}-grading-${options.label}`,
      }),
    ],
  });
  otelSdk.start();
  langfuse = new LangfuseClient();
}

// --- プロンプトの取得元（05章: label 経由の実行時取得） -----------------------------

let hostedPrompt = null;
if (options.promptSource === "hosted") {
  if (!env.LANGFUSE_PUBLIC_KEY || !env.LANGFUSE_SECRET_KEY || !env.LANGFUSE_BASE_URL) {
    throw new Error("hosted 取得には LANGFUSE_PUBLIC_KEY / _SECRET_KEY / _BASE_URL が必要");
  }
  const client = langfuse ?? new LangfuseClient();
  const fetchStartedAt = Date.now();
  hostedPrompt = await client.prompt.get(options.promptName, {
    type: "chat",
    ...(options.promptLabel ? { label: options.promptLabel } : {}),
    ...(Number.isFinite(options.promptVersion) && options.promptVersion
      ? { version: options.promptVersion }
      : {}),
  });
  console.log(
    `hosted prompt: ${hostedPrompt.name} version=${hostedPrompt.version} ` +
      `labels=[${hostedPrompt.labels.join(",")}] fallback=${hostedPrompt.isFallback} ` +
      `fetch_ms=${Date.now() - fetchStartedAt}`,
  );
}

// 以降の共通参照。local / hosted のどちらでも同じ形で扱う。
const promptMeta = hostedPrompt
  ? {
      source: "hosted",
      id: `${hostedPrompt.name}@v${hostedPrompt.version}`,
      status: `labels=[${hostedPrompt.labels.join(",")}]`,
      name: hostedPrompt.name,
      version: hostedPrompt.version,
      labels: hostedPrompt.labels,
      requested: options.promptLabel
        ? `label:${options.promptLabel}`
        : options.promptVersion
          ? `version:${options.promptVersion}`
          : "latest",
    }
  : { source: "local", id: prompt.meta.id, status: prompt.meta.status, path: options.prompt };

/** local / hosted 共通の messages 組み立て。 @param {any} item */
function buildMessages(item) {
  if (!hostedPrompt) return buildPromptMessages({ prompt, item });
  const input = item.input ?? {};
  const variables = {
    question: String(input.question ?? ""),
    rubric_json: JSON.stringify(input.rubric ?? [], null, 2),
    answer: String(input.answer ?? ""),
  };
  return {
    messages: hostedPrompt.compile(variables),
    variables,
    promptId: promptMeta.id,
    promptPath: `langfuse:${hostedPrompt.name} (${promptMeta.requested})`,
  };
}

// --- 採点1件ぶん --------------------------------------------------------------------

/** コード採点器（第1・第2世代）。Trace と Generation だけを送る。 */
function gradeWithCodeBaseline(generation, item) {
  const startedAt = Date.now();
  const output =
    generation.key === "gen1"
      ? gradeWithKeywordBaseline({ input: item.input })
      : gradeWithCompositeBaseline({ input: item.input });
  return { output, latencyMs: Date.now() - startedAt };
}

/**
 * LLM 採点（第3世代）。4工程をそのまま Observation にする。
 * パース失敗の再試行は Generation を作り直して行い、試行を全部 Trace に残す。
 */
async function gradeWithLlmTraced(item, { traced }) {
  const built = buildMessages(item);

  if (traced) {
    const buildSpan = startObservation("build-prompt", {
      input: { promptId: built.promptId, promptPath: built.promptPath, variables: built.variables },
      output: { messages: built.messages },
      metadata: {
        prompt_version: promptMeta.id,
        prompt_status: promptMeta.status,
        prompt_source: promptMeta.source,
      },
      environment: options.environment,
    });
    buildSpan.end();
  }

  const attempts = [];
  for (let attempt = 1; attempt <= options.maxAttempts; attempt += 1) {
    const generationSpan = traced
      ? startObservation(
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
              prompt_version: promptMeta.id,
              prompt_source: promptMeta.source,
              base_url: llmConfig.baseUrl,
              case_type: String(item.metadata?.case_type ?? "unknown"),
            },
            version: llmConfig.model,
            environment: options.environment,
            // hosted のときだけ Langfuse Prompt へ紐付ける。
            // これが observationPromptName / observationPromptVersion になる（05章の中心）。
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
        )
      : null;

    let completion;
    try {
      completion = await callChatCompletion({ messages: built.messages, ...llmConfig });
    } catch (error) {
      const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      generationSpan?.update({ level: "ERROR", statusMessage: message, output: null }).end();
      attempts.push({ attempt, ok: false, stage: "call", error: message });
      if (attempt === options.maxAttempts) {
        const failure = new Error(message);
        failure.name = "LlmCallError";
        failure.attempts = attempts;
        throw failure;
      }
      continue;
    }

    generationSpan
      ?.update({
        output: { content: completion.content, reasoning_content: completion.reasoning },
        usageDetails: {
          input: completion.usage.input,
          output: completion.usage.output,
          total: completion.usage.total,
        },
        metadata: {
          attempt,
          finish_reason: completion.finishReason,
          reasoning_tokens: completion.usage.reasoning,
          latency_ms: completion.latencyMs,
        },
      })
      .end();

    // --- parse-structured-output ---
    const parseSpan = traced
      ? startObservation("parse-structured-output", {
          input: { content: completion.content },
          environment: options.environment,
        })
      : null;
    let parsed;
    let strategy;
    try {
      const result = parseStructuredOutput(completion.content, completion.reasoning);
      parsed = result.parsed;
      strategy = result.strategy;
      parseSpan?.update({ output: parsed, metadata: { strategy } }).end();
    } catch (error) {
      const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      parseSpan?.update({ level: "ERROR", statusMessage: message }).end();
      attempts.push({ attempt, ok: false, stage: "parse", error: message });
      if (attempt === options.maxAttempts) {
        const failure = new Error(message);
        failure.name = "GradingParseError";
        failure.attempts = attempts;
        failure.lastCompletion = completion;
        throw failure;
      }
      continue;
    }

    // --- validate-business-rules ---
    const validated = validateBusinessRules(parsed, item);
    if (traced) {
      const validateSpan = startObservation("validate-business-rules", {
        input: parsed,
        output: { violations: validated.violations, output: validated.output },
        level: validated.violations.length > 0 ? "WARNING" : "DEFAULT",
        statusMessage:
          validated.violations.length > 0 ? validated.violations.join(" / ") : undefined,
        environment: options.environment,
      });
      validateSpan.end();
    }

    attempts.push({ attempt, ok: true, stage: "done", strategy });
    return {
      output: { ...validated.output, model: llmConfig.model },
      violations: validated.violations,
      strategy,
      completion,
      built,
      attempts,
      generationSpan,
      latencyMs: completion.latencyMs,
    };
  }

  throw new Error("unreachable");
}

// --- 実行 ---------------------------------------------------------------------------

const startedAt = new Date();
/** @type {Array<Record<string, unknown>>} */
const records = [];
let traceCount = 0;
let scoreCount = 0;

console.log(
  `run: label=${options.label} env=${options.environment} prompt=${promptMeta.id} (${promptMeta.source})` +
    (options.guard ? " guard=on " : " ") +
    `model=${llmConfig.model} items=${items.length} generations=${selected.map((g) => g.key).join(",")} repeat=${options.repeat}`,
);

for (let round = 1; round <= options.repeat; round += 1) {
  for (const item of items) {
    const caseType = String(item.metadata?.case_type ?? "unknown");
    for (const generation of selected) {
      const traceName = `grade_submission:${caseType}`;
      const tags = [
        `case_type:${caseType}`,
        `grader:${generation.modelName}`,
        `run:${options.label}`,
        `round:${round}`,
      ];

      const record = await propagateAttributes(
        {
          traceName,
          version: generation.modelName, // UI に世代フィルタが無いので trace 側にも重複させる
          tags,
          metadata: {
            case_type: caseType,
            generation: generation.key,
            external_case_id: String(item.id),
            round: String(round),
            run_label: options.label,
            prompt_id: generation.kind === "llm" ? String(promptMeta.id ?? "") : "n/a",
          },
        },
        async () =>
          startActiveObservation(
            traceName,
            async (rootSpan) => {
              rootSpan.update({
                input: { question: item.input.question, answer: item.input.answer },
                metadata: {
                  case_type: caseType,
                  generation: generation.key,
                  external_case_id: String(item.id),
                  round,
                  topic: item.metadata?.topic,
                  difficulty: item.metadata?.difficulty,
                  rubric_version: item.metadata?.rubric_version,
                  dataset: options.dataset,
                },
                version: generation.modelName,
                environment: options.environment,
              });
              rootSpan.setTraceIO({
                input: { question_id: item.input.question_id, answer: item.input.answer },
                output: null,
              });

              /** @type {Record<string, unknown>} */
              const entry = {
                round,
                case_id: item.id,
                case_type: caseType,
                generation: generation.key,
                model: generation.modelName,
                trace_id: rootSpan.traceId,
              };

              try {
                let output;
                let scoreTarget = rootSpan;
                if (generation.kind === "code") {
                  const graded = gradeWithCodeBaseline(generation, item);
                  output = graded.output;
                  const codeGeneration = startObservation(
                    "grade_answer",
                    {
                      input: { question_id: item.input.question_id, answer: item.input.answer },
                      output: { score: output.score, feedback: output.feedback },
                      model: generation.modelName,
                      version: generation.modelName,
                      metadata: { case_type: caseType, latency_ms: graded.latencyMs },
                      environment: options.environment,
                    },
                    { asType: "generation" },
                  );
                  codeGeneration.end();
                  scoreTarget = codeGeneration;
                  entry.latency_ms = graded.latencyMs;
                } else {
                  // --- 前段ガード（05章）: LLM を呼ぶ前に空回答を判定する ---
                  const answerNonEmpty =
                    String(item.input.answer ?? "").trim().length > 0 ? 1 : 0;
                  if (options.guard) {
                    const guardSpan = startObservation("guard-answer-nonempty", {
                      input: { answer: String(item.input.answer ?? "") },
                      output: {
                        answer_nonempty: answerNonEmpty,
                        action: answerNonEmpty ? "pass" : "block",
                      },
                      metadata: { guard: GUARD_MODEL_NAME, case_type: caseType },
                      environment: options.environment,
                    });
                    guardSpan.end();
                    entry.answer_nonempty = answerNonEmpty;
                  }
                  if (options.guard && !answerNonEmpty) {
                    // ガードが弾いた: LLM は呼ばず 0 点を確定し、grade_answer の model には
                    // ガードの名前を残す（採点したのは LLM ではなくガードであるため）。
                    const rubric = Array.isArray(item.input.rubric) ? item.input.rubric : [];
                    output = {
                      score: 0,
                      max_score: Number(item.input.max_score ?? 0),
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
                        input: { question_id: item.input.question_id, answer: "" },
                        output: { score: output.score, feedback: output.feedback },
                        model: GUARD_MODEL_NAME,
                        version: GUARD_MODEL_NAME,
                        metadata: { case_type: caseType, guard_blocked: true },
                        environment: options.environment,
                      },
                      { asType: "generation" },
                    );
                    guardGeneration.end();
                    scoreTarget = guardGeneration;
                    entry.guard_blocked = true;
                    entry.latency_ms = 0;
                  } else {
                    const graded = await gradeWithLlmTraced(item, { traced: true });
                    output = graded.output;
                    scoreTarget = graded.generationSpan ?? rootSpan;
                    entry.latency_ms = graded.latencyMs;
                    entry.violations = graded.violations;
                    entry.parse_strategy = graded.strategy;
                    entry.attempts = graded.attempts;
                    entry.usage = graded.completion.usage;
                    entry.raw_content = graded.completion.content;
                    entry.raw_reasoning = graded.completion.reasoning;
                    entry.finish_reason = graded.completion.finishReason;
                  }
                }

                rootSpan.update({ output });
                rootSpan.setTraceIO({
                  input: { question_id: item.input.question_id, answer: item.input.answer },
                  output: { score: output.score, feedback: output.feedback },
                });

                // 採点スコアは必ず grade_answer の Generation へ紐付ける。
                // trace にだけ付けた score は世代別に割った瞬間に黙って消える（スパイク実測）。
                if (langfuse) {
                  langfuse.score.observation(
                    { otelSpan: scoreTarget.otelSpan },
                    {
                      name: "grade_score",
                      value: Number(output.score),
                      dataType: "NUMERIC",
                      environment: options.environment,
                      comment: `predicted=${output.score} expected=${item.expected_output.score} case=${item.id}`,
                      metadata: { case_type: caseType, generation: generation.key, round },
                    },
                  );
                  scoreCount += 1;
                }

                // ガードの判断も Score として残す（05章）。
                // 命名は answer_nonempty（BOOLEAN、1 = 空でない）。true 側が望ましい状態に
                // なるよう揃える（付録の命名規約）。値は 0/1 で送る（真偽値は型検証で弾かれる）。
                if (langfuse && options.guard && generation.kind === "llm") {
                  langfuse.score.observation(
                    { otelSpan: scoreTarget.otelSpan },
                    {
                      name: "answer_nonempty",
                      value: Number(entry.answer_nonempty),
                      dataType: "BOOLEAN",
                      environment: options.environment,
                      comment: entry.answer_nonempty
                        ? "前段ガード通過（回答が空でない）"
                        : "前段ガードが空回答を検出。LLM を呼ばず 0 点を確定",
                      metadata: { case_type: caseType, generation: generation.key, round },
                    },
                  );
                  scoreCount += 1;
                }

                const evaluation = evaluateItem(item, output);
                entry.output = output;
                entry.evaluation = evaluation;
                entry.ok = true;
              } catch (error) {
                const message =
                  error instanceof Error ? `${error.name}: ${error.message}` : String(error);
                rootSpan.update({ level: "ERROR", statusMessage: message });
                entry.ok = false;
                entry.error = message;
                entry.attempts = error?.attempts ?? null;
                entry.raw_content = error?.lastCompletion?.content ?? null;
                entry.raw_reasoning = error?.lastCompletion?.reasoning ?? null;
                entry.finish_reason = error?.lastCompletion?.finishReason ?? null;
                entry.usage = error?.lastCompletion?.usage ?? null;
                console.error(`  ! ${item.id} ${generation.key}: ${message}`);
              }
              return entry;
            },
            { endOnExit: true },
          ),
      );

      traceCount += 1;
      records.push(record);
      const mark = record.ok ? "ok" : "NG";
      console.log(
        `  [${round}/${options.repeat}] ${String(item.id).padEnd(18)} ${generation.key} ` +
          `${mark} score=${record.output?.score ?? "-"} expected=${item.expected_output.score}` +
          (record.violations?.length ? ` violations=${record.violations.length}` : ""),
      );
    }
  }
}

// --- 集計 ---------------------------------------------------------------------------

const summaryByGeneration = {};
for (const generation of selected) {
  for (let round = 1; round <= options.repeat; round += 1) {
    const evaluations = records
      .filter(
        (record) => record.generation === generation.key && record.round === round && record.ok,
      )
      .map((record) => record.evaluation);
    summaryByGeneration[`${generation.key}:round${round}`] = {
      model: generation.modelName,
      completed: evaluations.length,
      failed: records.filter(
        (record) => record.generation === generation.key && record.round === round && !record.ok,
      ).length,
      ...aggregateEvaluations(evaluations),
    };
  }
}

const stamp = startedAt.toISOString().replace(/[:.]/gu, "-");
const outputPath = resolve(
  projectRoot,
  `reports/experiments/generated/${stamp}-${options.reportTag}-${options.label}.json`,
);
await writeJson(outputPath, {
  started_at: startedAt.toISOString(),
  finished_at: new Date().toISOString(),
  options,
  llm: { ...llmConfig, apiKey: undefined },
  prompt: promptMeta,
  expected_counts: { traces: traceCount, scores: scoreCount },
  summary_by_generation: summaryByGeneration,
  records,
});

console.log("\n=== 集計 ===");
for (const [key, summary] of Object.entries(summaryByGeneration)) {
  console.log(
    `${key.padEnd(16)} model=${summary.model.padEnd(28)} n=${summary.count} ` +
      `exact=${summary.exact_match_rate?.toFixed(3) ?? "-"} MAE=${summary.mean_absolute_error?.toFixed(3) ?? "-"} ` +
      `criterion=${summary.criterion_agreement_rate?.toFixed(3) ?? "-"} format_valid=${summary.format_valid_rate?.toFixed(3) ?? "-"} ` +
      `failed=${summary.failed}`,
  );
}
console.log(`\nraw: ${outputPath}`);
console.log(`送信予定: traces=${traceCount} scores=${scoreCount}`);

if (langfuse && otelSdk) {
  // score は LangfuseClient 独自キュー、trace は otel。両方を閉じないと欠落する。
  await langfuse.flush();
  await otelSdk.shutdown();
  console.log("flush 完了。Langfuse UI 側の件数と突き合わせること。");
}
