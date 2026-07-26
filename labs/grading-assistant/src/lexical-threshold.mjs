/**
 * 閾値の選び方を再現可能にするための探索ロジック。
 *
 * 第2世代 baseline は「第1世代のキーワード判定 OR 類似度が閾値以上」で met を決める。
 * 類似度側の線をどこに引くかは恣意的に決めてはならない。ここでは手順をコードに固定する:
 *
 *   1. adjudicated データセットの全 (case, criterion) ペアについて類似度と
 *      第1世代のキーワード判定を出す
 *   2. 人間が付けた met / not_met を正解とする（`partial` は二値へ落とせないため除外）
 *   3. 閾値を 0.00 から 1.00 まで刻んで動かし、一致数が最大になる区間を探す
 *   4. 最大区間が幅を持つ場合、その中点を採る（境界ぎりぎりの値を避けるため）
 *
 * この手順は「当時の担当者が手元のIT研修データで一番当たる値に合わせた」という、
 * レガシーとして現実的な決め方でもある。12件に合わせた値であるという事実ごと記録する。
 *
 * 探索時の予測は実際の採点器と同じ OR で行う（`mode: "composite"`、既定）。
 * `mode: "similarity-only"` にすると、キーワード判定を無視した「置き換え版」として
 * 探索できる。複合版と置き換え版で閾値の効き方がどう違うかを比較するための口。
 */

import { gradeWithKeywordBaseline } from "./grader.mjs";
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
 * @returns {{samples:Array<{case_id:string,criterion_id:string,similarity:number,keyword_met:boolean,human_label:string}>,idf:Map<string,number>|null}}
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

    // 第1世代の判定は再実装せず、実際の採点器と同じ関数から取る
    const keywordLabels = new Map(
      gradeWithKeywordBaseline(item).criterion_results.map((result) => [
        result.criterion_id,
        result.label,
      ]),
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
        keyword_met: keywordLabels.get(criterionId) === "met",
        human_label: humanLabels.get(criterionId) ?? "unknown",
      });
    }
  }

  return { samples, idf };
}

/**
 * 一致数が最大になる閾値を探す。
 *
 * @param {Array<{similarity:number,keyword_met?:boolean,human_label:string}>} samples
 * @param {{step?:number, mode?:"composite"|"similarity-only"}} [options]
 * @returns {{mode:string,threshold:number,agreement:number,evaluated:number,excluded:number,plateau:{from:number,to:number},curve:Array<{threshold:number,agreement:number}>}}
 */
export function selectThreshold(samples, options = {}) {
  const step = options.step ?? 0.01;
  const mode = options.mode ?? "composite";
  const binary = samples.filter(
    (sample) => sample.human_label === "met" || sample.human_label === "not_met",
  );
  const excluded = samples.length - binary.length;
  if (binary.length === 0) throw new Error("no met/not_met samples to fit a threshold");

  const curve = [];
  for (let threshold = 0; threshold <= 1 + 1e-9; threshold += step) {
    const value = Number(threshold.toFixed(4));
    const matches = binary.filter((sample) => {
      // 実際の採点器と同じ判定式で予測する
      const met =
        mode === "composite"
          ? sample.keyword_met === true || sample.similarity >= value
          : sample.similarity >= value;
      return (met ? "met" : "not_met") === sample.human_label;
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
    mode,
    threshold: Number(((from + to) / 2).toFixed(4)),
    agreement: best,
    evaluated: binary.length,
    excluded,
    plateau: { from, to },
    curve,
  };
}
