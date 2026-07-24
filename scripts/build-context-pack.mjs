#!/usr/bin/env node
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { argv } from "node:process";
import { fromRoot, readJson } from "./lib/fs-utils.mjs";
import {
  loadClaims,
  loadKnowledgeGraph,
  loadRegistry,
} from "./lib/knowledge-utils.mjs";

const id = argv[2];
if (!id || !/^[a-z0-9][a-z0-9-]+$/u.test(id)) {
  console.error("Usage: node scripts/build-context-pack.mjs <context-id>");
  process.exit(1);
}

const definition = await readJson(fromRoot(`research/contexts/definitions/${id}.json`));
if (definition.id !== id) throw new Error(`Definition id ${definition.id} does not match filename ${id}`);

const { sourceById } = await loadRegistry();
const { relations, nodeById } = await loadKnowledgeGraph();
const { claimById } = await loadClaims();
const selectedConceptIds = new Set(definition.concept_ids);
const selectedClaims = definition.claim_ids.map((claimId) => {
  const claim = claimById.get(claimId);
  if (!claim) throw new Error(`Unknown claim_id: ${claimId}`);
  return claim;
});
if (selectedClaims.length > definition.constraints.max_claims) {
  throw new Error(`Selected ${selectedClaims.length} claims; maximum is ${definition.constraints.max_claims}`);
}

const selectedRelations = definition.constraints.include_relation_evidence
  ? relations.filter(
      (relation) =>
        selectedConceptIds.has(relation.from) && selectedConceptIds.has(relation.to),
    )
  : [];
const questionsPath = fromRoot(`research/topics/${definition.topic}/questions.md`);
const questionText = await readFile(questionsPath, "utf8");
const unresolved = questionText
  .split(/\r?\n/u)
  .filter((line) => /^\s*-\s+\[\s\]\s+/u.test(line))
  .map((line) => line.replace(/^\s*-\s+\[\s\]\s+/u, ""));

const lines = [
  `# ${definition.title}`,
  "",
  "> Generated Context Pack. Edit definitions, knowledge, research, or reports instead of this file.",
  "",
  "## 問い",
  "",
  definition.question,
  "",
  "## Evidence boundary",
  "",
  "- `official` / `research`: Source IDとlocatorを確認する",
  "- `measured`: reportと再現条件を確認する",
  "- `inference` / `judgment`: 外部事実として書かない",
  "- このpackにない原文断片を、確認せず補完しない",
  "",
  "## Sources",
  "",
  "| Source ID | Authority | Status | Title |",
  "|---|---|---|---|",
];

for (const sourceId of definition.source_ids) {
  const source = sourceById.get(sourceId);
  if (!source) throw new Error(`Unknown source_id: ${sourceId}`);
  lines.push(`| \`${source.id}\` | ${source.authority} | ${source.status} | ${source.title} |`);
}

lines.push("", "## Concepts", "");
for (const conceptId of definition.concept_ids) {
  const concept = nodeById.get(conceptId);
  if (!concept) throw new Error(`Unknown concept_id: ${conceptId}`);
  lines.push(
    `### ${concept.label_ja}`,
    "",
    concept.description_ja,
    "",
    `- Concept ID: \`${concept.id}\``,
    `- Sources: ${concept.source_ids.map((sourceId) => `\`${sourceId}\``).join(", ")}`,
    "",
  );
}

lines.push("## Relations", "");
if (selectedRelations.length === 0) lines.push("- 選択されたConcept間のRelationなし", "");
for (const relation of selectedRelations) {
  lines.push(
    `- \`${relation.from}\` — **${relation.type}** → \`${relation.to}\` (${relation.source_ids
      .map((sourceId) => `\`${sourceId}\``)
      .join(", ")})`,
  );
}

lines.push("", "## Claims", "");
for (const claim of selectedClaims) {
  lines.push(
    `### ${claim.id}`,
    "",
    claim.text_ja,
    "",
    `- Evidence class: \`${claim.evidence_class}\``,
    `- Status: \`${claim.status}\``,
    `- Sources: ${claim.source_ids.length ? claim.source_ids.map((sourceId) => `\`${sourceId}\``).join(", ") : "なし"}`,
    `- Concepts: ${claim.concept_ids.map((conceptId) => `\`${conceptId}\``).join(", ")}`,
  );
  for (const locator of claim.locators) {
    lines.push(
      `- Locator: ${locator.kind}${locator.path ? ` — \`${locator.path}\`` : ""}${locator.anchor ? ` — ${locator.anchor}` : ""}`,
    );
  }
  for (const reportPath of claim.report_paths) lines.push(`- Report: \`${reportPath}\``);
  lines.push("");
}

lines.push("## Reports and decisions", "");
for (const reportPath of definition.report_paths) lines.push(`- \`${reportPath}\``);

lines.push("", "## 未解決の問い", "");
if (unresolved.length === 0) lines.push("- なし。公開前に問いが閉じた根拠を確認する。");
else for (const question of unresolved) lines.push(`- ${question}`);

lines.push(
  "",
  "## 執筆時の制約",
  "",
  "- Claimを滑らかな一般論へ薄めず、操作・結果・失敗・判断へ接続する",
  "- Source IDだけでなく、必要ならlocatorと原典を再確認する",
  "- Context Packに反証がないことを、反証が存在しない証拠にしない",
  "- 公開原稿へcorpusの全文や作業訳をそのまま移さない",
  "",
);

const outputDirectory = fromRoot("research/contexts/generated");
await mkdir(outputDirectory, { recursive: true });
const output = fromRoot(`research/contexts/generated/${id}.md`);
await writeFile(output, lines.join("\n"), "utf8");
console.log(`Wrote research/contexts/generated/${id}.md`);
