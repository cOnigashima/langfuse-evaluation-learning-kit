# Experiment analysis prompt

Analyze the experiment in this order:

1. Reproducibility: dataset, prompt/task, model, evaluator, command
2. Data validity: missing items, label ambiguity, leakage
3. Guardrails: critical cases, format failures, errors
4. Aggregate metrics
5. Representative successes and failures
6. Alternative explanations
7. Decision and next experiment

Never infer production readiness from a small synthetic dataset. Separate measured facts from design opinions.
