export type CriterionResult = {
  criterion_id: string;
  label: "met" | "not_met";
  awarded_points: number;
  rationale: string;
  matched_keywords: string[];
};

export type GradingOutput = {
  score: number;
  max_score: number;
  criterion_results: CriterionResult[];
  feedback: string;
  model: string;
};

export function normalizeText(text: string): string;
export function gradeWithKeywordBaseline(item: unknown): GradingOutput;
export function isScoreInRange(output: unknown): boolean;
export function hasConsistentPointTotal(output: unknown): boolean;
export function isValidGradingOutput(output: unknown): boolean;
