import { createHash } from "node:crypto";
import { Router } from "express";
import { AdminCourseSkillUpdateSchema, AdminProgramImportSchema, CareerSchema } from "@tracepath/shared";
import { AuditLogModel, CareerModel, CourseModel, CourseSkillModel, FeedbackModel, ProgramModel, SkillModel } from "../models/index.js";
import { requireAdmin, requireAuth } from "../http/middleware.js";
import { HttpError } from "../http/errors.js";
import type { DataRepository, JsonRecord } from "../types.js";
import { featureFlags } from "../services/features.js";

const record = (value: unknown): JsonRecord => {
  const parsed = value && typeof value === "object" ? JSON.parse(JSON.stringify(value)) as JsonRecord : {};
  delete parsed._id;
  delete parsed.__v;
  delete parsed.dataVersion;
  return parsed;
};

async function bumpDataVersion(): Promise<string> {
  const [programs, skills, mappings, careers] = await Promise.all([
    ProgramModel.find().lean().exec(), SkillModel.find().lean().exec(), CourseSkillModel.find().lean().exec(), CareerModel.find().lean().exec(),
  ]);
  const sort = (items: unknown[], key: (item: JsonRecord) => string) => items.map(record).sort((a, b) => key(a).localeCompare(key(b)));
  const snapshot = {
    programs: sort(programs, (item) => String(item.slug)),
    skills: sort(skills, (item) => String(item.id)),
    courseSkills: sort(mappings, (item) => `${item.courseId}:${item.skillId}`),
    careers: sort(careers, (item) => String(item.slug)),
  };
  const version = createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
  await ProgramModel.db?.collection("_metadata").replaceOne({ key: "dataVersion" }, { key: "dataVersion", value: version }, { upsert: true });
  return version;
}

async function audit(actorId: string, action: string, target: string, before: unknown, after: unknown) {
  await AuditLogModel.create({ actorId, action, target, before: before ?? null, after: after ?? null });
}

export function adminRouter(repository: DataRepository): Router {
  const router = Router();
  router.use((_request, _response, next) => featureFlags.adminConsole ? next() : next(new HttpError(404, "NOT_FOUND", "Route not found.")));
  router.use(requireAuth(repository), requireAdmin);
  router.use((_request, response, next) => { response.setHeader("Cache-Control", "private, no-store"); next(); });

  router.post("/programs/import", async (request, response) => {
    const { program, dryRun } = AdminProgramImportSchema.parse(request.body);
    const current = await ProgramModel.findOne({ slug: program.slug }).lean().exec();
    const before = current ? record(current) : null;
    const changedFields = [...new Set([...Object.keys(before ?? {}), ...Object.keys(program)])]
      .filter((key) => key !== "dataVersion" && JSON.stringify(before?.[key]) !== JSON.stringify((program as unknown as JsonRecord)[key]))
      .sort();
    if (!dryRun) {
      const saved = await ProgramModel.findOneAndUpdate({ slug: program.slug }, { $set: program }, { upsert: true, new: true, runValidators: true }).lean().exec();
      const after = record(saved);
      const dataVersion = await bumpDataVersion();
      await audit(request.authUser!.id, current ? "program.update" : "program.import", `program:${program.slug}`, before, after);
      response.json({ dryRun, created: !current, changedFields, dataVersion });
      return;
    }
    response.json({ dryRun, exists: Boolean(current), created: !current, changedFields, before, after: program });
  });

  router.put("/course-skills", async (request, response) => {
    const input = AdminCourseSkillUpdateSchema.parse(request.body);
    const ids = [...new Set(input.mappings.flatMap((item) => [item.courseId, item.skillId]))];
    const [courses, skills] = await Promise.all([CourseModel.find({ slug: { $in: input.mappings.map((item) => item.courseId) } }).lean().exec(), SkillModel.find({ id: { $in: input.mappings.map((item) => item.skillId) } }).lean().exec()]);
    const knownCourses = new Set(courses.map((item) => item.slug));
    const knownSkills = new Set(skills.map((item) => item.id));
    const invalid = input.mappings.find((item) => !knownCourses.has(item.courseId) || !knownSkills.has(item.skillId));
    if (invalid) throw new HttpError(400, "UNKNOWN_MAPPING_REFERENCE", "Each mapping must refer to a course and skill in the catalogue.", { courseId: invalid.courseId, skillId: invalid.skillId });
    const beforeRows = await CourseSkillModel.find({ $or: input.mappings.map(({ courseId, skillId }) => ({ courseId, skillId })) }).lean().exec();
    const before = beforeRows.map(record);
    for (const mapping of input.mappings) {
      const update = { ...mapping };
      if (input.reviewed) {
        update.reviewStatus = "reviewed";
        update.reviewedBy = request.authUser!.id;
        update.reviewedAt = new Date().toISOString();
      } else {
        update.reviewStatus = "draft";
        delete update.reviewedBy;
        delete update.reviewedAt;
      }
      await CourseSkillModel.findOneAndUpdate({ courseId: mapping.courseId, skillId: mapping.skillId }, {
        $set: update,
        ...(!input.reviewed ? { $unset: { reviewedBy: 1, reviewedAt: 1 } } : {}),
      }, { upsert: true, new: true, runValidators: true }).exec();
    }
    const afterRows = await CourseSkillModel.find({ $or: input.mappings.map(({ courseId, skillId }) => ({ courseId, skillId })) }).lean().exec();
    const dataVersion = await bumpDataVersion();
    await audit(request.authUser!.id, input.reviewed ? "course-skill.review" : "course-skill.update", `course-skills:${ids.join(",")}`, before, afterRows.map(record));
    response.json({ updated: input.mappings.length, reviewed: input.reviewed, dataVersion, mappings: afterRows.map(record) });
  });

  router.put("/careers/:slug", async (request, response) => {
    const career = CareerSchema.parse(request.body);
    if (career.slug !== request.params.slug) throw new HttpError(400, "SLUG_MISMATCH", "The career slug in the body must match the route.");
    const current = await CareerModel.findOne({ slug: career.slug }).lean().exec();
    if (!current) throw new HttpError(404, "CAREER_NOT_FOUND", "Career profile not found.");
    const before = record(current);
    const updated = await CareerModel.findOneAndUpdate({ slug: career.slug }, { $set: career }, { new: true, runValidators: true }).lean().exec();
    const after = record(updated);
    const dataVersion = await bumpDataVersion();
    await audit(request.authUser!.id, "career.update", `career:${career.slug}`, before, after);
    response.json({ career: after, dataVersion });
  });

  router.get("/data-report", async (_request, response) => {
    const [programs, skills, mappings, careers] = await Promise.all([ProgramModel.find().lean().exec(), SkillModel.find().lean().exec(), CourseSkillModel.find().lean().exec(), CareerModel.find().lean().exec()]);
    const flaggedCourses = programs.flatMap((program) => (program.courses as JsonRecord[]).filter((course) => course.needsReview || course.semester === null || course.creditHours === null).map((course) => ({ programSlug: program.slug, title: course.title, semester: course.semester, creditHours: course.creditHours, needsReview: course.needsReview ?? false })));
    response.json({
      dataVersion: await repository.getDataVersion(),
      programs: { total: programs.length, needsReview: programs.filter((item) => item.dataConfidence !== "verified").length, flaggedCourses },
      skills: { total: skills.length, draft: skills.filter((item) => item.reviewStatus === "draft").length },
      courseSkills: { total: mappings.length, draft: mappings.filter((item) => item.reviewStatus === "draft").length },
      careers: { total: careers.length, draft: careers.filter((item) => item.reviewStatus === "draft").length },
    });
  });

  router.get("/feedback", async (_request, response) => {
    const feedback = await FeedbackModel.find().sort({ createdAt: -1 }).limit(200).lean().exec();
    const ratings = feedback.map((item) => item.rating);
    response.json({ total: feedback.length, averageRating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null, agreementRate: feedback.length ? feedback.filter((item) => item.agrees).length / feedback.length : null, entries: feedback.map(record) });
  });

  router.get("/course-skills", async (_request, response) => {
    const mappings = await CourseSkillModel.find().sort({ courseId: 1, skillId: 1 }).lean().exec();
    response.json(mappings.map(record));
  });

  router.get("/audit", async (_request, response) => {
    const entries = await AuditLogModel.find().sort({ createdAt: -1 }).limit(100).lean().exec();
    response.json(entries.map(record));
  });
  return router;
}
