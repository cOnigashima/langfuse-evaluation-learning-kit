#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import {
  createReporter,
  displayPath,
  exists,
  fromRoot,
} from "./lib/fs-utils.mjs";
import {
  loadClaims,
  loadKnowledgeGraph,
  loadRegistry,
} from "./lib/knowledge-utils.mjs";

const report = createReporter("ontology");
const { sourceById } = await loadRegistry();
const { ontology, graph, nodes, relations, nodeById } = await loadKnowledgeGraph();
const { files: claimFiles, claims } = await loadClaims();
const nodeTypes = new Set();
const relationTypes = new Set();

if (ontology.schema_version !== 1) report.error("research/ontology/ontology.json: schema_version must be 1");
for (const [kind, entries, output] of [
  ["node type", ontology.node_types, nodeTypes],
  ["relation type", ontology.relation_types, relationTypes],
]) {
  if (!Array.isArray(entries) || entries.length === 0) {
    report.error(`research/ontology/ontology.json: ${kind}s must be a non-empty array`);
    continue;
  }
  for (const entry of entries) {
    if (!entry.id || !entry.description) report.error(`research/ontology/ontology.json: invalid ${kind}`);
    else if (output.has(entry.id)) report.error(`research/ontology/ontology.json: duplicate ${kind} ${entry.id}`);
    else output.add(entry.id);
  }
}

if (graph.schema_version !== 1) report.error("research/ontology/graph.json: schema_version must be 1");
const nodeIds = new Set();
for (const [index, node] of nodes.entries()) {
  const prefix = `research/ontology/graph.json: nodes[${index}]`;
  if (!node.id || !/^concept:[a-z0-9][a-z0-9-]+$/u.test(node.id)) {
    report.error(`${prefix}: invalid concept id ${JSON.stringify(node.id)}`);
  } else if (nodeIds.has(node.id)) report.error(`${prefix}: duplicate node id ${node.id}`);
  else nodeIds.add(node.id);
  if (!nodeTypes.has(node.type)) report.error(`${prefix}: unknown node type ${JSON.stringify(node.type)}`);
  if (!node.label_ja || !node.description_ja) {
    report.error(`${prefix}: label_ja and description_ja are required`);
  }
  if (!Array.isArray(node.source_ids) || node.source_ids.length === 0) {
    report.error(`${prefix}: externally defined concept requires source_ids`);
  } else {
    for (const sourceId of node.source_ids) {
      if (!sourceById.has(sourceId)) report.error(`${prefix}: unknown source_id ${sourceId}`);
    }
  }
}

const relationIds = new Set();
for (const [index, relation] of relations.entries()) {
  const prefix = `research/ontology/graph.json: relations[${index}]`;
  if (!relation.id || !/^relation:[a-z0-9][a-z0-9-]+$/u.test(relation.id)) {
    report.error(`${prefix}: invalid relation id ${JSON.stringify(relation.id)}`);
  } else if (relationIds.has(relation.id)) report.error(`${prefix}: duplicate relation id ${relation.id}`);
  else relationIds.add(relation.id);
  if (!relationTypes.has(relation.type)) {
    report.error(`${prefix}: unknown relation type ${JSON.stringify(relation.type)}`);
  }
  if (!nodeById.has(relation.from)) report.error(`${prefix}: unknown from node ${relation.from}`);
  if (!nodeById.has(relation.to)) report.error(`${prefix}: unknown to node ${relation.to}`);
  if (!Array.isArray(relation.source_ids) || relation.source_ids.length === 0) {
    report.error(`${prefix}: relation requires source_ids`);
  } else {
    for (const sourceId of relation.source_ids) {
      if (!sourceById.has(sourceId)) report.error(`${prefix}: unknown source_id ${sourceId}`);
    }
  }
}

const evidenceClasses = new Set([
  "official",
  "research",
  "measured",
  "inference",
  "judgment",
]);
const claimStatuses = new Set(["draft", "reviewed", "stale", "disputed"]);
const claimIds = new Set();
for (const claim of claims) {
  const prefix = `${displayPath(claim._path)}: ${claim.id ?? "(missing id)"}`;
  if (!claim.id || !/^claim:[a-z0-9][a-z0-9-]+$/u.test(claim.id)) {
    report.error(`${prefix}: invalid claim id`);
  } else if (claimIds.has(claim.id)) report.error(`${prefix}: duplicate claim id`);
  else claimIds.add(claim.id);
  if (!claim.text_ja || typeof claim.text_ja !== "string") report.error(`${prefix}: text_ja is required`);
  if (!evidenceClasses.has(claim.evidence_class)) {
    report.error(`${prefix}: invalid evidence_class ${JSON.stringify(claim.evidence_class)}`);
  }
  if (!claimStatuses.has(claim.status)) {
    report.error(`${prefix}: invalid status ${JSON.stringify(claim.status)}`);
  }
  for (const field of ["source_ids", "concept_ids", "locators", "report_paths", "derived_from"]) {
    if (!Array.isArray(claim[field])) report.error(`${prefix}: ${field} must be an array`);
  }
  if (
    (claim.evidence_class === "official" || claim.evidence_class === "research") &&
    claim.source_ids?.length === 0
  ) {
    report.error(`${prefix}: ${claim.evidence_class} claim requires source_ids`);
  }
  if (claim.evidence_class === "measured" && claim.report_paths?.length === 0) {
    report.error(`${prefix}: measured claim requires report_paths`);
  }
  for (const sourceId of claim.source_ids ?? []) {
    if (!sourceById.has(sourceId)) report.error(`${prefix}: unknown source_id ${sourceId}`);
  }
  for (const conceptId of claim.concept_ids ?? []) {
    if (!nodeById.has(conceptId)) report.error(`${prefix}: unknown concept_id ${conceptId}`);
  }
  for (const reportPath of claim.report_paths ?? []) {
    if (!(await exists(fromRoot(reportPath)))) report.error(`${prefix}: missing report ${reportPath}`);
  }
  for (const locator of claim.locators ?? []) {
    if (!locator || typeof locator !== "object" || !locator.kind) {
      report.error(`${prefix}: invalid locator`);
      continue;
    }
    if (locator.path) {
      const path = fromRoot(locator.path);
      if (!(await exists(path))) {
        report.error(`${prefix}: locator path does not exist: ${locator.path}`);
      } else if (locator.anchor) {
        const text = await readFile(path, "utf8");
        if (!text.includes(locator.anchor)) {
          report.error(`${prefix}: locator anchor not found in ${locator.path}: ${locator.anchor}`);
        }
      }
    }
  }
}

for (const claim of claims) {
  const prefix = `${displayPath(claim._path)}: ${claim.id}`;
  for (const parentId of claim.derived_from ?? []) {
    if (!claimIds.has(parentId)) report.error(`${prefix}: unknown derived_from claim ${parentId}`);
  }
}

report.info(
  `${nodes.length} concept(s), ${relations.length} relation(s), ${claims.length} claim(s) across ${claimFiles.length} file(s)`,
);
report.finish();
