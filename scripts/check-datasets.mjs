#!/usr/bin/env node
import { extname } from "node:path";
import {
  createReporter,
  displayPath,
  fromRoot,
  readJson,
  readJsonl,
  walkFiles,
} from "./lib/fs-utils.mjs";

const report = createReporter("datasets");
const datasetFiles = await walkFiles(fromRoot("datasets"), (path) => extname(path) === ".jsonl" && !displayPath(path).includes("/annotations/"));
const annotationFiles = await walkFiles(fromRoot("datasets/annotations"), (path) => extname(path) === ".jsonl");
const idsByFile = new Map();
const allCandidateIds = new Set();
const adjudicatedIds = new Set();

for (const path of datasetFiles) {
  let records;
  try { records = await readJsonl(path); }
  catch (error) { report.error(error.message); continue; }
  const localIds = new Set();
  for (const [index, item] of records.entries()) {
    const prefix = `${displayPath(path)}:${index + 1}`;
    if (!item || typeof item !== "object" || Array.isArray(item)) { report.error(`${prefix}: item must be object`); continue; }
    if (typeof item.id !== "string" || !/^[a-z0-9][a-z0-9-]+$/u.test(item.id)) report.error(`${prefix}: invalid id`);
    if (localIds.has(item.id)) report.error(`${prefix}: duplicate id ${item.id}`);
    localIds.add(item.id);
    if (!item.input || typeof item.input !== "object") { report.error(`${prefix}: missing input`); continue; }
    const { input } = item;
    if (typeof input.question !== "string" || !input.question.trim()) report.error(`${prefix}: missing question`);
    if (typeof input.answer !== "string") report.error(`${prefix}: answer must be string`);
    if (!Array.isArray(input.rubric) || input.rubric.length === 0) report.error(`${prefix}: rubric must be non-empty array`);
    const rubricIds = new Set();
    let points = 0;
    for (const criterion of Array.isArray(input.rubric) ? input.rubric : []) {
      if (typeof criterion.id !== "string" || !criterion.id) report.error(`${prefix}: rubric criterion missing id`);
      else if (rubricIds.has(criterion.id)) report.error(`${prefix}: duplicate criterion id ${criterion.id}`);
      else rubricIds.add(criterion.id);
      if (!Number.isFinite(criterion.points) || criterion.points < 0) report.error(`${prefix}: invalid points for ${criterion.id}`);
      else points += criterion.points;
    }
    if (!Number.isFinite(input.max_score) || input.max_score < 0) report.error(`${prefix}: invalid max_score`);
    else if (Math.abs(points - input.max_score) > 1e-9) report.error(`${prefix}: rubric points ${points} != max_score ${input.max_score}`);
    if (!item.metadata || item.metadata.synthetic !== true) report.warn(`${prefix}: demo data should explicitly set metadata.synthetic=true`);

    const isReference = item.lifecycle_status === "adjudicated" || item.lifecycle_status === "regression" || item.lifecycle_status === "holdout";
    if (isReference && !item.expected_output) report.error(`${prefix}: ${item.lifecycle_status} item needs expected_output`);
    if (item.expected_output) {
      const expected = item.expected_output;
      if (!Number.isFinite(expected.score) || expected.score < 0 || expected.score > input.max_score) report.error(`${prefix}: invalid expected score`);
      if (!Array.isArray(expected.criterion_results)) report.error(`${prefix}: missing expected criterion_results`);
      else {
        const sum = expected.criterion_results.reduce((total, criterion) => total + Number(criterion.awarded_points ?? Number.NaN), 0);
        if (!Number.isFinite(sum) || Math.abs(sum - expected.score) > 1e-9) report.error(`${prefix}: expected criterion points ${sum} != expected score ${expected.score}`);
        for (const criterion of expected.criterion_results) {
          if (!rubricIds.has(criterion.criterion_id)) report.error(`${prefix}: expected result references unknown criterion ${criterion.criterion_id}`);
        }
      }
    }
    if (displayPath(path).includes("/candidates/")) allCandidateIds.add(item.id);
    if (displayPath(path).includes("/adjudicated/")) adjudicatedIds.add(item.id);
    if (displayPath(path).includes("/regression/") && !adjudicatedIds.has(item.id)) {
      // adjudicated may be processed later; checked again after all files.
    }
  }
  idsByFile.set(displayPath(path), localIds);
  report.info(`${displayPath(path)}: ${records.length} items`);
}

for (const path of annotationFiles) {
  let records;
  try { records = await readJsonl(path); }
  catch (error) { report.error(error.message); continue; }
  const keys = new Set();
  for (const [index, annotation] of records.entries()) {
    const prefix = `${displayPath(path)}:${index + 1}`;
    for (const field of ["case_id", "annotator_id", "rubric_version", "overall_score", "criterion_labels", "comment", "annotation_round", "annotated_at"]) {
      if (!(field in annotation)) report.error(`${prefix}: missing ${field}`);
    }
    const key = `${annotation.case_id}:${annotation.annotator_id}:${annotation.annotation_round}`;
    if (keys.has(key)) report.error(`${prefix}: duplicate annotation ${key}`);
    keys.add(key);
    if (!allCandidateIds.has(annotation.case_id)) report.error(`${prefix}: unknown candidate ${annotation.case_id}`);
  }
  report.info(`${displayPath(path)}: ${records.length} annotations`);
}

const regressionFiles = [...idsByFile.entries()].filter(([path]) => path.includes("/regression/"));
for (const [path, ids] of regressionFiles) {
  for (const id of ids) if (!adjudicatedIds.has(id)) report.error(`${path}: regression case ${id} is not present in adjudicated set`);
}

const manifest = await readJson(fromRoot("datasets/manifests/it-training-v0.1.json"));
if (manifest.counts?.candidates !== allCandidateIds.size) report.error(`manifest candidate count ${manifest.counts?.candidates} != ${allCandidateIds.size}`);
if (manifest.counts?.adjudicated !== adjudicatedIds.size) report.error(`manifest adjudicated count ${manifest.counts?.adjudicated} != ${adjudicatedIds.size}`);
report.finish();
