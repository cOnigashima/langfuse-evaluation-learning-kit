#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { extname, relative, resolve, sep } from "node:path";
import {
  createReporter,
  displayPath,
  exists,
  fromRoot,
  readJson,
  walkFiles,
} from "./lib/fs-utils.mjs";
import { loadRegistry } from "./lib/knowledge-utils.mjs";

const report = createReporter("source materials");
const { sourceById } = await loadRegistry();
const manifestFiles = await walkFiles(
  fromRoot("research/sources/materials"),
  (path) => extname(path) === ".json" && path.endsWith("/manifest.json"),
);
const manifestSourceIds = new Map();
const artifactIds = new Map();
const artifactPaths = new Map();
const datePattern = /^\d{4}-\d{2}-\d{2}$/u;
const hashPattern = /^[a-f0-9]{64}$/u;
const captureStatuses = new Set([
  "planned",
  "captured",
  "partial",
  "not-stored",
  "stale",
]);
const rightsStatuses = new Set(["allowed", "restricted", "unassessed"]);
const artifactRoles = new Set([
  "original",
  "snapshot",
  "transcript",
  "extracted-text",
  "translation",
  "annotation",
]);
const storageScopes = new Set(["public", "private"]);
const projectRoot = fromRoot(".");

function repositoryPath(path) {
  const absolute = resolve(projectRoot, path);
  const rel = relative(projectRoot, absolute).split(sep).join("/");
  return rel.startsWith("../") || rel === ".." ? null : rel;
}

for (const path of manifestFiles) {
  const manifest = await readJson(path);
  const label = displayPath(path);
  if (manifest.schema_version !== 1) report.error(`${label}: schema_version must be 1`);
  if (!sourceById.has(manifest.source_id)) {
    report.error(`${label}: unknown source_id ${JSON.stringify(manifest.source_id)}`);
  } else if (manifestSourceIds.has(manifest.source_id)) {
    report.error(
      `${label}: duplicate manifest for ${manifest.source_id}; first is ${manifestSourceIds.get(manifest.source_id)}`,
    );
  } else {
    manifestSourceIds.set(manifest.source_id, label);
  }
  if (!captureStatuses.has(manifest.capture_status)) {
    report.error(`${label}: invalid capture_status ${JSON.stringify(manifest.capture_status)}`);
  }

  const rights = manifest.rights;
  if (!rights || typeof rights !== "object" || Array.isArray(rights)) {
    report.error(`${label}: rights must be an object`);
  } else {
    for (const field of ["redistribution", "translation"]) {
      if (!rightsStatuses.has(rights[field])) {
        report.error(`${label}: rights.${field} has invalid value ${JSON.stringify(rights[field])}`);
      }
    }
    if (typeof rights.basis !== "string") report.error(`${label}: rights.basis must be a string`);
    if (typeof rights.notes !== "string") report.error(`${label}: rights.notes must be a string`);
    if (rights.checked_at != null && !datePattern.test(rights.checked_at)) {
      report.error(`${label}: rights.checked_at must be null or YYYY-MM-DD`);
    }
    if (
      (rights.redistribution === "allowed" || rights.translation === "allowed") &&
      (!rights.basis.trim() || !datePattern.test(rights.checked_at ?? ""))
    ) {
      report.error(`${label}: allowed rights require basis and checked_at`);
    }
  }

  if (!Array.isArray(manifest.artifacts)) {
    report.error(`${label}: artifacts must be an array`);
    continue;
  }
  if (manifest.capture_status === "captured" && manifest.artifacts.length === 0) {
    report.error(`${label}: captured manifest must contain at least one artifact`);
  }
  if (manifest.capture_status === "not-stored" && manifest.artifacts.length > 0) {
    report.error(`${label}: not-stored manifest cannot contain artifacts`);
  }

  const localArtifactIds = new Set();
  for (const [index, artifact] of manifest.artifacts.entries()) {
    const prefix = `${label}: artifacts[${index}]`;
    for (const field of [
      "id",
      "role",
      "path",
      "language",
      "media_type",
      "storage_scope",
      "derived_from",
      "captured_at",
      "sha256",
    ]) {
      if (!(field in artifact)) report.error(`${prefix}: missing ${field}`);
    }
    if (typeof artifact.id !== "string" || !/^[a-z0-9][a-z0-9._-]+$/u.test(artifact.id)) {
      report.error(`${prefix}: invalid id ${JSON.stringify(artifact.id)}`);
    } else {
      if (localArtifactIds.has(artifact.id)) {
        report.error(`${prefix}: duplicate artifact id ${artifact.id} within manifest`);
      }
      localArtifactIds.add(artifact.id);
      const globalId = `${manifest.source_id}:${artifact.id}`;
      if (artifactIds.has(globalId)) report.error(`${prefix}: duplicate global artifact id ${globalId}`);
      else artifactIds.set(globalId, prefix);
    }
    if (!artifactRoles.has(artifact.role)) {
      report.error(`${prefix}: invalid role ${JSON.stringify(artifact.role)}`);
    }
    if (!storageScopes.has(artifact.storage_scope)) {
      report.error(`${prefix}: invalid storage_scope ${JSON.stringify(artifact.storage_scope)}`);
    }
    if (typeof artifact.language !== "string" || !artifact.language) {
      report.error(`${prefix}: language must be a non-empty string`);
    }
    if (typeof artifact.media_type !== "string" || !artifact.media_type.includes("/")) {
      report.error(`${prefix}: media_type must be a MIME type`);
    }
    if (!datePattern.test(artifact.captured_at ?? "")) {
      report.error(`${prefix}: captured_at must be YYYY-MM-DD`);
    }
    if (artifact.sha256 != null && !hashPattern.test(artifact.sha256)) {
      report.error(`${prefix}: sha256 must be null or 64 lowercase hex characters`);
    }
    if (artifact.role === "translation" && !artifact.derived_from) {
      report.error(`${prefix}: translation requires derived_from`);
    }
    if (
      artifact.derived_from &&
      !manifest.artifacts.some((candidate) => candidate.id === artifact.derived_from)
    ) {
      report.error(`${prefix}: derived_from references unknown local artifact ${artifact.derived_from}`);
    }

    const rel = repositoryPath(artifact.path);
    if (!rel) {
      report.error(`${prefix}: path escapes the repository`);
      continue;
    }
    if (artifactPaths.has(rel)) {
      report.error(`${prefix}: artifact path duplicates ${artifactPaths.get(rel)}`);
    } else {
      artifactPaths.set(rel, prefix);
    }
    if (artifact.storage_scope === "public") {
      const expectedPrefix = `research/sources/materials/${manifest.source_id}/public/`;
      if (!rel.startsWith(expectedPrefix)) {
        report.error(`${prefix}: public artifact must be under ${expectedPrefix}`);
      }
      if (rights?.redistribution !== "allowed") {
        report.error(`${prefix}: public artifact requires rights.redistribution=allowed`);
      }
      if (artifact.role === "translation" && rights?.translation !== "allowed") {
        report.error(`${prefix}: public translation requires rights.translation=allowed`);
      }
    } else {
      const expectedPrefix = `research/sources/materials/${manifest.source_id}/private/`;
      if (!rel.startsWith(expectedPrefix)) {
        report.error(`${prefix}: private artifact must be under ${expectedPrefix}`);
      }
    }

    const absolute = fromRoot(rel);
    if (!(await exists(absolute))) {
      if (artifact.storage_scope === "public") report.error(`${prefix}: artifact file does not exist`);
      else report.warn(`${prefix}: local private artifact is not present in this checkout`);
    } else if (artifact.sha256) {
      const actual = createHash("sha256").update(await readFile(absolute)).digest("hex");
      if (actual !== artifact.sha256) {
        report.error(`${prefix}: sha256 mismatch; expected ${artifact.sha256}, got ${actual}`);
      }
    }
  }
}

report.info(
  `${manifestFiles.length} manifest(s), ${artifactIds.size} artifact(s), ${sourceById.size} registered source(s)`,
);
report.finish();
