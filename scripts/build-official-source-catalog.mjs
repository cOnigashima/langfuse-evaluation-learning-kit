#!/usr/bin/env node
import { readFile, writeFile } from "node:fs/promises";
import { basename, extname, relative } from "node:path";
import { format } from "prettier";
import { exists, fromRoot, parseFrontmatter, walkFiles } from "./lib/fs-utils.mjs";
import { loadRegistry } from "./lib/knowledge-utils.mjs";

const docsRoot = fromRoot("research/sources/materials/LF-GH-002/private/repository-snapshot");
const workshopRoot = fromRoot("research/sources/materials/LF-GH-004/private/repository-snapshot");
const youtubeCatalogPath = fromRoot(
  "research/sources/materials/LF-YT-001/private/channel-videos.json",
);

for (const [label, path] of [
  ["Langfuse docs snapshot", docsRoot],
  ["Langfuse workshop snapshot", workshopRoot],
  ["Langfuse YouTube catalog", youtubeCatalogPath],
]) {
  if (!(await exists(path))) {
    throw new Error(`${label} is missing at ${path}. Capture the private source snapshot first.`);
  }
}

const { registry, sources } = await loadRegistry();

function normalizeUrl(value) {
  const url = new URL(value);
  url.hash = "";
  if (
    (url.hostname === "youtube.com" || url.hostname === "www.youtube.com") &&
    url.pathname === "/watch"
  ) {
    return `https://www.youtube.com/watch?v=${url.searchParams.get("v")}`;
  }
  url.search = "";
  const path = url.pathname === "/" ? "" : url.pathname.replace(/\/+$/u, "");
  return `${url.protocol}//${url.hostname.toLowerCase()}${path}`;
}

const registryByUrl = new Map(sources.map((source) => [normalizeUrl(source.url), source]));

function pageUrlFromContentPath(path) {
  const contentRoot = `${docsRoot}/content`;
  const rel = relative(contentRoot, path).split("/").join("/");
  const withoutExtension = rel.slice(0, -extname(rel).length);
  const segments = withoutExtension.split("/");
  if (segments.at(-1) === "index") segments.pop();
  return `https://langfuse.com/${segments.join("/")}`;
}

function languageFromPath(path) {
  return /(?:\/japan\/|[-_]jp\.|[-_]ja\.)/iu.test(path) ? "ja" : "en";
}

function titleFromText(text, path) {
  const parsed = parseFrontmatter(text);
  if (typeof parsed.data.title === "string" && parsed.data.title.trim()) {
    return parsed.data.title.trim();
  }
  const heading = parsed.body.match(/^#\s+(.+)$/mu);
  return heading?.[1]?.trim() ?? basename(path, extname(path));
}

function registryFields(url) {
  const source = registryByUrl.get(normalizeUrl(url));
  return {
    registry_source_id: source?.id ?? null,
    registry_status: source?.status ?? null,
  };
}

const docsEntries = [];
const contentPaths = await walkFiles(`${docsRoot}/content`, (path) =>
  [".md", ".mdx"].includes(extname(path)),
);
for (const path of contentPaths) {
  const rel = relative(`${docsRoot}/content`, path).split("/").join("/");
  const section = rel.split("/")[0];
  const url = pageUrlFromContentPath(path);
  const snapshotPath = relative(docsRoot, path).split("/").join("/");
  docsEntries.push({
    collection: "langfuse-docs",
    collection_source_id: "LF-GH-002",
    section,
    title: titleFromText(await readFile(path, "utf8"), path),
    url,
    language: languageFromPath(path),
    snapshot_path: snapshotPath,
    captured: true,
    capture_level: "full-text",
    ...registryFields(url),
  });
}

const notebookPaths = await walkFiles(`${docsRoot}/cookbook`, (path) => extname(path) === ".ipynb");
for (const path of notebookPaths) {
  const rel = relative(`${docsRoot}/cookbook`, path).split("/").join("/");
  const url = `https://github.com/langfuse/langfuse-docs/blob/e04e0b2e15d29b8af367dc5f816c4efc88853c3b/cookbook/${rel}`;
  docsEntries.push({
    collection: "langfuse-docs",
    collection_source_id: "LF-GH-002",
    section: "cookbook-notebooks",
    title: basename(path, ".ipynb"),
    url,
    language: languageFromPath(path),
    snapshot_path: `cookbook/${rel}`,
    captured: true,
    capture_level: "source-notebook",
    ...registryFields(url),
  });
}

const workshopEntries = [];
for (const audience of ["learner", "instructor"]) {
  const directory = `${workshopRoot}/docs/${audience}`;
  const paths = await walkFiles(directory, (path) => extname(path) === ".md");
  for (const path of paths) {
    const slug = basename(path, ".md");
    const url = `https://langfuse.com/workshop/${audience}/${slug}`;
    workshopEntries.push({
      collection: "langfuse-workshop",
      collection_source_id: "LF-GH-004",
      section: audience,
      title: titleFromText(await readFile(path, "utf8"), path),
      url,
      language: "en",
      snapshot_path: relative(workshopRoot, path).split("/").join("/"),
      captured: true,
      capture_level: "full-text-and-code",
      ...registryFields(url),
    });
  }
}

const youtube = JSON.parse(await readFile(youtubeCatalogPath, "utf8"));
const youtubeEntries = [];
for (const entry of youtube.entries ?? []) {
  const url = `https://www.youtube.com/watch?v=${entry.id}`;
  const fields = registryFields(url);
  const materialRoot = fields.registry_source_id
    ? fromRoot(`research/sources/materials/${fields.registry_source_id}/private`)
    : null;
  const hasEnglishTranscript =
    materialRoot !== null && (await exists(`${materialRoot}/transcript.en.vtt`));
  const hasJapaneseTranslation =
    materialRoot !== null && (await exists(`${materialRoot}/translation.ja.vtt`));
  youtubeEntries.push({
    collection: "langfuse-youtube",
    collection_source_id: "LF-YT-001",
    section: "videos",
    title: entry.title,
    url,
    language: "en",
    video_id: entry.id,
    duration_seconds: entry.duration ?? null,
    view_count_at_capture: entry.view_count ?? null,
    captured: true,
    capture_level: hasEnglishTranscript ? "subtitles" : "metadata-only",
    has_english_transcript: hasEnglishTranscript,
    has_japanese_translation: hasJapaneseTranslation,
    ...fields,
  });
}

const entries = [...docsEntries, ...workshopEntries, ...youtubeEntries];
const grouped = new Map();
for (const entry of entries) {
  const key = `${entry.collection}:${entry.section}`;
  const current = grouped.get(key) ?? {
    collection: entry.collection,
    section: entry.section,
    discovered: 0,
    captured: 0,
    registered: 0,
    reviewed: 0,
  };
  current.discovered += 1;
  if (entry.captured) current.captured += 1;
  if (entry.registry_source_id) current.registered += 1;
  if (entry.registry_status === "reviewed") current.reviewed += 1;
  grouped.set(key, current);
}

const summary = {
  discovered: entries.length,
  captured: entries.filter((entry) => entry.captured).length,
  registered: entries.filter((entry) => entry.registry_source_id).length,
  reviewed: entries.filter((entry) => entry.registry_status === "reviewed").length,
  capture_levels: Object.fromEntries(
    [...new Set(entries.map((entry) => entry.capture_level))]
      .sort()
      .map((level) => [level, entries.filter((entry) => entry.capture_level === level).length]),
  ),
};

const catalog = {
  schema_version: 1,
  generated_at: new Date().toISOString(),
  registry_updated_at: registry.updated_at,
  snapshots: {
    langfuse_docs: {
      source_id: "LF-GH-002",
      commit: "e04e0b2e15d29b8af367dc5f816c4efc88853c3b",
    },
    langfuse_workshop: {
      source_id: "LF-GH-004",
      commit: "abeaea98c657e1f01c86eeaeecf8647afb07dcb5",
    },
    langfuse_youtube: {
      source_id: "LF-YT-001",
      channel_id: youtube.channel_id ?? null,
    },
  },
  summary,
  groups: [...grouped.values()].sort((a, b) =>
    `${a.collection}:${a.section}`.localeCompare(`${b.collection}:${b.section}`),
  ),
  entries,
};

await writeFile(
  fromRoot("research/sources/official-catalog.json"),
  `${JSON.stringify(catalog, null, 2)}\n`,
  "utf8",
);

const lines = [
  "# Official Source Coverage",
  "",
  "> Generated by `npm run sources:catalog`. The registry remains the source-of-truth for citeable Source IDs; this catalog exposes unregistered coverage gaps.",
  "",
  `- Generated: ${catalog.generated_at}`,
  `- Registry updated: ${registry.updated_at}`,
  `- Discovered: ${summary.discovered}`,
  `- Captured locally: ${summary.captured}`,
  `  - Full text: ${summary.capture_levels["full-text"] ?? 0}`,
  `  - Source notebooks: ${summary.capture_levels["source-notebook"] ?? 0}`,
  `  - Workshop full text and code: ${summary.capture_levels["full-text-and-code"] ?? 0}`,
  `  - YouTube subtitles: ${summary.capture_levels.subtitles ?? 0}`,
  `  - YouTube metadata only: ${summary.capture_levels["metadata-only"] ?? 0}`,
  `- Individually registered: ${summary.registered}`,
  `- Reviewed: ${summary.reviewed}`,
  "",
  "## Coverage by official surface",
  "",
  "| Collection | Section | Discovered | Captured | Registered | Reviewed |",
  "|---|---|---:|---:|---:|---:|",
];

for (const group of catalog.groups) {
  lines.push(
    `| ${group.collection} | ${group.section} | ${group.discovered} | ${group.captured} | ${group.registered} | ${group.reviewed} |`,
  );
}

lines.push(
  "",
  "## Interpretation",
  "",
  "- `captured` は原文、source notebook、字幕、またはmetadataのいずれかがローカルsnapshotにあることを示す。",
  "- YouTubeの `metadata-only` は動画一覧を把握済みという意味であり、字幕や文字起こしの取得済みを意味しない。",
  "- `registered` は個別URLが `registry.json` のSource IDを持つことを示す。",
  "- 未登録itemもcollection Source IDと `snapshot_path` で原文へ戻れる。記事のClaimに使う時点で個別Sourceへ昇格する。",
  "- Source cardは全件には作らない。理解・比較・執筆で繰り返し使う資料だけをreviewする。",
  "",
  "## Learning and publishing order",
  "",
  "1. AcademyでAI engineering loopの概念をつかむ。",
  "2. Workshopを実行し、操作・結果・失敗を自分のreportへ残す。",
  "3. GuidesとCookbookで個別課題の実装パターンを増やす。",
  "4. Docsでcurrent behaviorとdata modelを確認する。",
  "5. Blogで設計意図、変化、実務上の示唆を補う。",
  "6. Libraryと論文検索でLangfuse外の反証・比較・研究知見を加える。",
  "",
);

const coverageMarkdown = await format(`${lines.join("\n")}\n`, {
  parser: "markdown",
});
await writeFile(fromRoot("research/sources/COVERAGE.md"), coverageMarkdown, "utf8");

console.log(
  `Wrote official source catalog: ${summary.discovered} discovered, ${summary.registered} registered, ${summary.reviewed} reviewed`,
);
