/**
 * 文字 n-gram による語彙的類似度。第2世代 baseline の土台。
 *
 * 日本語には分かち書きがないため、形態素解析器を持たない環境では文字 n-gram が
 * 現実的な選択になる。ここでは外部依存ゼロ・完全オフラインを保つため、
 * 文字 bi-gram の集合をベクトルとみなしコサイン類似度を取る。
 *
 * この方式は「意味」を測っていない。表層の文字並びの重なりを測っているだけである。
 * 何が測れて何が測れないかは実測して確かめる（`npm run lab:baseline-v2`）。
 */

import { normalizeText } from "./grader.mjs";

/** n-gram を作る前に落とす区切り文字。両文書に高頻度で現れ、重なりを水増しするため。 */
const PUNCTUATION = /[、。，．・「」『』（）()[\]【】！？!?:：;；"'`~〜ー\-—/／]/gu;

/**
 * テキストを文字 n-gram の配列へ変換する。
 *
 * @param {string} text
 * @param {number} [n]
 * @returns {string[]}
 */
export function toCharNgrams(text, n = 2) {
  if (typeof text !== "string" || text.length === 0) return [];
  if (!Number.isInteger(n) || n < 1) throw new RangeError("n must be a positive integer");

  const segments = normalizeText(text).replace(PUNCTUATION, " ").split(/\s+/u).filter(Boolean);

  const grams = [];
  for (const segment of segments) {
    if (segment.length < n) {
      // n 未満の断片（"gk" のような略語や1文字語）は落とさず単体で拾う
      grams.push(segment);
      continue;
    }
    for (let index = 0; index + n <= segment.length; index += 1) {
      grams.push(segment.slice(index, index + n));
    }
  }
  return grams;
}

/**
 * n-gram 配列を出現回数のマップへ畳む。
 *
 * @param {string[]} grams
 * @returns {Map<string, number>}
 */
export function toTermFrequency(grams) {
  const counts = new Map();
  for (const gram of grams) counts.set(gram, (counts.get(gram) ?? 0) + 1);
  return counts;
}

/**
 * 文書集合から IDF（inverse document frequency）を作る。
 *
 * 「している」「ます」のような、採点対象にも rubric 文にも等しく現れる並びの寄与を
 * 下げる目的。smoothed IDF = ln((N + 1) / (df + 1)) + 1。
 *
 * @param {string[]} documents
 * @param {number} [n]
 * @returns {Map<string, number>}
 */
export function buildIdf(documents, n = 2) {
  const documentFrequency = new Map();
  for (const document of documents) {
    for (const gram of new Set(toCharNgrams(document, n))) {
      documentFrequency.set(gram, (documentFrequency.get(gram) ?? 0) + 1);
    }
  }

  const total = documents.length;
  const idf = new Map();
  for (const [gram, df] of documentFrequency) {
    idf.set(gram, Math.log((total + 1) / (df + 1)) + 1);
  }
  return idf;
}

/**
 * 2つのテキストのコサイン類似度を返す。どちらかが空なら 0。
 *
 * @param {string} a
 * @param {string} b
 * @param {{ngramSize?:number, idf?:Map<string,number>|null}} [options]
 * @returns {number} 0 以上 1 以下
 */
export function lexicalSimilarity(a, b, options = {}) {
  const ngramSize = options.ngramSize ?? 2;
  const idf = options.idf ?? null;

  const left = toTermFrequency(toCharNgrams(a, ngramSize));
  const right = toTermFrequency(toCharNgrams(b, ngramSize));
  if (left.size === 0 || right.size === 0) return 0;

  const weight = (gram, count) => count * (idf ? (idf.get(gram) ?? 1) : 1);

  let dot = 0;
  for (const [gram, count] of left) {
    const other = right.get(gram);
    if (other === undefined) continue;
    dot += weight(gram, count) * weight(gram, other);
  }
  if (dot === 0) return 0;

  const norm = (vector) => {
    let sum = 0;
    for (const [gram, count] of vector) sum += weight(gram, count) ** 2;
    return Math.sqrt(sum);
  };

  const denominator = norm(left) * norm(right);
  if (denominator === 0) return 0;

  // 浮動小数の誤差で 1 をわずかに超えることがあるため丸める
  return Math.min(1, dot / denominator);
}
