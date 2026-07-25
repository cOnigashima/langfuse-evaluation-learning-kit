/**
 * 第2世代 baseline: 第1世代のキーワード判定に語彙類似度を「足した」採点器。
 *
 * 物語上の位置づけ（ADR-0006）: 数年前に社内の誰かが「もう少しマシに」と改良した版。
 * ただし現実のレガシー改良がそうであるように、**古い仕組みは消していない**。
 * 何が壊れるか分からないので消せなかった。だから判定は OR になる。
 *
 *   met = (第1世代のキーワード判定が met) OR (語彙類似度 >= 閾値)
 *
 * この構造は、偽陽性が残る理由を「たまたま類似度も高かった」という偶然ではなく、
 * 「古い判定を消していない」という設計そのものへ変える。
 *
 * 第1世代（`gradeWithKeywordBaseline`）は改変も再実装もせず、そのまま呼ぶ。
 * キーワード判定のルールが2箇所に散らばると、どちらが正なのか誰にも分からなくなる。
 *
 * ## 閾値の既定値について
 *
 * `COMPOSITE_BASELINE_DEFAULTS.threshold` はコード内で恣意的に選んだ値ではなく、
 * `src/lexical-threshold.mjs` の手順で adjudicated 12件から探索した結果である。
 * 探索は `npm run lab:baseline-v2 -- --sweep` で誰でも再現できる。
 * 「12件に最も当たる値へ合わせた」という素性ごと README と runs/ に記録している。
 */

import { gradeWithKeywordBaseline } from "./grader.mjs";
import { lexicalSimilarity } from "./lexical-similarity.mjs";

/** @param {unknown} value */
function asObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value : null;
}

/**
 * 既定の設定。呼び出し側から上書きできるよう、閾値はハードコードせず外へ出す。
 *
 * - `threshold`: 2026-07-25 に OR 複合の状態で `--sweep` を再実行して選び直した値。
 *   置き換え版と同じ 0.025 が選ばれた（最良区間 0.01–0.04 の中点）。
 *   手順と結果は `my_learning_notes/runs/2026-07-25-baseline-v2-or.md` を参照。
 * - `weighting`: "tf" と "tf-idf" を比較して "tf" を採った。
 * - `ngramSize`: 日本語に分かち書きがないため文字 bi-gram を使う。
 */
export const COMPOSITE_BASELINE_DEFAULTS = Object.freeze({
  ngramSize: 2,
  weighting: /** @type {"tf"|"tf-idf"} */ ("tf"),
  threshold: 0.025,
  idf: /** @type {Map<string,number>|null} */ (null),
});

/**
 * どの機構が met を出したかを表すラベル。
 * 読者が「なぜこの点になったか」を1行で追えるようにするためのフィールドで、
 * 採点結果そのものと同じくらい重要。
 *
 * @typedef {"keyword"|"similarity"|"both"|null} MatchedBy
 */

/**
 * @param {unknown} item
 * @param {{ngramSize?:number, threshold?:number, idf?:Map<string,number>|null}} [config]
 * @returns {{score:number,max_score:number,criterion_results:Array<{criterion_id:string,label:"met"|"not_met",awarded_points:number,rationale:string,similarity:number,matched_keywords:string[],matched_by:MatchedBy}>,feedback:string,model:string,threshold:number}}
 */
export function gradeWithCompositeBaseline(item, config = {}) {
  const root = asObject(item);
  const input = asObject(root?.input);
  if (!input) throw new TypeError("item.input must be an object");

  const ngramSize = config.ngramSize ?? COMPOSITE_BASELINE_DEFAULTS.ngramSize;
  const threshold = config.threshold ?? COMPOSITE_BASELINE_DEFAULTS.threshold;
  const idf = config.idf ?? COMPOSITE_BASELINE_DEFAULTS.idf;

  // 第1世代をそのまま呼ぶ。キーワード判定のルールを二重に持たない。
  const keywordOutput = gradeWithKeywordBaseline(item);
  const keywordResults = new Map(
    keywordOutput.criterion_results.map((result) => [result.criterion_id, result]),
  );

  const answer = typeof input.answer === "string" ? input.answer : "";
  const rubric = Array.isArray(input.rubric) ? input.rubric : [];
  const maxScore = Number(input.max_score ?? 0);

  const criterionResults = rubric.map((rawCriterion) => {
    const criterion = asObject(rawCriterion) ?? {};
    const id = String(criterion.id ?? "unknown");
    const points = Number(criterion.points ?? 0);
    const description = typeof criterion.description === "string" ? criterion.description : "";

    const keywordResult = keywordResults.get(id);
    const keywordMet = keywordResult?.label === "met";
    const matchedKeywords = keywordResult?.matched_keywords ?? [];

    const similarity = lexicalSimilarity(answer, description, { ngramSize, idf });
    const similarityMet = similarity >= threshold;

    const met = keywordMet || similarityMet;
    /** @type {MatchedBy} */
    const matchedBy = !met
      ? null
      : keywordMet && similarityMet
        ? "both"
        : keywordMet
          ? "keyword"
          : "similarity";

    // 判断に使った両方の実数を残す。どちらが効いたか分からない採点は読者が追えない。
    const similarityNote = `語彙類似度 ${similarity.toFixed(4)}（閾値 ${threshold}）`;
    const keywordNote = keywordMet
      ? `キーワード一致: ${matchedKeywords.join("、")}`
      : "キーワード不一致";

    return {
      criterion_id: id,
      label: /** @type {"met"|"not_met"} */ (met ? "met" : "not_met"),
      awarded_points: met ? points : 0,
      rationale: met
        ? `${matchedBy} で加点。${keywordNote} / ${similarityNote}`
        : `どちらも満たさず。${keywordNote} / ${similarityNote}`,
      similarity,
      matched_keywords: matchedKeywords,
      matched_by: matchedBy,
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
          ? "キーワードまたは語彙の重なりで全観点を満たしています。内容の正しさは確認していません。"
          : `次の観点を補ってください: ${missing.join("、")}`,
    model: "composite-baseline-v0.2",
    threshold,
  };
}
