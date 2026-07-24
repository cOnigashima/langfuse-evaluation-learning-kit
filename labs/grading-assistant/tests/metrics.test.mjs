import { describe, expect, it } from "vitest";
import { aggregateEvaluations, evaluateItem } from "../src/metrics.mjs";

const item = {
  id: "case-1",
  metadata: { case_type: "complete" },
  expected_output: {
    score: 3,
    criterion_results: [{ criterion_id: "a", label: "met" }],
  },
};

const output = {
  score: 2,
  max_score: 3,
  criterion_results: [{ criterion_id: "a", label: "met", awarded_points: 2 }],
};

describe("evaluation metrics", () => {
  it("computes item-level score error and criterion agreement", () => {
    const result = evaluateItem(item, output);
    expect(result.absolute_error).toBe(1);
    expect(result.within_one).toBe(true);
    expect(result.criterion_agreement).toBe(1);
  });

  it("aggregates item results", () => {
    const aggregate = aggregateEvaluations([evaluateItem(item, output)]);
    expect(aggregate.count).toBe(1);
    expect(aggregate.mean_absolute_error).toBe(1);
    expect(aggregate.within_one_rate).toBe(1);
  });
});
