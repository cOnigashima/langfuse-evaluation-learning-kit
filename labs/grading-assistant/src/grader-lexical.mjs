/**
 * 第2世代 baseline: 語彙的類似度による採点器。
 *
 * 物語上の位置づけ（ADR-0006）: 第1世代のキーワード辞書を「もう少しマシに」しようと
 * 社内の誰かが数年前に改良した版。rubric の criterion 説明文と受講者の回答が
 * どれだけ似ているかを1つの数値にし、閾値で met / not_met を決める。
 *
 * 第1世代（`gradeWithKeywordBaseline`）と同じ入出力契約を持ち、
 * `matched_keywords` の代わりに `similarity` を返す。第1世代は削除も改変もしない。
 *
 * ## 閾値の既定値について
 *
 * `LEXICAL_BASELINE_DEFAULTS.threshold` はコード内で恣意的に選んだ値ではなく、
 * `src/lexical-threshold.mjs` の手順で adjudicated 12件から探索した結果である。
 * 探索は `npm run lab:baseline-v2 -- --sweep` で誰でも再現できる。
 * 「12件に最も当たる値へ合わせた」という素性ごと README と runs/ に記録している。
 */

import { lexicalSimilarity } from "./lexical-similarity.mjs";

/** @param {unknown} value */
function asObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value : null;
}

/**
 * 既定の設定。呼び出し側から上書きできるよう、閾値はハードコードせず外へ出す。
 *
 * - `threshold`: 2026-07-25 に `--sweep` で探索した値。手順と結果は
 *   `my_learning_notes/runs/2026-07-25-baseline-v2.md` を参照。
 * - `weighting`: "tf" と "tf-idf" を比較し、一致率が同じで最良区間が広い "tf" を採った。
 * - `ngramSize`: 日本語に分かち書きがないため文字 bi-gram を使う。
 */
export const LEXICAL_BASELINE_DEFAULTS = Object.freeze({
  ngramSize: 2,
  weighting: /** @type {"tf"|"tf-idf"} */ ("tf"),
  threshold: 0.025,
  idf: /** @type {Map<string,number>|null} */ (null),
});

/**
 * @param {unknown} item
 * @param {{ngramSize?:number, threshold?:number, idf?:Map<string,number>|null}} [config]
 * @returns {{score:number,max_score:number,criterion_results:Array<{criterion_id:string,label:"met"|"not_met",awarded_points:number,rationale:string,similarity:number}>,feedback:string,model:string,threshold:number}}
 */
export function gradeWithLexicalBaseline(item, config = {}) {
  const root = asObject(item);
  const input = asObject(root?.input);
  if (!input) throw new TypeError("item.input must be an object");

  const ngramSize = config.ngramSize ?? LEXICAL_BASELINE_DEFAULTS.ngramSize;
  const threshold = config.threshold ?? LEXICAL_BASELINE_DEFAULTS.threshold;
  const idf = config.idf ?? LEXICAL_BASELINE_DEFAULTS.idf;

  const answer = typeof input.answer === "string" ? input.answer : "";
  const rubric = Array.isArray(input.rubric) ? input.rubric : [];
  const maxScore = Number(input.max_score ?? 0);

  const criterionResults = rubric.map((rawCriterion) => {
    const criterion = asObject(rawCriterion) ?? {};
    const id = String(criterion.id ?? "unknown");
    const points = Number(criterion.points ?? 0);
    const description = typeof criterion.description === "string" ? criterion.description : "";

    const similarity = lexicalSimilarity(answer, description, { ngramSize, idf });
    const met = similarity >= threshold;

    return {
      criterion_id: id,
      label: /** @type {"met"|"not_met"} */ (met ? "met" : "not_met"),
      awarded_points: met ? points : 0,
      // なぜその点になったかを読者が追えるよう、判断に使った実数を必ず残す
      rationale: `語彙類似度 ${similarity.toFixed(4)} が閾値 ${threshold} を${met ? "超えた" : "下回った"}`,
      similarity,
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
          ? "各観点の説明文と語彙が重なっています。内容の正しさは確認していません。"
          : `次の観点を補ってください: ${missing.join("、")}`,
    model: "lexical-baseline-v0.2",
    threshold,
  };
}
