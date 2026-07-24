#!/usr/bin/env node
import { extname } from "node:path";
import {
  createReporter,
  exists,
  fromRoot,
  readJson,
  walkFiles,
} from "./lib/fs-utils.mjs";
import {
  loadClaims,
  loadKnowledgeGraph,
  loadRegistry,
} from "./lib/knowledge-utils.mjs";

const report = createReporter("contexts");
const { sourceById } = await loadRegistry();
const { nodeById } = await loadKnowledgeGraph();
const { claimById } = await loadClaims();
const definitionFiles = await walkFiles(
  fromRoot("research/contexts/definitions"),
  (path) => extname(path) === ".json",
);
const definitionIds = new Set();
const allowedClaimStatuses = new Set(["draft", "reviewed", "stale", "disputed"]);

for (const path of definitionFiles) {
  const definition = await readJson(path);
  const prefix = path.replace(`${fromRoot(".")}/`, "");
  if (definition.schema_version !== 1) report.error(`${prefix}: schema_version must be 1`);
  if (!definition.id || !/^[a-z0-9][a-z0-9-]+$/u.test(definition.id)) {
    report.error(`${prefix}: invalid id ${JSON.stringify(definition.id)}`);
  } else if (definitionIds.has(definition.id)) report.error(`${prefix}: duplicate id ${definition.id}`);
  else definitionIds.add(definition.id);
  for (const field of ["title", "question", "topic"]) {
    if (typeof definition[field] !== "string" || !definition[field]) {
      report.error(`${prefix}: ${field} must be a non-empty string`);
    }
  }
  for (const field of ["source_ids", "concept_ids", "claim_ids", "report_paths"]) {
    if (!Array.isArray(definition[field])) report.error(`${prefix}: ${field} must be an array`);
  }
  if (!(await exists(fromRoot(`research/topics/${definition.topic}`)))) {
    report.error(`${prefix}: unknown topic directory research/topics/${definition.topic}`);
  }
  const selectedSources = new Set(definition.source_ids ?? []);
  const selectedConcepts = new Set(definition.concept_ids ?? []);
  for (const sourceId of selectedSources) {
    if (!sourceById.has(sourceId)) report.error(`${prefix}: unknown source_id ${sourceId}`);
  }
  for (const conceptId of selectedConcepts) {
    const concept = nodeById.get(conceptId);
    if (!concept) {
      report.error(`${prefix}: unknown concept_id ${conceptId}`);
      continue;
    }
    for (const sourceId of concept.source_ids ?? []) {
      if (!selectedSources.has(sourceId)) {
        report.error(`${prefix}: concept ${conceptId} uses unselected source ${sourceId}`);
      }
    }
  }

  const constraints = definition.constraints;
  if (!constraints || typeof constraints !== "object" || Array.isArray(constraints)) {
    report.error(`${prefix}: constraints must be an object`);
  } else {
    if (!Number.isInteger(constraints.max_claims) || constraints.max_claims < 1) {
      report.error(`${prefix}: constraints.max_claims must be a positive integer`);
    }
    if (
      !Array.isArray(constraints.allowed_claim_statuses) ||
      constraints.allowed_claim_statuses.length === 0
    ) {
      report.error(`${prefix}: constraints.allowed_claim_statuses must be non-empty`);
    } else {
      for (const status of constraints.allowed_claim_statuses) {
        if (!allowedClaimStatuses.has(status)) {
          report.error(`${prefix}: invalid allowed claim status ${status}`);
        }
      }
    }
    for (const field of ["include_relation_evidence", "require_unresolved_questions"]) {
      if (typeof constraints[field] !== "boolean") {
        report.error(`${prefix}: constraints.${field} must be boolean`);
      }
    }
    if ((definition.claim_ids?.length ?? 0) > constraints.max_claims) {
      report.error(`${prefix}: selected claims exceed constraints.max_claims`);
    }
  }

  for (const claimId of definition.claim_ids ?? []) {
    const claim = claimById.get(claimId);
    if (!claim) {
      report.error(`${prefix}: unknown claim_id ${claimId}`);
      continue;
    }
    if (!constraints?.allowed_claim_statuses?.includes(claim.status)) {
      report.error(`${prefix}: claim ${claimId} has disallowed status ${claim.status}`);
    }
    for (const sourceId of claim.source_ids ?? []) {
      if (!selectedSources.has(sourceId)) {
        report.error(`${prefix}: claim ${claimId} uses unselected source ${sourceId}`);
      }
    }
    for (const conceptId of claim.concept_ids ?? []) {
      if (!selectedConcepts.has(conceptId)) {
        report.error(`${prefix}: claim ${claimId} uses unselected concept ${conceptId}`);
      }
    }
  }
  for (const reportPath of definition.report_paths ?? []) {
    if (!(await exists(fromRoot(reportPath)))) report.error(`${prefix}: missing report ${reportPath}`);
  }
  if (constraints?.require_unresolved_questions) {
    const questionsPath = fromRoot(`research/topics/${definition.topic}/questions.md`);
    if (!(await exists(questionsPath))) {
      report.error(`${prefix}: unresolved questions required but questions.md is missing`);
    }
  }
}

report.info(`${definitionFiles.length} context definition(s)`);
report.finish();
