import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { recommend } from "./src/index.js";
import type { Career, CourseSkillMapping, EngineDataset, Program } from "./src/types.js";

const read = <T>(url: URL): T => JSON.parse(readFileSync(fileURLToPath(url), "utf8")) as T;
const slug = (value: string) => value.toLowerCase().replace(/\s*\(elective\)$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const program = read<Program>(new URL("../../data/seed/programs/bs-embedded-systems.json", import.meta.url));
const skills = read<EngineDataset["skills"]>(new URL("../../data/seed/skills.json", import.meta.url));
const careers = read<Career[]>(new URL("../../data/seed/careers.json", import.meta.url));
const rows = read<{ courseTitle: string; mappings: { skillId: string; contribution: number; rationale: string }[] }[]>(new URL("../../data/seed/course-skills.json", import.meta.url));
const courseSkills: CourseSkillMapping[] = rows.flatMap((row) => row.mappings.map((item) => ({ courseId: slug(row.courseTitle), ...item })));
const dataset: EngineDataset = { program, skills, careers, courseSkills };
const student = {
  programSlug: program.slug,
  currentSemester: 4,
  courseStatus: Object.fromEntries(program.courses.filter((course) => course.semester !== null && course.semester < 4).map((course) => [slug(course.title), "completed" as const])),
  selectedElectives: [],
  selfSkills: [],
};
const samples = 100;
const start = performance.now();
for (let i = 0; i < samples; i += 1) recommend(student, dataset);
const elapsed = performance.now() - start;
console.log(`Ranked ${careers.length} careers ${samples} times; average ${(elapsed / samples).toFixed(3)} ms per ranking.`);
