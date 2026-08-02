/**
 * 06章: 「評価の正解列」を1箇所で決める。
 *
 * regression 9件のうち、人間の参照点が確定しているのは6件だけである(05章 §7)。
 * 穴を暗黙に expected_output で埋めると、2種類の参照点が1つの指標に混ざる。
 * ここでは **人間の点を主参照点とし、穴は分母から外す**(2026-07-31 著者決定)。
 *
 * 状態は4つ:
 *   adjudicated       04章で著者が裁定した(provenance.synthetic_demo === false)
 *   annotator-agreed  round-001 の2名が点も観点ラベルも一致した
 *   split             2名が割れていて未裁定 → 評価に使わない
 *   unannotated       アノテーションが無い → 評価に使わない
 *
 * usable === true の件だけが grading_agreement / score_absolute_error /
 * criterion_agreement_human の分母に入る。
 */
import { readJsonl } from "./jsonl.mjs";

/** @param {string} value */
function normalizeLabel(value) {
  return String(value ?? "").trim();
}

/**
 * @param {object} params
 * @param {string} params.adjudicatedPath  adjudicated split の JSONL パス
 * @param {string[]} params.annotationPaths 各アノテータの JSONL パス（round ごと）
 */
export async function loadReferencePoints({ adjudicatedPath, annotationPaths }) {
  const adjudicated = await readJsonl(adjudicatedPath);
  const annotations = [];
  for (const path of annotationPaths) {
    annotations.push(await readJsonl(path));
  }

  /** @type {Map<string, any>} */
  const byCase = new Map();

  for (const row of adjudicated) {
    const caseId = String(row.id);
    const provenance = row.provenance ?? {};
    const authorAdjudicated = provenance.synthetic_demo === false;

    const perAnnotator = annotations
      .map((file) => file.find((entry) => String(entry.case_id) === caseId))
      .filter(Boolean);

    let status;
    let humanScore = null;
    let humanCriteria = null;
    let sourceNote;

    if (authorAdjudicated) {
      // 04章の実裁定。expected_output が裁定結果そのもの。
      status = "adjudicated";
      humanScore = Number(row.expected_output?.score);
      humanCriteria = criteriaFromExpected(row.expected_output);
      sourceNote =
        `author adjudication ${provenance.decided_at ?? ""} (${provenance.adjudication_record ?? "-"})`.trim();
    } else if (perAnnotator.length === 0) {
      status = "unannotated";
      sourceNote = "round-001 にアノテーションが無い";
    } else if (perAnnotator.length < annotations.length) {
      status = "unannotated";
      sourceNote = `アノテーションが ${perAnnotator.length}/${annotations.length} 名分しかない`;
    } else {
      const scores = perAnnotator.map((entry) => Number(entry.overall_score));
      const scoresAgree = scores.every((score) => score === scores[0]);
      const criteriaSets = perAnnotator.map((entry) => entry.criterion_labels ?? {});
      const criterionIds = [...new Set(criteriaSets.flatMap((set) => Object.keys(set)))];
      const criteriaAgree = criterionIds.every((id) => {
        const labels = criteriaSets.map((set) => normalizeLabel(set[id]));
        return labels.every((label) => label !== "" && label === labels[0]);
      });

      if (scoresAgree && criteriaAgree) {
        status = "annotator-agreed";
        humanScore = scores[0];
        humanCriteria = Object.fromEntries(
          criterionIds.map((id) => [id, normalizeLabel(criteriaSets[0][id])]),
        );
        sourceNote = `round-001: ${perAnnotator.map((e) => e.annotator_id).join(" / ")} が一致`;
      } else if (scoresAgree && !criteriaAgree) {
        // 点は同じだが観点ラベルが違う。点は使えるが観点一致は測れない。
        status = "annotator-agreed";
        humanScore = scores[0];
        humanCriteria = null;
        sourceNote = `round-001: 点は一致・観点ラベルは不一致（観点一致は測らない）`;
      } else {
        status = "split";
        sourceNote = `round-001: ${perAnnotator
          .map((e) => `${e.annotator_id}=${e.overall_score}`)
          .join(" / ")} で割れ・未裁定`;
      }
    }

    byCase.set(caseId, {
      case_id: caseId,
      status,
      usable: status === "adjudicated" || status === "annotator-agreed",
      human_score: humanScore,
      human_criteria: humanCriteria,
      expected_score: Number(row.expected_output?.score),
      annotator_scores: Object.fromEntries(
        perAnnotator.map((entry) => [String(entry.annotator_id), Number(entry.overall_score)]),
      ),
      source_note: sourceNote,
    });
  }

  return byCase;
}

/** @param {any} expectedOutput */
function criteriaFromExpected(expectedOutput) {
  const results = Array.isArray(expectedOutput?.criterion_results)
    ? expectedOutput.criterion_results
    : [];
  if (results.length === 0) return null;
  return Object.fromEntries(
    results.map((entry) => [String(entry.criterion_id), normalizeLabel(entry.label)]),
  );
}

/**
 * 参照点の一覧を人間が読める表にする（実測記録・本文の突合表の生値）。
 * @param {Map<string, any>} byCase
 * @param {string[]} caseIds 対象を絞る場合
 */
export function formatReferenceTable(byCase, caseIds = null) {
  const rows = [...byCase.values()].filter(
    (row) => caseIds === null || caseIds.includes(row.case_id),
  );
  const lines = [
    "case_id            | status           | human | expected | usable | note",
    "-------------------|------------------|-------|----------|--------|-----",
  ];
  for (const row of rows) {
    lines.push(
      [
        row.case_id.padEnd(18),
        row.status.padEnd(16),
        String(row.human_score ?? "-").padStart(5),
        String(row.expected_score ?? "-").padStart(8),
        String(row.usable).padStart(6),
        row.source_note,
      ].join(" | "),
    );
  }
  const usable = rows.filter((row) => row.usable).length;
  lines.push(`-- usable ${usable} / ${rows.length}`);
  return lines.join("\n");
}
