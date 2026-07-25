import { describe, expect, it } from "vitest";
import { isValidGradingOutput } from "../src/grader.mjs";
import {
  gradeWithCompositeBaseline,
  COMPOSITE_BASELINE_DEFAULTS,
} from "../src/grader-composite.mjs";
import { lexicalSimilarity, toCharNgrams, buildIdf } from "../src/lexical-similarity.mjs";

/**
 * ここで固定するのは「出力契約」「OR の分岐」「閾値の境界挙動」だけである。
 * 12件の得点そのものはテストで固定しない。得点は学習で観察する対象であり、
 * スナップショットにすると実測より先に結論を置くことになる（ADR-0006）。
 */

const item = {
  input: {
    answer: "検索が高速になります。更新コストも増えます。",
    max_score: 5,
    rubric: [
      {
        id: "search",
        points: 3,
        description: "検索性能が改善することを説明している",
        keywords: ["検索", "高速"],
      },
      {
        id: "tradeoff",
        points: 2,
        description: "更新コストというトレードオフに触れている",
        keywords: ["更新", "コスト"],
      },
    ],
  },
};

describe("gradeWithCompositeBaseline", () => {
  it("satisfies the shared grading output contract", () => {
    const output = gradeWithCompositeBaseline(item);
    expect(isValidGradingOutput(output)).toBe(true);
    expect(output.model).toBe("composite-baseline-v0.2");
    expect(output.criterion_results).toHaveLength(2);
    expect(output.max_score).toBe(5);
  });

  it("keeps both the similarity value and the matched keywords", () => {
    const output = gradeWithCompositeBaseline(item);
    for (const result of output.criterion_results) {
      expect(typeof result.similarity).toBe("number");
      expect(Array.isArray(result.matched_keywords)).toBe(true);
      // rationale から両方を読み取れること（どちらが効いたか分からない採点にしない）
      expect(result.rationale).toContain(result.similarity.toFixed(4));
    }
  });

  it("returns zero for an empty answer", () => {
    const output = gradeWithCompositeBaseline({ input: { ...item.input, answer: "" } });
    expect(output.score).toBe(0);
    expect(output.feedback).toContain("空");
    expect(output.criterion_results.every((result) => result.matched_by === null)).toBe(true);
  });

  it("never exceeds max_score", () => {
    const output = gradeWithCompositeBaseline({ input: { ...item.input, max_score: 4 } });
    expect(output.score).toBeLessThanOrEqual(4);
  });

  it("throws when input is missing", () => {
    expect(() => gradeWithCompositeBaseline({})).toThrow(TypeError);
  });

  /**
   * OR 複合の4分岐。第2世代の中核なので、どの経路で met になったかを個別に固定する。
   *
   * criterion は description と keywords を意図的にずらしてある:
   *   description = "検索性能が改善することを説明している"
   *   keywords    = ["高速"]  ← description には現れない語
   * これにより「キーワードだけ当たる」「類似度だけ当たる」を作り分けられる。
   */
  describe("OR composition", () => {
    const criterion = {
      id: "search",
      points: 3,
      description: "検索性能が改善することを説明している",
      keywords: ["高速"],
    };
    const grade = (answer, threshold = 0.02) =>
      gradeWithCompositeBaseline(
        { input: { answer, max_score: 3, rubric: [criterion] } },
        { threshold },
      ).criterion_results[0];

    it("keyword only: matched_by is keyword", () => {
      // 「高速」はキーワードに一致するが、description とは文字が重ならない
      const result = grade("高速。");
      expect(result.matched_keywords).toEqual(["高速"]);
      expect(result.similarity).toBe(0);
      expect(result.label).toBe("met");
      expect(result.matched_by).toBe("keyword");
      expect(result.awarded_points).toBe(3);
    });

    it("similarity only: matched_by is similarity", () => {
      // キーワード「高速」は含まないが、description と語彙が重なる
      const result = grade("検索性能が改善します。");
      expect(result.matched_keywords).toEqual([]);
      expect(result.similarity).toBeGreaterThan(0.02);
      expect(result.label).toBe("met");
      expect(result.matched_by).toBe("similarity");
      expect(result.awarded_points).toBe(3);
    });

    it("both: matched_by is both", () => {
      const result = grade("高速になり検索性能が改善します。");
      expect(result.matched_keywords).toEqual(["高速"]);
      expect(result.similarity).toBeGreaterThan(0.02);
      expect(result.label).toBe("met");
      expect(result.matched_by).toBe("both");
    });

    it("neither: matched_by is null", () => {
      const result = grade("かきくけこ。");
      expect(result.matched_keywords).toEqual([]);
      expect(result.similarity).toBe(0);
      expect(result.label).toBe("not_met");
      expect(result.matched_by).toBe(null);
      expect(result.awarded_points).toBe(0);
    });

    it("a keyword match survives any threshold — the old mechanism is never turned off", () => {
      // 閾値を最大まで上げても、キーワードが当たる限り met のまま
      const result = grade("高速。", 1);
      expect(result.label).toBe("met");
      expect(result.matched_by).toBe("keyword");
    });
  });

  describe("threshold boundary", () => {
    // キーワードを持たない criterion で、類似度側の境界だけを見る
    const criterion = {
      id: "search",
      points: 3,
      description: "検索性能が改善することを説明している",
      keywords: [],
    };
    const answer = "検索が高速になります。";
    const similarity = lexicalSimilarity(answer, criterion.description);
    const grade = (threshold) =>
      gradeWithCompositeBaseline(
        { input: { answer, max_score: 3, rubric: [criterion] } },
        { threshold },
      ).criterion_results[0];

    it("treats similarity exactly at the threshold as met", () => {
      const result = grade(similarity);
      expect(result.label).toBe("met");
      expect(result.matched_by).toBe("similarity");
    });

    it("treats similarity just below the threshold as not_met", () => {
      const result = grade(similarity + 1e-6);
      expect(result.label).toBe("not_met");
      expect(result.matched_by).toBe(null);
    });
  });

  it("exposes the threshold it used", () => {
    expect(gradeWithCompositeBaseline(item).threshold).toBe(COMPOSITE_BASELINE_DEFAULTS.threshold);
    expect(gradeWithCompositeBaseline(item, { threshold: 0.5 }).threshold).toBe(0.5);
  });
});

describe("lexicalSimilarity", () => {
  it("returns 1 for identical text and 0 for empty input", () => {
    // 同一テキストでも浮動小数の丸めで 1 ぴったりにはならない
    expect(lexicalSimilarity("インデックス", "インデックス")).toBeCloseTo(1, 12);
    expect(lexicalSimilarity("", "インデックス")).toBe(0);
    expect(lexicalSimilarity("インデックス", "")).toBe(0);
  });

  it("returns 0 when no character bigram overlaps", () => {
    expect(lexicalSimilarity("あいうえお", "かきくけこ")).toBe(0);
  });

  it("is symmetric", () => {
    const a = "検索が高速になります";
    const b = "検索性能が改善することを説明している";
    expect(lexicalSimilarity(a, b)).toBeCloseTo(lexicalSimilarity(b, a), 12);
  });

  it("cannot tell an assertion from its negation — the known weakness", () => {
    const description = "検索性能が改善することを説明している";
    const positive = lexicalSimilarity("検索が速くなります", description);
    const negative = lexicalSimilarity("検索は速くなりません", description);
    // 否定してもほとんど同じ値になることを、値そのものではなく差の小ささで確認する
    expect(Math.abs(positive - negative)).toBeLessThan(0.05);
  });
});

describe("toCharNgrams", () => {
  it("splits into character bigrams and drops punctuation", () => {
    expect(toCharNgrams("検索、高速")).toEqual(["検索", "高速"]);
  });

  it("keeps fragments shorter than n", () => {
    expect(toCharNgrams("a、bc")).toEqual(["a", "bc"]);
  });

  it("returns an empty array for empty input", () => {
    expect(toCharNgrams("")).toEqual([]);
    expect(toCharNgrams("、。")).toEqual([]);
  });

  it("rejects a non-positive n", () => {
    expect(() => toCharNgrams("検索", 0)).toThrow(RangeError);
  });
});

describe("buildIdf", () => {
  it("gives a lower weight to bigrams shared by every document", () => {
    const idf = buildIdf(["検索が速い", "検索が遅い", "検索が重い"]);
    const shared = idf.get("検索");
    const rare = idf.get("速い");
    expect(shared).toBeLessThan(rare);
  });
});
