/**
 * 07章: Judge の入出力の共通部。
 *
 * run-judge.mjs（06章の run 出力へ後から Judge を当てる）と
 * run-dataset-experiment.mjs の --with-judge（Experiment の evaluator として差す）の
 * 両方から使う。プロンプトの変数構成と出力の取り出し方が2箇所でズレると、
 * 「同じ Judge を差した」と言えなくなるため、ここに1本化する。
 */

export const JUDGE_VERDICTS = ["match", "partial_match", "mismatch", "reference_issue"];

/**
 * Judge プロンプト（judge-v001: question / rubric_json / answer / candidate_output /
 * reference_output）の変数を組み立てる。
 *
 * @param {object} params
 * @param {any} params.input        dataset item の input（question / rubric / answer）
 * @param {any} params.candidate    層1の採点結果（score / criterion_results / feedback）
 * @param {any} params.reference    参照点（{score, criterion_labels, source} か null）
 */
export function buildJudgeVariables({ input, candidate, reference }) {
  return {
    question: String(input?.question ?? ""),
    rubric_json: JSON.stringify(input?.rubric ?? [], null, 2),
    answer: String(input?.answer ?? ""),
    candidate_output: JSON.stringify(
      {
        score: candidate?.score,
        max_score: candidate?.max_score,
        criterion_results: candidate?.criterion_results,
        feedback: candidate?.feedback,
      },
      null,
      2,
    ),
    reference_output: reference
      ? JSON.stringify(reference, null, 2)
      : "（参照点なし。設問・ルーブリック・受講者回答・候補採点結果だけで判定してください）",
  };
}

/**
 * Judge の応答から判定 JSON を取り出す。
 * 採点用の parseStructuredOutput は grading 専用（score + criterion_results を要求）のため別実装。
 * 方針は同じ: content を先に、フェンスを先に、後ろに現れたものほど最終形。
 */
export function parseJudgeOutput(content, reasoning = "") {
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
    if (parsed && typeof parsed === "object" && JUDGE_VERDICTS.includes(parsed.grading_agreement)) {
      return parsed;
    }
  }
  const error = new Error("応答から Judge 判定 JSON を取り出せなかった");
  error.name = "JudgeParseError";
  throw error;
}
