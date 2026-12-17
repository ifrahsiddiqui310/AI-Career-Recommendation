import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Career, CourseSkillMapping, EngineDataset, Program } from "../src/types.js";

const json = <T>(url: URL): T => JSON.parse(readFileSync(fileURLToPath(url), "utf8")) as T;
const courseId = (title: string) => title.toLowerCase().replace(/\s*\(elective\)$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const program = json<Program>(new URL("../../../data/seed/programs/bs-embedded-systems.json", import.meta.url));
const skills = json<EngineDataset["skills"]>(new URL("../../../data/seed/skills.json", import.meta.url));
const careerData = json<Career[]>(new URL("../../../data/seed/careers.json", import.meta.url));
const mapRows = json<{ courseTitle: string; mappings: { skillId: string; contribution: number; rationale: string }[] }[]>(
  new URL("../../../data/seed/course-skills.json", import.meta.url),
);
const courseSkills: CourseSkillMapping[] = mapRows.flatMap((row) =>
  row.mappings.map((mapping) => ({ courseId: courseId(row.courseTitle), ...mapping })),
);

export const dataset: EngineDataset = { program, skills, courseSkills, careers: careerData };
