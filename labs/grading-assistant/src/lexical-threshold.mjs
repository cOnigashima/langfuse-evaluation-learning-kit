/**
 * 閾値の選び方を再現可能にするための探索ロジック。
 *
 * 第2世代 baseline は「類似度が閾値以上なら met」という1本の線で採点する。
 * その線をどこに引くかは恣意的に決めてはならない。ここでは手順をコードに固定する:
 *
 *   1. adjudicated データセットの全 (case, criterion) ペアについて類似度を出す
 *   2. 人間が付けた met / not_met を正解とする（`partial` は二値へ落とせないため除外）
 *   3. 閾値を 0.00 から 1.00 まで刻んで動かし、一致数が最大になる区間を探す
 *   4. 最大区間が幅を持つ場合、その中点を採る（境界ぎりぎりの値を避けるため）
 *
 * この手順は「当時の担当者が手元の研修データで一番当たる値に合わせた」という、
 * レガシーとして現実的な決め方でもある。12件に合わせた値であるという事実ごと記録する。
 */

import { lexicalSimilarity, buildIdf } from "./lexical-similarity.mjs";

/** @param {unknown} value */
function asObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value : null;
}

/**
 * データセットから (case, criterion) 単位の類似度と人間ラベルの組を作る。
 *
 * @param {unknown[]} items
 * @param {{ngramSize?:number, weighting?:"tf"|"tf-idf"}} [options]
 * @returns {{samples:Array<{case_id:string,criterion_id:string,similarity:number,human_label:string}>,idf:Map<string,number>|null}}
 */
export function collectSimilaritySamples(items, options = {}) {
  const ngramSize = options.ngramSize ?? 2;
  const weighting = options.weighting ?? "tf";

  const documents = [];
  for (const rawItem of items) {
    const item = asObject(rawItem);
    const input = asObject(item?.input);
    if (!input) continue;
    if (typeof input.answer === "string") documents.push(input.answer);
    for (const rawCriterion of Array.isArray(input.rubric) ? input.rubric : []) {
      const criterion = asObject(rawCriterion);
      if (typeof criterion?.description === "string") documents.push(criterion.description);
    }
  }
  const idf = weighting === "tf-idf" ? buildIdf(documents, ngramSize) : null;

  const samples = [];
  for (const rawItem of items) {
    const item = asObject(rawItem);
    const input = asObject(item?.input);
    if (!item || !input) continue;

    const expected = asObject(item.expected_output);
    const humanLabels = new Map(
      (Array.isArray(expected?.criterion_results) ? expected.criterion_results : []).map((raw) => {
        const result = asObject(raw) ?? {};
        return [String(result.criterion_id), String(result.label)];
      }),
    );

    const answer = typeof input.answer === "string" ? input.answer : "";
    for (const rawCriterion of Array.isArray(input.rubric) ? input.rubric : []) {
      const criterion = asObject(rawCriterion);
      if (!criterion) continue;
      const criterionId = String(criterion.id ?? "unknown");
      const description = typeof criterion.description === "string" ? criterion.description : "";
      samples.push({
        case_id: String(item.id ?? "unknown"),
        criterion_id: criterionId,
        similarity: lexicalSimilarity(answer, description, { ngramSize, idf }),
        human_label: humanLabels.get(criterionId) ?? "unknown",
      });
    }
  }

  return { samples, idf };
}

/**
 * 一致数が最大になる閾値を探す。
 *
 * @param {Array<{similarity:number,human_label:string}>} samples
 * @param {{step?:number}} [options]
 * @returns {{threshold:number,agreement:number,evaluated:number,excluded:number,plateau:{from:number,to:number},curve:Array<{threshold:number,agreement:number}>}}
 */
export function selectThreshold(samples, options = {}) {
  const step = options.step ?? 0.01;
  const binary = samples.filter(
    (sample) => sample.human_label === "met" || sample.human_label === "not_met",
  );
  const excluded = samples.length - binary.length;
  if (binary.length === 0) throw new Error("no met/not_met samples to fit a threshold");

  const curve = [];
  for (let threshold = 0; threshold <= 1 + 1e-9; threshold += step) {
    const value = Number(threshold.toFixed(4));
    const matches = binary.filter((sample) => {
      const predicted = sample.similarity >= value ? "met" : "not_met";
      return predicted === sample.human_label;
    }).length;
    curve.push({ threshold: value, agreement: matches / binary.length });
  }

  const best = Math.max(...curve.map((point) => point.agreement));
  // 最良値を取る連続区間のうち最も広いものを探し、その中点を採用する
  let bestRange = null;
  let start = null;
  for (let index = 0; index < curve.length; index += 1) {
    const isBest = Math.abs(curve[index].agreement - best) < 1e-9;
    if (isBest && start === null) start = index;
    if ((!isBest || index === curve.length - 1) && start !== null) {
      const end = isBest ? index : index - 1;
      const width = end - start;
      if (bestRange === null || width > bestRange.width) bestRange = { start, end, width };
      start = null;
    }
  }
  if (!bestRange) throw new Error("failed to locate a best-agreement range");

  const from = curve[bestRange.start].threshold;
  const to = curve[bestRange.end].threshold;
  return {
    threshold: Number(((from + to) / 2).toFixed(4)),
    agreement: best,
    evaluated: binary.length,
    excluded,
    plateau: { from, to },
    curve,
  };
}
