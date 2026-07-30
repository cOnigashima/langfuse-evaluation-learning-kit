/**
 * A deliberately weak baseline. It is useful because its failures are easy to
 * explain and become test cases for later prompt/model experiments.
 */

/** @param {unknown} value */
function asObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value : null;
}

/** @param {string} text */
export function normalizeText(text) {
  return text.normalize("NFKC").toLocaleLowerCase("ja-JP").replace(/\s+/gu, " ").trim();
}

/**
 * @param {unknown} item
 * @returns {{score:number,max_score:number,criterion_results:Array<{criterion_id:string,label:"met"|"not_met",awarded_points:number,rationale:string,matched_keywords:string[]}>,feedback:string,model:string}}
 */
export function gradeWithKeywordBaseline(item) {
  const root = asObject(item);
  const input = asObject(root?.input);
  if (!input) throw new TypeError("item.input must be an object");

  const answer = typeof input.answer === "string" ? input.answer : "";
  const normalizedAnswer = normalizeText(answer);
  const rubric = Array.isArray(input.rubric) ? input.rubric : [];
  const maxScore = Number(input.max_score ?? 0);

  const criterionResults = rubric.map((rawCriterion) => {
    const criterion = asObject(rawCriterion) ?? {};
    const id = String(criterion.id ?? "unknown");
    const points = Number(criterion.points ?? 0);
    const keywords = Array.isArray(criterion.keywords)
      ? criterion.keywords.filter((value) => typeof value === "string")
      : [];
    const matchedKeywords = keywords.filter((keyword) =>
      normalizedAnswer.includes(normalizeText(keyword)),
    );
    const met = matchedKeywords.length > 0;

    return {
      criterion_id: id,
      label: /** @type {"met"|"not_met"} */ (met ? "met" : "not_met"),
      awarded_points: met ? points : 0,
      rationale: met
        ? `キーワードを検出: ${matchedKeywords.join("、")}`
        : "登録キーワードを検出できなかった",
      matched_keywords: matchedKeywords,
    };
  });

  const rawScore = criterionResults.reduce((sum, result) => sum + result.awarded_points, 0);
  const score = Math.max(0, Math.min(maxScore, rawScore));
  const missing = criterionResults
    .filter((result) => result.label !== "met")
    .map((result) => result.criterion_id);

  return {
    score,
    max_score: maxScore,
    criterion_results: criterionResults,
    feedback:
      answer.trim().length === 0
        ? "回答が空です。"
        : missing.length === 0
          ? "登録キーワード上はすべての観点を含んでいます。内容の正しさは確認していません。"
          : `次の観点を補ってください: ${missing.join("、")}`,
    model: "keyword-baseline-v0.1",
  };
}

/**
 * `isValidGradingOutput` の範囲チェック部分。
 * score / max_score が有限の数値で、0 以上 max_score 以下に収まっているか。
 *
 * @param {unknown} output
 * @returns {boolean}
 */
export function isScoreInRange(output) {
  const value = asObject(output);
  if (!value) return false;
  if (!Number.isFinite(value.score) || !Number.isFinite(value.max_score)) return false;
  return value.score >= 0 && value.score <= value.max_score;
}

/**
 * `isValidGradingOutput` の配点合計の整合部分。
 * criterion_results が配列で、awarded_points の合計が score と一致するか。
 *
 * @param {unknown} output
 * @returns {boolean}
 */
export function hasConsistentPointTotal(output) {
  const value = asObject(output);
  if (!value) return false;
  if (!Number.isFinite(value.score)) return false;
  if (!Array.isArray(value.criterion_results)) return false;

  const sum = value.criterion_results.reduce((total, raw) => {
    const criterion = asObject(raw);
    return total + Number(criterion?.awarded_points ?? Number.NaN);
  }, 0);

  return Number.isFinite(sum) && Math.abs(sum - Number(value.score)) < 1e-9;
}

/**
 * @param {unknown} output
 * @returns {boolean}
 */
export function isValidGradingOutput(output) {
  return isScoreInRange(output) && hasConsistentPointTotal(output);
}
