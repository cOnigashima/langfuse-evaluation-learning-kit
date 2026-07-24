import { extname } from "node:path";
import { fromRoot, readJson, readJsonl, walkFiles } from "./fs-utils.mjs";

export async function loadRegistry() {
  const registry = await readJson(fromRoot("research/sources/registry.json"));
  const sources = Array.isArray(registry.sources) ? registry.sources : [];
  return {
    registry,
    sources,
    sourceById: new Map(sources.map((source) => [source.id, source])),
  };
}

export async function loadClaims() {
  const files = await walkFiles(
    fromRoot("research/ontology/claims"),
    (path) => extname(path) === ".jsonl",
  );
  const claims = [];
  for (const path of files) {
    for (const claim of await readJsonl(path)) claims.push({ ...claim, _path: path });
  }
  return {
    files,
    claims,
    claimById: new Map(claims.map((claim) => [claim.id, claim])),
  };
}

export async function loadKnowledgeGraph() {
  const ontology = await readJson(fromRoot("research/ontology/ontology.json"));
  const graph = await readJson(fromRoot("research/ontology/graph.json"));
  const nodes = Array.isArray(graph.nodes) ? graph.nodes : [];
  const relations = Array.isArray(graph.relations) ? graph.relations : [];
  return {
    ontology,
    graph,
    nodes,
    relations,
    nodeById: new Map(nodes.map((node) => [node.id, node])),
  };
}
