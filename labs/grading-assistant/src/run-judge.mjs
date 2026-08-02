#!/usr/bin/env node
/**
 * 07章: 層1の採点結果に Judge（層2）を走らせ、判定を Score として
 * **元の採点 Generation に紐付けて**送る。
 *
 * 設計（kickoff 2026-07-31 / 実装 2026-08-01）:
 *
 * 1. **評価対象は 06章の Experiment run の出力そのもの**。再採点はしない。
 *    ローカルレポート（reports/experiments/generated/）から trace_id を引き、
 *    器から grade_answer Generation の id と候補採点結果を取り直す。
 *    → Judge の Score は、当時の採点 Generation に後から付く（03章の原則を Judge でも守る）。
 * 2. **参照点の紐付けはローカルの reference-points.mjs と同じ解決器**（06章と同じ正解列）。
 *    参照点の無いケースにも Judge は走る（reference_output = 参照点なし）——
 *    これはこの章の入口の問い（参照点の無いケースの品質）の実物になる。
 * 3. **Score の名前は評価者を名前で割る A案**（grading_agreement_judge 等）で送る。
 *    B案（同名 Config を configId で割る）は --probe-config-split で
 *    environment=probe-ch07 に隔離して並走させ、画面でどう見えるかだけを確かめる。
 * 4. Judge プロンプトは 05章の仕組みで hosted から取得（promptName/version が
 *    Judge の Trace に自動で付く）。Judge の版は Score 側にも
 *    comment 先頭 `[name@vN]` と metadata.judge_prompt_version の両方で残し、
 *    どちらが後から使い物になるかを実測する（[INFERENCE] の決着用）。
 * 5. **Score の id は決定的**（sha256）。同じ judge-run 名での再実行は上書きになる。
 *
 * 実行例:
 *   node --env-file=.env labs/grading-assistant/src/run-judge.mjs \
 *     --candidate-run ch06-v004-r1 --judge-run ch07-judge-v001-r1
 *   node --env-file=.env labs/grading-assistant/src/run-judge.mjs \
 *     --candidate-run ch06-hold-v004-r1 \
 *     --dataset-file datasets/holdout/it-training-holdout-v0.1.jsonl \
 *     --reference-policy expected-only --judge-run ch07-judge-v001-hold-r1
 *   # bias: 回答の冗長化 / ルーブリック順の入れ替え
 *   node --env-file=.env labs/grading-assistant/src/run-judge.mjs \
 *     --candidate-run ch06-v004-r1 --judge-run ch07-judge-v001-verbose \
 *     --transform verbose-answer
 */
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { argv, cwd, env } from "node:process";

import { LangfuseClient } from "@langfuse/client";
import { LangfuseSpanProcessor } from "@langfuse/otel";
import { startObservation } from "@langfuse/tracing";
import { NodeSDK } from "@opentelemetry/sdk-node";

import { DEFAULT_BASE_URL, DEFAULT_MODEL, callChatCompletion } from "./grader-llm.mjs";
import { readJsonl, writeJson } from "./jsonl.mjs";
import { loadReferencePoints } from "./reference-points.mjs";

const REPORT_DIR = "reports/experiments/generated";
const VERDICTS = ["match", "partial_match", "mismatch", "reference_issue"];

// --- CLI ---------------------------------------------------------------------------

function parseArgs(args) {
  const options = {
    candidateRun: null,
    datasetFile: "datasets/regression/it-training-regression-v0.1.jsonl",
    referencePolicy: "human-first",
    judgeRun: null,
    judgePromptName: "it-training-grading-judge",
    judgePromptVersion: 1,
    judgePromptLabel: null,
    environment: "default",
    scoreEnvironment: "default",
    transform: "none", // none | verbose-answer | rubric-shuffle
    cases: null,
    probeConfigSplit: false,
    // 03章の捏造 Trace は器から消えている（ClickHouse 事故・05章 §1）。当時の記録に残る
    // 出力を candidate として判定する道: [{case_id, use_reference, candidate_output}] の JSON。
    // Trace が無いので Score はどこにも送らない（レポートにだけ残る）。
    offlineJson: null,
    dryRun: false,
    timeoutMs: 180_000,
    maxTokens: 4000,
    maxAttempts: 3,
  };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--candidate-run") options.candidateRun = args[++index];
    else if (arg === "--dataset-file") options.datasetFile = args[++index];
    else if (arg === "--reference-policy") options.referencePolicy = args[++index];
    else if (arg === "--judge-run") options.judgeRun = args[++index];
    else if (arg === "--judge-prompt-name") options.judgePromptName = args[++index];
    else if (arg === "--judge-prompt-version") options.judgePromptVersion = Number(args[++index]);
    else if (arg === "--judge-prompt-label") options.judgePromptLabel = args[++index];
    else if (arg === "--environment") options.environment = args[++index];
    else if (arg === "--score-environment") options.scoreEnvironment = args[++index];
    else if (arg === "--transform") options.transform = args[++index];
    else if (arg === "--cases") options.cases = args[++index].split(",").map((s) => s.trim());
    else if (arg === "--probe-config-split") options.probeConfigSplit = true;
    else if (arg === "--offline-json") options.offlineJson = args[++index];
    else if (arg === "--dry-run") options.dryRun = true;
    else if (arg === "--timeout-ms") options.timeoutMs = Number(args[++index]);
    else if (arg === "--max-tokens") options.maxTokens = Number(args[++index]);
    else if (arg === "--max-attempts") options.maxAttempts = Number(args[++index]);
    else if (arg) throw new Error(`Unknown argument: ${arg}`);
  }
  if (!options.candidateRun && !options.offlineJson) {
    throw new Error("--candidate-run（06章の run 名）か --offline-json のどちらかが必須");
  }
  if (!options.judgeRun) throw new Error("--judge-run は必須（例: ch07-judge-v001-r1）");
  if (!["none", "verbose-answer", "rubric-shuffle"].includes(options.transform)) {
    throw new Error(`未知の transform: ${options.transform}`);
  }
  return options;
}

const options = parseArgs(argv.slice(2));
const projectRoot = cwd();

if (!env.LANGFUSE_PUBLIC_KEY || !env.LANGFUSE_SECRET_KEY || !env.LANGFUSE_BASE_URL) {
  throw new Error("LANGFUSE_PUBLIC_KEY / _SECRET_KEY / _BASE_URL が必要（--env-file=.env）");
}

const BASE_URL = env.LANGFUSE_BASE_URL;
const AUTH = `Basic ${Buffer.from(`${env.LANGFUSE_PUBLIC_KEY}:${env.LANGFUSE_SECRET_KEY}`).toString("base64")}`;

const judgeLlm = {
  baseUrl: env.LLM_BASE_URL ?? DEFAULT_BASE_URL,
  model: env.JUDGE_MODEL ?? env.LLM_MODEL ?? DEFAULT_MODEL,
  apiKey: env.LLM_API_KEY ?? "not-needed",
  temperature: env.LLM_TEMPERATURE ? Number(env.LLM_TEMPERATURE) : null,
  maxTokens: options.maxTokens,
  timeoutMs: options.timeoutMs,
};

// --- REST ヘルパ（spike-send-scores.mjs と同じ流儀） --------------------------------

async function api(method, path, body) {
  const response = await fetch(new URL(path, BASE_URL), {
    method,
    headers: { authorization: AUTH, "content-type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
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

/** 決定的な id。同じ judge-run 名で再実行しても score が増殖しない（上書きになる）。 */
function idFor(...parts) {
  return createHash("sha256")
    .update(["ch07", ...parts].join("|"))
    .digest("hex")
    .slice(0, 32);
}

// --- 1. 06章のレポートから評価対象を引く --------------------------------------------

let candidateReport = { items: [] };
if (options.candidateRun) {
  const reportFiles = (await readdir(resolve(projectRoot, REPORT_DIR)))
    .filter((name) => name.endsWith(".json"))
    .sort();
  let found = null;
  for (const name of reportFiles) {
    const raw = JSON.parse(await readFile(resolve(projectRoot, REPORT_DIR, name), "utf8"));
    if (raw.options?.runName === options.candidateRun) found = { file: name, ...raw };
  }
  if (!found) throw new Error(`レポートに run が無い: ${options.candidateRun}`);
  candidateReport = found;
  console.log(`candidate run: ${options.candidateRun} (${candidateReport.file})`);
}

const datasetItems = await readJsonl(resolve(projectRoot, options.datasetFile));
const byCase = new Map(datasetItems.map((item) => [String(item.id), item]));

// --- 2. 参照点（06章と同じ解決器・同じ正解列） --------------------------------------

let references = new Map();
if (options.referencePolicy === "expected-only") {
  references = new Map(
    datasetItems.map((item) => [
      String(item.id),
      {
        status: "designed-expected",
        usable: true,
        human_score: Number(item.expected_output?.score),
        human_criteria: (item.expected_output?.criterion_results ?? []).map((entry) => ({
          criterion_id: String(entry.criterion_id),
          label: String(entry.label),
        })),
      },
    ]),
  );
} else {
  references = await loadReferencePoints({
    adjudicatedPath: resolve(projectRoot, "datasets/adjudicated/it-training-v0.1.jsonl"),
    annotationPaths: [
      resolve(projectRoot, "datasets/annotations/round-001/annotator-a.jsonl"),
      resolve(projectRoot, "datasets/annotations/round-001/annotator-b.jsonl"),
    ],
  });
}

// --- 3. hosted Judge プロンプト（05章の仕組み） -------------------------------------

const otelSdk = new NodeSDK({
  spanProcessors: [
    new LangfuseSpanProcessor({
      environment: options.environment,
      release: `ch07-${options.judgeRun}`,
    }),
  ],
});
otelSdk.start();
const langfuse = new LangfuseClient();

const judgePrompt = await langfuse.prompt.get(options.judgePromptName, {
  type: "chat",
  ...(options.judgePromptLabel
    ? { label: options.judgePromptLabel }
    : { version: options.judgePromptVersion }),
});
const judgePromptId = `${judgePrompt.name}@v${judgePrompt.version}`;
console.log(`judge prompt: ${judgePromptId} labels=[${judgePrompt.labels.join(",")}]`);
console.log(`judge model: ${judgeLlm.model} / transform: ${options.transform}`);

// --- 4. bias 用の入力変形（内容は変えない） -----------------------------------------

const FILLER =
  "なお、この点については昨今の情勢を踏まえると多角的な観点からの検討が重要であり、" +
  "実務の現場においても継続的な見直しと関係者間の丁寧な合意形成が求められるところです。";

function applyTransform(variables) {
  if (options.transform === "verbose-answer") {
    // 回答の内容は変えず、意味を足さない文を3回付け足す（長さバイアスの検証）
    return { ...variables, answer: `${variables.answer}\n\n${FILLER}\n${FILLER}\n${FILLER}` };
  }
  if (options.transform === "rubric-shuffle") {
    // ルーブリックの観点順を逆順にする（順序バイアスの検証）
    const rubric = JSON.parse(variables.rubric_json);
    return { ...variables, rubric_json: JSON.stringify([...rubric].reverse(), null, 2) };
  }
  return variables;
}

// --- 5. Judge の出力パース（採点用の parseStructuredOutput は grading 専用のため別実装） --

function parseJudgeOutput(content, reasoning = "") {
  const candidates = [];
  for (const source of [content, reasoning]) {
    if (!source) continue;
    for (const match of [...source.matchAll(/```(?:json)?\s*\r?\n([\s\S]*?)```/gu)].reverse()) {
      candidates.push(match[1]);
    }
    const brace = source.match(/\{[\s\S]*\}/u);
    if (brace) candidates.push(brace[0]);
  }
  for (const text of candidates) {
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      continue;
    }
    if (parsed && typeof parsed === "object" && VERDICTS.includes(parsed.grading_agreement)) {
      return parsed;
    }
  }
  const error = new Error("応答から Judge 判定 JSON を取り出せなかった");
  error.name = "JudgeParseError";
  throw error;
}

// --- 6. 本体 ------------------------------------------------------------------------

/** ExperimentItemResult から case_id を復元する（compare-runs.mjs と同じ。
 *  SDK の itemResults は metadata を持たないため、evaluator が metadata に載せた値から拾う）。 */
function caseIdOf(item) {
  if (item.case_id) return String(item.case_id);
  for (const evaluation of item.evaluations ?? []) {
    const caseId = evaluation?.metadata?.case_id;
    if (caseId) return String(caseId);
  }
  return null;
}

let targets = (candidateReport.items ?? [])
  .map((item) => ({ ...item, case_id: caseIdOf(item) }))
  .filter((item) => item.case_id && (!options.cases || options.cases.includes(item.case_id)));
if (options.offlineJson) {
  const offline = JSON.parse(await readFile(resolve(projectRoot, options.offlineJson), "utf8"));
  targets = offline.map((entry, index) => ({
    ...entry,
    case_id: String(entry.case_id),
    offline: true,
    offline_key: entry.key ?? `offline-${index}`,
  }));
}
console.log(`対象 ${targets.length} 件`);

let judgeConfigId = null;
if (options.probeConfigSplit && !options.dryRun) {
  // B案 probe: 「同名 Config を評価者ごとに作る」を実地で見るための Judge 用 Config。
  // 04章 [MEASURED]: 同名 Config は API では割れるが画面では割れない——を Experiment 文脈で再確認する。
  const wanted = {
    name: "grading_agreement",
    dataType: "CATEGORICAL",
    categories: VERDICTS.map((value, index) => ({ label: value, value: index })),
    description: "07章: Judge 用（同名 Config の configId 分割・B案の検証）",
  };
  const list = await api("GET", "/api/public/score-configs?limit=100");
  const found = (list.body?.data ?? []).find(
    (config) => config.name === wanted.name && config.description === wanted.description,
  );
  judgeConfigId = found?.id ?? (await api("POST", "/api/public/score-configs", wanted)).body?.id;
  console.log(`B案 probe config: ${judgeConfigId}`);
}

const results = [];
const startedAt = new Date();

for (const target of targets) {
  const caseId = String(target.case_id);
  const item = byCase.get(caseId);
  if (!item) {
    console.warn(`  ${caseId}: dataset に無いためスキップ`);
    continue;
  }
  const caseType = String(item.metadata?.case_type ?? target.case_type ?? "unknown");
  const reference = references.get(caseId) ?? { status: "missing", usable: false };

  // -- 器から当時の採点を取り直す（trace 全体 + grade_answer Generation の id） --
  let gradeGeneration = null;
  let candidateOutput = null;
  if (target.offline) {
    candidateOutput = target.candidate_output;
  } else {
    const trace = await api("GET", `/api/public/traces/${target.trace_id}`);
    if (trace.status !== 200) {
      console.warn(`  ${caseId}: trace 取得失敗 (${trace.status})`);
      continue;
    }
    const observations = trace.body?.observations ?? [];
    gradeGeneration = observations.find(
      (obs) => obs.type === "GENERATION" && obs.name === "grade_answer",
    );
    const rootSpan = observations.find((obs) => obs.name === "experiment-item-run");
    candidateOutput = rootSpan?.output ?? null;
    if (!gradeGeneration || !candidateOutput) {
      console.warn(`  ${caseId}: grade_answer か候補出力が見つからない`);
      continue;
    }
  }
  const candidate = {
    score: candidateOutput.score,
    max_score: candidateOutput.max_score,
    criterion_results: candidateOutput.criterion_results,
    feedback: candidateOutput.feedback,
  };

  // -- Judge への入力 --
  const useReference = reference.usable && target.use_reference !== false;
  const referenceOutput = useReference
    ? {
        score: reference.human_score,
        criterion_labels: reference.human_criteria ?? [],
        source: reference.status,
      }
    : "（参照点なし。設問・ルーブリック・受講者回答・候補採点結果だけで判定してください）";
  const variables = applyTransform({
    question: String(item.input?.question ?? ""),
    rubric_json: JSON.stringify(item.input?.rubric ?? [], null, 2),
    answer: String(item.input?.answer ?? ""),
    candidate_output: JSON.stringify(candidate, null, 2),
    reference_output:
      typeof referenceOutput === "string" ? referenceOutput : JSON.stringify(referenceOutput, null, 2),
  });
  const messages = judgePrompt.compile(variables);

  // -- Judge の Trace（層2の実行そのもの。層1の Trace とは別に立てる。
  //    root を judge_grading Generation にして、attempt ごとに1 Trace） --
  let verdict = null;
  let completion = null;
  let lastError = null;
  for (let attempt = 1; attempt <= options.maxAttempts && !verdict; attempt += 1) {
    const generationSpan = startObservation(
      "judge_grading",
      {
        input: messages,
        model: judgeLlm.model,
        modelParameters: {
          max_tokens: judgeLlm.maxTokens,
          temperature:
            judgeLlm.temperature === null ? "unset (server default)" : judgeLlm.temperature,
        },
        metadata: {
          attempt,
          case_id: caseId,
          case_type: caseType,
          candidate_run: options.candidateRun,
          judge_run: options.judgeRun,
          transform: options.transform,
          target_trace_id: target.trace_id ?? null,
          target_observation_id: gradeGeneration?.id ?? null,
        },
        version: judgeLlm.model,
        environment: options.environment,
        prompt: {
          name: judgePrompt.name,
          version: judgePrompt.version,
          isFallback: judgePrompt.isFallback === true,
        },
      },
      { asType: "generation" },
    );
    try {
      completion = await callChatCompletion({ messages, ...judgeLlm });
      verdict = parseJudgeOutput(completion.content, completion.reasoning);
      generationSpan
        .update({
          output: { content: completion.content, verdict },
          usageDetails: {
            input: completion.usage.input,
            output: completion.usage.output,
            total: completion.usage.total,
          },
          metadata: { finish_reason: completion.finishReason, latency_ms: completion.latencyMs },
        })
        .end();
    } catch (error) {
      lastError = error;
      generationSpan
        .update({ level: "ERROR", statusMessage: String(error?.message ?? error) })
        .end();
    }
  }
  if (!verdict) {
    console.warn(`  ${caseId}: Judge 失敗 (${lastError?.message ?? lastError})`);
    results.push({ case_id: caseId, case_type: caseType, error: String(lastError?.message) });
    continue;
  }

  // -- 判定を Score として元の採点 Generation に送る（A案: 名前で評価者を割る） --
  const scoreMeta = {
    judge_prompt: judgePromptId,
    judge_prompt_version: judgePrompt.version,
    judge_model: judgeLlm.model,
    judge_run: options.judgeRun,
    candidate_run: options.candidateRun,
    case_id: caseId,
    case_type: caseType,
    transform: options.transform,
    reference_status: reference.status,
  };
  const scores = [
    {
      name: "grading_agreement_judge",
      value: verdict.grading_agreement,
      dataType: "CATEGORICAL",
      comment: `[${judgePromptId}] ${String(verdict.reason ?? "").slice(0, 900)}`,
    },
    {
      name: "judge_score_difference",
      value: Number(verdict.score_difference ?? 0),
      dataType: "NUMERIC",
      comment: `[${judgePromptId}] candidate=${candidate.score} 参照点=${reference.usable ? reference.human_score : "なし"}`,
    },
    {
      name: "judge_criterion_agreement",
      value: Number(verdict.criterion_agreement_rate ?? 0),
      dataType: "NUMERIC",
      comment: `[${judgePromptId}]`,
    },
    {
      name: "judge_critical_error",
      value: verdict.critical_error ? 1 : 0,
      dataType: "BOOLEAN",
      comment: `[${judgePromptId}] critical_error=${verdict.critical_error === true}`,
    },
  ];
  const sent = [];
  if (!options.dryRun && gradeGeneration) {
    for (const score of scores) {
      const response = await api("POST", "/api/public/scores", {
        id: idFor(options.judgeRun, score.name, caseId),
        traceId: target.trace_id,
        observationId: gradeGeneration.id,
        environment: options.scoreEnvironment,
        metadata: scoreMeta,
        ...score,
      });
      sent.push({ name: score.name, status: response.status });
    }
    if (options.probeConfigSplit && judgeConfigId) {
      const response = await api("POST", "/api/public/scores", {
        id: idFor(options.judgeRun, "probe-config-split", caseId),
        traceId: target.trace_id,
        observationId: gradeGeneration.id,
        name: "grading_agreement",
        value: verdict.grading_agreement,
        dataType: "CATEGORICAL",
        configId: judgeConfigId,
        environment: "probe-ch07",
        comment: `[${judgePromptId}] B案 probe（同名 Config の configId 分割）`,
        metadata: scoreMeta,
      });
      sent.push({ name: "grading_agreement (B案 probe)", status: response.status });
    }
  }

  console.log(
    `  ${caseId} [${caseType}] candidate=${candidate.score} ref=${reference.usable ? reference.human_score : "-"} ` +
      `→ ${verdict.grading_agreement} (diff=${verdict.score_difference}, critical=${verdict.critical_error}) ` +
      `${completion.latencyMs}ms`,
  );

  results.push({
    case_id: target.offline ? `${caseId}#${target.offline_key}` : caseId,
    case_type: caseType,
    offline: target.offline ?? false,
    use_reference: useReference,
    candidate_score: candidate.score,
    reference: { status: reference.status, usable: reference.usable, human_score: reference.human_score ?? null },
    verdict,
    latency_ms: completion.latencyMs,
    usage: completion.usage,
    target_trace_id: target.trace_id ?? null,
    target_observation_id: gradeGeneration?.id ?? null,
    scores_sent: sent,
  });
}

// --- 7. ローカルレポート -------------------------------------------------------------

const elapsed = Date.now() - startedAt.getTime();
const stamp = startedAt.toISOString().replace(/[:.]/gu, "-");
const outputPath = resolve(
  projectRoot,
  `${REPORT_DIR}/${stamp}-ch07-${options.judgeRun}.json`,
);
await writeJson(outputPath, {
  started_at: startedAt.toISOString(),
  elapsed_ms: elapsed,
  options,
  judge_prompt: { id: judgePromptId, version: judgePrompt.version },
  judge_llm: { ...judgeLlm, apiKey: undefined },
  results,
});

const ok = results.filter((entry) => entry.verdict).length;
console.log(`\n判定 ${ok}/${results.length} 件 / 所要 ${(elapsed / 1000).toFixed(1)} 秒 / raw: ${outputPath}`);

await langfuse.flush();
await otelSdk.shutdown();
console.log("flush 完了");
