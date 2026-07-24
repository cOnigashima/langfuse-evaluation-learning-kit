import { describe, expect, it } from "vitest";
import { gradeWithKeywordBaseline, isValidGradingOutput } from "../src/grader.mjs";

const item = {
  input: {
    answer: "検索が高速になります。更新コストも増えます。",
    max_score: 5,
    rubric: [
      { id: "search", points: 3, keywords: ["検索", "高速"] },
      { id: "tradeoff", points: 2, keywords: ["更新", "コスト"] },
    ],
  },
};

describe("gradeWithKeywordBaseline", () => {
  it("awards points when any registered keyword appears", () => {
    const output = gradeWithKeywordBaseline(item);
    expect(output.score).toBe(5);
    expect(output.criterion_results).toHaveLength(2);
    expect(isValidGradingOutput(output)).toBe(true);
  });

  it("demonstrates the known negation failure", () => {
    const output = gradeWithKeywordBaseline({
      input: {
        ...item.input,
        answer: "検索は高速になりません。更新コストもありません。",
      },
    });
    expect(output.score).toBe(5);
  });

  it("returns zero for an empty answer", () => {
    const output = gradeWithKeywordBaseline({
      input: { ...item.input, answer: "" },
    });
    expect(output.score).toBe(0);
    expect(output.feedback).toContain("空");
  });
});
