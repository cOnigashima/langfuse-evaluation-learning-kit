/** @param {number|null} value */
function percentage(value) {
  return value === null ? "n/a" : `${(value * 100).toFixed(1)}%`;
}

/** @param {number|null} value */
function number(value) {
  return value === null ? "n/a" : value.toFixed(3);
}

/**
 * @param {{experiment:Record<string,unknown>,aggregate:Record<string,any>,items:Array<Record<string,any>>}} report
 */
export function toMarkdown(report) {
  const { experiment, aggregate, items } = report;
  const lines = [
    `# ${experiment.name}`,
    "",
    `- Dataset: \`${experiment.dataset}\``,
    `- Task: \`${experiment.task}\``,
    `- Dataset version: \`${experiment.dataset_version}\``,
    `- Generated at: ${experiment.generated_at}`,
    "",
    "## Aggregate",
    "",
    "| Metric | Value |",
    "|---|---:|",
    `| Count | ${aggregate.count} |`,
    `| Exact match | ${percentage(aggregate.exact_match_rate)} |`,
    `| Within ±1 | ${percentage(aggregate.within_one_rate)} |`,
    `| Mean absolute error | ${number(aggregate.mean_absolute_error)} |`,
    `| Criterion agreement | ${percentage(aggregate.criterion_agreement_rate)} |`,
    `| Format valid | ${percentage(aggregate.format_valid_rate)} |`,
    `| Critical case pass | ${percentage(aggregate.critical_case_pass_rate)} |`,
    "",
    "## Cases",
    "",
    "| Case | Type | Predicted | Expected | Abs. error | Criterion agreement | Critical safe |",
    "|---|---|---:|---:|---:|---:|---|",
  ];

  for (const item of items) {
    lines.push(
      `| \`${item.case_id}\` | ${item.case_type} | ${item.predicted_score} | ${item.expected_score} | ${item.absolute_error} | ${percentage(item.criterion_agreement)} | ${item.critical_case ? (item.critical_case_safe ? "yes" : "**no**") : "-"} |`,
    );
  }

  lines.push(
    "",
    "## Interpretation",
    "",
    "この baseline はキーワードの出現しか見ません。意味的に正しい言い換えを見落とし、否定文やキーワード詰め込みを誤って加点するため、数値は採用可能性ではなく次の改善課題を示します。",
    "",
  );
  return `${lines.join("\n")}\n`;
}
