import "dotenv/config";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { MongoClient } from "mongodb";
import { recommend } from "../packages/engine/dist/index.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const evaluationDir = resolve(root, "data/evaluation");
const exportDir = resolve(evaluationDir, "exports");
const readJson = async (path) => JSON.parse(await readFile(resolve(root, path), "utf8"));
const csvCell = (value) => {
  const text = value == null ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};
const toCsv = (header, rows) => [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n") + "\n";

function parseCsvLine(line) {
  const cells = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"' && quoted && line[index + 1] === '"') { value += '"'; index += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) { cells.push(value); value = ""; }
    else value += char;
  }
  cells.push(value);
  return cells;
}

function kendallTau(engineOrder, humanPoints) {
  const common = engineOrder.filter((career) => humanPoints.has(career));
  if (common.length < 2) return null;
  let concordant = 0;
  let discordant = 0;
  for (let left = 0; left < common.length; left += 1) {
    for (let right = left + 1; right < common.length; right += 1) {
      const engineDirection = Math.sign(right - left);
      const humanDirection = Math.sign((humanPoints.get(common[left]) ?? 0) - (humanPoints.get(common[right]) ?? 0));
      if (!humanDirection) continue;
      if (engineDirection === humanDirection) concordant += 1;
      else discordant += 1;
    }
  }
  const pairs = concordant + discordant;
  return pairs ? Number(((concordant - discordant) / pairs).toFixed(4)) : null;
}

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("Set MONGODB_URI before exporting evaluation data.");
const [program, skills, careers, mappingRows, fixtures, humanCsv] = await Promise.all([
  readJson("data/seed/programs/bs-embedded-systems.json"),
  readJson("data/seed/skills.json"),
  readJson("data/seed/careers.json"),
  readJson("data/seed/course-skills.json"),
  readJson("packages/engine/fixtures/bses-golden.json"),
  readFile(resolve(evaluationDir, "human-rankings.csv"), "utf8"),
]);
const courseId = (title) => title.toLowerCase().replace(/\s*\(elective\)$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const dataset = {
  program,
  skills,
  careers,
  courseSkills: mappingRows.flatMap((row) => row.mappings.map((mapping) => ({ courseId: courseId(row.courseTitle), ...mapping }))),
};
const humanLines = humanCsv.replace(/^\uFEFF/, "").trim().split(/\r?\n/).slice(1).filter(Boolean);
const humanRows = humanLines.map((line) => {
  const [fixtureLabel, humanRank1, humanRank2, humanRank3] = parseCsvLine(line);
  return { fixtureLabel, ranks: [humanRank1, humanRank2, humanRank3].filter(Boolean) };
});
const fixtureRows = fixtures.map((fixture) => {
  const ranked = recommend(fixture.input, dataset).results.map((result) => result.careerSlug);
  const reviewers = humanRows.filter((row) => row.fixtureLabel === fixture.label);
  const points = new Map();
  for (const reviewer of reviewers) reviewer.ranks.forEach((slug, index) => points.set(slug, (points.get(slug) ?? 0) + 3 - index));
  const humanOrder = [...points].sort((a, b) => b[1] - a[1]).map(([slug]) => slug);
  return [
    fixture.label,
    fixture.expectedCareerSlug,
    fixture.expectedMatchPercent,
    ranked[0] ?? "",
    reviewers.length,
    humanOrder[0] ?? "",
    reviewers.length && humanOrder.length ? Number(ranked[0] === humanOrder[0]) : "",
    reviewers.length && humanOrder.length ? Number(ranked.slice(0, 3).some((slug) => humanOrder.slice(0, 3).includes(slug))) : "",
    reviewers.length && humanOrder.length ? kendallTau(ranked, points) : "",
  ];
});

await mkdir(exportDir, { recursive: true });
const client = new MongoClient(uri);
try {
  await client.connect();
  const dbName = new URL(uri).pathname.slice(1) || "tracepath";
  const feedback = await client.db(dbName).collection("feedback").find({}, {
    projection: { _id: 0, careerSlug: 1, rating: 1, agrees: 1, createdAt: 1 },
  }).sort({ createdAt: 1 }).toArray();
  const feedbackRows = feedback.map((entry) => [entry.careerSlug, entry.rating, entry.agrees, entry.createdAt?.toISOString?.() ?? ""]);
  await Promise.all([
    writeFile(resolve(exportDir, "feedback.csv"), toCsv(["careerSlug", "rating", "agrees", "createdAt"], feedbackRows), "utf8"),
    writeFile(resolve(exportDir, "gold-set-agreement.csv"), toCsv(["fixtureLabel", "fixtureTargetCareer", "fixtureTargetPercent", "engineTop1", "reviewCount", "humanConsensusTop1", "top1Hit", "top3Hit", "kendallTau"], fixtureRows), "utf8"),
  ]);
  console.log(`Exported ${feedback.length} de-identified feedback rows and ${fixtures.length} fixture comparisons to ${exportDir}`);
} finally {
  await client.close();
}
