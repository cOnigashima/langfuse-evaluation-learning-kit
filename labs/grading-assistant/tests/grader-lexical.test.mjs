import { describe, expect, it } from "vitest";
import { isValidGradingOutput } from "../src/grader.mjs";
import { gradeWithLexicalBaseline, LEXICAL_BASELINE_DEFAULTS } from "../src/grader-lexical.mjs";
import { lexicalSimilarity, toCharNgrams, buildIdf } from "../src/lexical-similarity.mjs";

/**
 * ここで固定するのは「出力契約」と「閾値の境界挙動」だけである。
 * 12件の得点そのものはテストで固定しない。得点は学習で観察する対象であり、
 * スナップショットにすると実測より先に結論を置くことになる（ADR-0006）。
 */

const item = {
  input: {
    answer: "検索が高速になります。更新コストも増えます。",
    max_score: 5,
    rubric: [
      { id: "search", points: 3, description: "検索性能が改善することを説明している" },
      { id: "tradeoff", points: 2, description: "更新コストというトレードオフに触れている" },
    ],
  },
};

describe("gradeWithLexicalBaseline", () => {
  it("satisfies the shared grading output contract", () => {
    const output = gradeWithLexicalBaseline(item);
    expect(isValidGradingOutput(output)).toBe(true);
    expect(output.model).toBe("lexical-baseline-v0.2");
    expect(output.criterion_results).toHaveLength(2);
    expect(output.max_score).toBe(5);
  });

  it("reports the similarity value behind every decision", () => {
    const output = gradeWithLexicalBaseline(item);
    for (const result of output.criterion_results) {
      expect(typeof result.similarity).toBe("number");
      expect(result.similarity).toBeGreaterThanOrEqual(0);
      expect(result.similarity).toBeLessThanOrEqual(1);
      // rationale から実数を読み取れること（ブラックボックスにしない）
      expect(result.rationale).toContain(result.similarity.toFixed(4));
    }
  });

  it("returns zero for an empty answer", () => {
    const output = gradeWithLexicalBaseline({ input: { ...item.input, answer: "" } });
    expect(output.score).toBe(0);
    expect(output.feedback).toContain("空");
    expect(output.criterion_results.every((result) => result.similarity === 0)).toBe(true);
  });

  it("never exceeds max_score", () => {
    const output = gradeWithLexicalBaseline({
      input: { ...item.input, max_score: 4 },
      // rubric 合計 5 に対し max_score 4
    });
    expect(output.score).toBeLessThanOrEqual(4);
  });

  it("throws when input is missing", () => {
    expect(() => gradeWithLexicalBaseline({})).toThrow(TypeError);
  });

  describe("threshold boundary", () => {
    const answer = item.input.answer;
    const description = item.input.rubric[0].description;
    const similarity = lexicalSimilarity(answer, description);

    it("treats similarity exactly at the threshold as met", () => {
      const output = gradeWithLexicalBaseline(item, { threshold: similarity });
      const result = output.criterion_results.find((entry) => entry.criterion_id === "search");
      expect(result.label).toBe("met");
      expect(result.awarded_points).toBe(3);
    });

    it("treats similarity just below the threshold as not_met", () => {
      const output = gradeWithLexicalBaseline(item, { threshold: similarity + 1e-6 });
      const result = output.criterion_results.find((entry) => entry.criterion_id === "search");
      expect(result.label).toBe("not_met");
      expect(result.awarded_points).toBe(0);
    });

    it("awards nothing when the threshold is above every similarity", () => {
      const output = gradeWithLexicalBaseline(item, { threshold: 1.01 });
      expect(output.score).toBe(0);
    });

    it("awards everything when the threshold is zero", () => {
      const output = gradeWithLexicalBaseline(item, { threshold: 0 });
      expect(output.score).toBe(5);
    });
  });

  it("exposes the threshold it used", () => {
    expect(gradeWithLexicalBaseline(item).threshold).toBe(LEXICAL_BASELINE_DEFAULTS.threshold);
    expect(gradeWithLexicalBaseline(item, { threshold: 0.5 }).threshold).toBe(0.5);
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
