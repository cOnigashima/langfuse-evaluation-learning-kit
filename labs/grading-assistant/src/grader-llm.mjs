/**
 * 第3世代の採点器（LLM 採点）。03章 A-2 の本実装。
 *
 * 第1世代 `grader.mjs`（キーワード辞書）・第2世代 `grader-composite.mjs`（語彙類似度）
 * と同じ出力形（score / max_score / criterion_results / feedback）を返すので、
 * `metrics.mjs` の評価関数をそのまま共有できる。
 *
 * 接続先は OpenAI 互換の Chat Completions API。既定は LM Studio のローカルサーバで、
 * `LLM_BASE_URL` を差し替えれば商用 API へもコード変更なしで向けられる。
 *
 * 採点の4工程を関数として分けてあるのは、03章の Trace 設計が
 * build-prompt / grade_answer / parse-structured-output / validate-business-rules の
 * 4 Observation を要求するため。呼び出し側（run-llm-experiment.mjs）が
 * この4つをそのまま Span / Generation に対応させる。
 */

export const DEFAULT_BASE_URL = "http://127.0.0.1:1234/v1";
export const DEFAULT_MODEL = "google/gemma-4-26b-a4b-qat";

/** @param {unknown} value */
function asObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value : null;
}

// --- 1. プロンプトの読み込み（prompts/ のローカル正本が入力） ------------------------

/**
 * `prompts/grading/` 配下の版ファイル（`vNNN.md`）を frontmatter・System・User に分解する。
 *
 * 本文中に ```json フェンスが現れるため、セクション見出し行だけを区切りに使う。
 *
 * @param {string} text
 * @param {string} path
 */
export function parsePromptFile(text, path = "<inline>") {
  const frontmatterMatch = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/u.exec(text);
  if (!frontmatterMatch) throw new Error(`${path}: frontmatter が見つからない`);

  /** @type {Record<string, string>} */
  const meta = {};
  for (const line of frontmatterMatch[1].split(/\r?\n/u)) {
    const entry = /^([a-z_]+):\s*(.*)$/u.exec(line.trim());
    if (entry) meta[entry[1]] = entry[2];
  }

  const body = text.slice(frontmatterMatch[0].length);
  const lines = body.split(/\r?\n/u);
  /** @type {Record<string, string[]>} */
  const sections = {};
  let current = null;
  for (const line of lines) {
    const heading = /^#\s+(System|User)\s*$/u.exec(line);
    if (heading) {
      current = heading[1].toLowerCase();
      sections[current] = [];
      continue;
    }
    if (current) sections[current].push(line);
  }
  if (!sections.system || !sections.user) {
    throw new Error(`${path}: '# System' と '# User' の両方が必要`);
  }

  return {
    id: meta.id ?? path,
    path,
    meta,
    system: sections.system.join("\n").trim(),
    user: sections.user.join("\n").trim(),
  };
}

/** @param {string} path */
export async function loadGradingPrompt(path) {
  const { readFile } = await import("node:fs/promises");
  return parsePromptFile(await readFile(path, "utf8"), path);
}

// --- 2. build-prompt --------------------------------------------------------------

/**
 * データセット1件をプロンプト変数へ流し込み、chat messages を組み立てる。
 *
 * @param {{prompt: ReturnType<typeof parsePromptFile>, item: unknown}} params
 */
export function buildPromptMessages({ prompt, item }) {
  const root = asObject(item);
  const input = asObject(root?.input);
  if (!input) throw new TypeError("item.input must be an object");

  const variables = {
    question: String(input.question ?? ""),
    rubric_json: JSON.stringify(input.rubric ?? [], null, 2),
    answer: String(input.answer ?? ""),
  };

  /** @param {string} template */
  const render = (template) =>
    template.replace(/\{\{(\w+)\}\}/gu, (whole, name) =>
      Object.hasOwn(variables, name) ? variables[name] : whole,
    );

  return {
    messages: [
      { role: "system", content: render(prompt.system) },
      { role: "user", content: render(prompt.user) },
    ],
    variables,
    promptId: prompt.id,
    promptPath: prompt.path,
  };
}

// --- 3. grade_answer（LLM 呼び出し） ------------------------------------------------

/**
 * OpenAI 互換 `/chat/completions` を1回叩く。
 *
 * temperature は既定では**送らない**。モデル／サーバ既定のまま測るという 03 の実測条件
 * （cc_prompts/2026-07-26-ch03-llm-grading-a2.md）に合わせている。
 *
 * @param {{
 *   messages: Array<{role: string, content: string}>,
 *   model?: string, baseUrl?: string, apiKey?: string,
 *   temperature?: number|null, maxTokens?: number, timeoutMs?: number,
 * }} params
 */
export async function callChatCompletion({
  messages,
  model = DEFAULT_MODEL,
  baseUrl = DEFAULT_BASE_URL,
  apiKey = "not-needed",
  temperature = null,
  maxTokens = 2000,
  timeoutMs = 120_000,
}) {
  /** @type {Record<string, unknown>} */
  const requestBody = { model, messages, max_tokens: maxTokens };
  if (typeof temperature === "number") requestBody.temperature = temperature;

  const url = new URL("chat/completions", baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`);
  const startedAt = Date.now();
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(requestBody),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await response.text();
  const latencyMs = Date.now() - startedAt;

  if (!response.ok) {
    const error = new Error(`chat/completions ${response.status}: ${text.slice(0, 400)}`);
    error.name = "LlmHttpError";
    throw error;
  }

  const raw = JSON.parse(text);
  const message = raw?.choices?.[0]?.message ?? {};
  return {
    content: typeof message.content === "string" ? message.content : "",
    reasoning: typeof message.reasoning_content === "string" ? message.reasoning_content : "",
    finishReason: raw?.choices?.[0]?.finish_reason ?? null,
    usage: {
      input: Number(raw?.usage?.prompt_tokens ?? 0),
      output: Number(raw?.usage?.completion_tokens ?? 0),
      total: Number(raw?.usage?.total_tokens ?? 0),
      reasoning: Number(raw?.usage?.completion_tokens_details?.reasoning_tokens ?? 0),
    },
    latencyMs,
    requestBody,
    raw,
  };
}

// --- 4. parse-structured-output ----------------------------------------------------

/**
 * 応答テキストから採点結果 JSON を取り出す。
 *
 * `response_format: json_schema`（文法制約デコード）は使わない。gemma-4 のような
 * 思考を先に出すモデルでは、JSON 文法を最初から強制すると思考の置き場が無くなり
 * 出力が壊れる（2026-07-26 実測。criterion_results が空配列になり feedback に
 * 反復が混入した）。かわりにプロンプトで JSON を指示し、ここで頑健に抜き出す。
 *
 * @param {string} content
 * @param {string} reasoning
 */
export function parseStructuredOutput(content, reasoning = "") {
  /** @type {Array<{text: string, strategy: string}>} */
  const candidates = [];

  // 優先順位は「最終回答 > 思考の下書き」。reasoning_content には採点結果の途中案が
  // そのまま JSON で書かれていることがあり、そちらを拾うと**モデルが自分で棄却した案**を
  // 採点結果として記録してしまう。content を必ず先に見る。
  // 同一ソース内では、後ろに現れたものほど最終形なので末尾から見る。
  for (const [source, label] of [
    [content, "content"],
    [reasoning, "reasoning"],
  ]) {
    if (!source) continue;
    const fences = [...source.matchAll(/```(?:json)?\s*\r?\n([\s\S]*?)```/gu)].map(
      (match) => match[1],
    );
    for (const text of fences.reverse()) {
      candidates.push({ text, strategy: `${label}:fence` });
    }
    // フェンス無しで素の JSON を返す場合に備え、括弧の対応で切り出す。
    for (const text of extractBalancedObjects(source).reverse()) {
      candidates.push({ text, strategy: `${label}:braces` });
    }
  }

  for (const candidate of candidates) {
    let parsed;
    try {
      parsed = JSON.parse(candidate.text);
    } catch {
      continue;
    }
    const value = asObject(parsed);
    if (!value) continue;
    if (!("score" in value) || !Array.isArray(value.criterion_results)) continue;
    return { parsed: value, strategy: candidate.strategy };
  }

  const error = new Error("応答から採点結果 JSON を取り出せなかった");
  error.name = "GradingParseError";
  throw error;
}

/** @param {string} text */
function extractBalancedObjects(text) {
  /** @type {string[]} */
  const found = [];
  for (let start = 0; start < text.length; start += 1) {
    if (text[start] !== "{") continue;
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let index = start; index < text.length; index += 1) {
      const character = text[index];
      if (inString) {
        if (escaped) escaped = false;
        else if (character === "\\") escaped = true;
        else if (character === '"') inString = false;
        continue;
      }
      if (character === '"') inString = true;
      else if (character === "{") depth += 1;
      else if (character === "}") {
        depth -= 1;
        if (depth === 0) {
          found.push(text.slice(start, index + 1));
          start = index;
          break;
        }
      }
    }
  }
  return found;
}

// --- 5. validate-business-rules ----------------------------------------------------

/**
 * ルーブリック側の業務ルールに照らして採点結果を検査する。
 *
 * **違反を見つけても直さない。** LLM が返したままの点数を教材として残し、
 * 違反の内訳だけを別に持つ（`isValidGradingOutput` が false になること自体が
 * 03・04 章の観察対象）。
 *
 * @param {unknown} parsed
 * @param {unknown} item
 */
export function validateBusinessRules(parsed, item) {
  const value = asObject(parsed) ?? {};
  const input = asObject(asObject(item)?.input) ?? {};
  const rubric = Array.isArray(input.rubric) ? input.rubric : [];
  const maxScore = Number(input.max_score ?? 0);

  const criterionResults = (
    Array.isArray(value.criterion_results) ? value.criterion_results : []
  ).map((raw) => {
    const criterion = asObject(raw) ?? {};
    return {
      criterion_id: String(criterion.criterion_id ?? "unknown"),
      label: String(criterion.label ?? "not_met"),
      awarded_points: Number(criterion.awarded_points ?? 0),
      rationale: String(criterion.rationale ?? ""),
    };
  });

  /** @type {string[]} */
  const violations = [];
  const score = Number(value.score);
  if (!Number.isFinite(score)) violations.push("score が数値でない");
  if (Number.isFinite(score) && (score < 0 || score > maxScore)) {
    violations.push(`score が 0..${maxScore} の範囲外: ${score}`);
  }

  const reportedMax = Number(value.max_score);
  if (Number.isFinite(reportedMax) && reportedMax !== maxScore) {
    violations.push(`max_score が設問と不一致: ${reportedMax} != ${maxScore}`);
  }

  const pointSum = criterionResults.reduce((sum, result) => sum + result.awarded_points, 0);
  if (Number.isFinite(score) && Math.abs(pointSum - score) >= 1e-9) {
    violations.push(`awarded_points の合計が score と不一致: ${pointSum} != ${score}`);
  }

  const rubricIds = rubric.map((raw) => String(asObject(raw)?.id ?? "unknown"));
  const returnedIds = criterionResults.map((result) => result.criterion_id);
  for (const id of rubricIds) {
    if (!returnedIds.includes(id)) violations.push(`観点が欠落: ${id}`);
  }
  for (const id of returnedIds) {
    if (!rubricIds.includes(id)) violations.push(`ルーブリックに無い観点: ${id}`);
  }
  for (const result of criterionResults) {
    if (!["met", "partial", "not_met"].includes(result.label)) {
      violations.push(`未知の label: ${result.criterion_id}=${result.label}`);
    }
    const points = Number(
      asObject(rubric.find((raw) => asObject(raw)?.id === result.criterion_id))?.points ?? 0,
    );
    if (result.awarded_points > points) {
      violations.push(`配点超過: ${result.criterion_id} ${result.awarded_points} > ${points}`);
    }
  }

  return {
    output: {
      score,
      max_score: maxScore,
      criterion_results: criterionResults,
      feedback: String(value.feedback ?? ""),
    },
    violations,
  };
}

// --- まとめ（Trace を張らない素の呼び出し口） ----------------------------------------

/**
 * 1件を採点する。Langfuse へは何も送らない（送信側は run-llm-experiment.mjs の担当）。
 *
 * @param {{
 *   item: unknown, prompt: ReturnType<typeof parsePromptFile>,
 *   model?: string, baseUrl?: string, apiKey?: string,
 *   temperature?: number|null, maxTokens?: number, timeoutMs?: number, maxAttempts?: number,
 * }} params
 */
export async function gradeWithLlm({ item, prompt, maxAttempts = 3, ...llmOptions }) {
  const built = buildPromptMessages({ prompt, item });
  /** @type {Array<Record<string, unknown>>} */
  const attempts = [];

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const completion = await callChatCompletion({ messages: built.messages, ...llmOptions });
    try {
      const { parsed, strategy } = parseStructuredOutput(completion.content, completion.reasoning);
      const validated = validateBusinessRules(parsed, item);
      attempts.push({ attempt, ok: true, strategy, usage: completion.usage });
      return {
        ...validated.output,
        model: llmOptions.model ?? DEFAULT_MODEL,
        violations: validated.violations,
        parse_strategy: strategy,
        attempts,
        completion,
        built,
        raw_parsed: parsed,
      };
    } catch (error) {
      attempts.push({
        attempt,
        ok: false,
        error: error instanceof Error ? error.message : String(error),
        usage: completion.usage,
      });
      if (attempt === maxAttempts) {
        const failure = new Error(`採点結果のパースに ${maxAttempts} 回失敗した`);
        failure.name = "GradingParseError";
        failure.attempts = attempts;
        failure.lastCompletion = completion;
        throw failure;
      }
    }
  }

  throw new Error("unreachable");
}
