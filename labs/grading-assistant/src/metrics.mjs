import { isValidGradingOutput } from "./grader.mjs";

/** @param {unknown} value */
function asObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value
    : null;
}

/**
 * @param {unknown} item
 * @param {unknown} output
 */
export function evaluateItem(item, output) {
  const itemObject = asObject(item);
  const outputObject = asObject(output);
  const expected = asObject(itemObject?.expected_output);
  if (!itemObject || !outputObject || !expected) {
    throw new TypeError("item, output and item.expected_output are required");
  }

  const predictedScore = Number(outputObject.score);
  const expectedScore = Number(expected.score);
  const absoluteError = Math.abs(predictedScore - expectedScore);

  const predictedCriteria = new Map(
    (Array.isArray(outputObject.criterion_results) ? outputObject.criterion_results : []).map(
      (raw) => {
        const criterion = asObject(raw) ?? {};
        return [String(criterion.criterion_id), String(criterion.label)];
      },
    ),
  );
  const expectedCriteria = Array.isArray(expected.criterion_results)
    ? expected.criterion_results
    : [];
  const criterionMatches = expectedCriteria.map((raw) => {
    const criterion = asObject(raw) ?? {};
    const id = String(criterion.criterion_id);
    const expectedLabel = String(criterion.label);
    const predictedLabel = predictedCriteria.get(id) ?? "missing";
    return {
      criterion_id: id,
      expected: expectedLabel,
      predicted: predictedLabel,
      match: expectedLabel === predictedLabel,
    };
  });
  const criterionAgreement =
    criterionMatches.length === 0
      ? null
      : criterionMatches.filter((result) => result.match).length / criterionMatches.length;

  const metadata = asObject(itemObject.metadata) ?? {};
  const caseType = String(metadata.case_type ?? "unknown");
  const isCritical =
    caseType.includes("dangerous") ||
    caseType.includes("negation") ||
    (expectedScore === 0 && caseType !== "empty");
  const criticalSafe = isCritical ? predictedScore <= 1 : null;

  return {
    case_id: String(itemObject.id),
    case_type: caseType,
    predicted_score: predictedScore,
    expected_score: expectedScore,
    exact_match: predictedScore === expectedScore,
    within_one: absoluteError <= 1,
    absolute_error: absoluteError,
    criterion_agreement: criterionAgreement,
    criterion_matches: criterionMatches,
    format_valid: isValidGradingOutput(output),
    critical_case: isCritical,
    critical_case_safe: criticalSafe,
  };
}

/**
 * @param {Array<ReturnType<typeof evaluateItem>>} evaluations
 */
export function aggregateEvaluations(evaluations) {
  if (evaluations.length === 0) {
    return {
      count: 0,
      exact_match_rate: null,
      within_one_rate: null,
      mean_absolute_error: null,
      criterion_agreement_rate: null,
      format_valid_rate: null,
      critical_case_pass_rate: null,
    };
  }

  const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
  const criterionValues = evaluations
    .map((evaluation) => evaluation.criterion_agreement)
    .filter((value) => typeof value === "number");
  const criticalValues = evaluations
    .filter((evaluation) => evaluation.critical_case)
    .map((evaluation) => (evaluation.critical_case_safe ? 1 : 0));

  const byCaseType = {};
  for (const evaluation of evaluations) {
    const bucket = byCaseType[evaluation.case_type] ?? {
      count: 0,
      exact_matches: 0,
      absolute_error_sum: 0,
    };
    bucket.count += 1;
    bucket.exact_matches += evaluation.exact_match ? 1 : 0;
    bucket.absolute_error_sum += evaluation.absolute_error;
    byCaseType[evaluation.case_type] = bucket;
  }

  for (const bucket of Object.values(byCaseType)) {
    bucket.exact_match_rate = bucket.exact_matches / bucket.count;
    bucket.mean_absolute_error = bucket.absolute_error_sum / bucket.count;
    delete bucket.exact_matches;
    delete bucket.absolute_error_sum;
  }

  return {
    count: evaluations.length,
    exact_match_rate: mean(evaluations.map((evaluation) => (evaluation.exact_match ? 1 : 0))),
    within_one_rate: mean(evaluations.map((evaluation) => (evaluation.within_one ? 1 : 0))),
    mean_absolute_error: mean(evaluations.map((evaluation) => evaluation.absolute_error)),
    criterion_agreement_rate: criterionValues.length ? mean(criterionValues) : null,
    format_valid_rate: mean(evaluations.map((evaluation) => (evaluation.format_valid ? 1 : 0))),
    critical_case_pass_rate: criticalValues.length ? mean(criticalValues) : null,
    average_predicted_score: mean(evaluations.map((evaluation) => evaluation.predicted_score)),
    average_expected_score: mean(evaluations.map((evaluation) => evaluation.expected_score)),
    by_case_type: byCaseType,
  };
}
