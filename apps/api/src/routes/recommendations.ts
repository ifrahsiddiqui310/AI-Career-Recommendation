import { Router } from 'express';
import { recommend, simulate } from '@tracepath/engine';
import { SimulationInputSchema, StudentInputSchema } from '@tracepath/shared';
import { HttpError } from '../http/errors.js';
import { optionalAuth } from '../http/middleware.js';
import type { DataRepository } from '../types.js';
import { featureFlags } from '../services/features.js';
import { assertRecommendationAccess } from '../services/recommendation-access.js';

const recommendationIdSchema = /^[a-f\d]{24}$/i;
const toCourseId = (title: string) =>
  title
    .toLowerCase()
    .replace(/\s*\(elective\)$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function validateAgainstDataset(
  input: ReturnType<typeof StudentInputSchema.parse>,
  dataset: NonNullable<Awaited<ReturnType<DataRepository['getEngineDataset']>>>,
): void {
  if (
    dataset.program.durationSemesters &&
    input.currentSemester > dataset.program.durationSemesters
  ) {
    throw new HttpError(
      400,
      'INVALID_SEMESTER',
      "Current semester is outside this program's duration.",
    );
  }
  const courses = new Set(dataset.program.courses.map((course) => toCourseId(course.title)));
  // Elective pools list options that are not always repeated in the semester roadmap,
  // and the intake form offers them, so a selected elective may come from either list.
  const electives = new Set(
    dataset.program.electivePools.flatMap((pool) => pool.courses.map(toCourseId)),
  );
  const skills = new Set(dataset.skills.map((skill) => skill.id));
  const unknownCourse =
    Object.keys(input.courseStatus).find((id) => !courses.has(id)) ??
    input.selectedElectives.find((id) => !courses.has(id) && !electives.has(id));
  if (unknownCourse)
    throw new HttpError(
      400,
      'UNKNOWN_COURSE',
      `Course ${unknownCourse} is not in this program roadmap.`,
    );
  const unknownSkill =
    input.selfSkills.find((skill) => !skills.has(skill.skillId))?.skillId ??
    input.interests?.find((interest) => interest.skillId && !skills.has(interest.skillId))?.skillId;
  if (unknownSkill)
    throw new HttpError(
      400,
      'UNKNOWN_SKILL',
      `Skill ${unknownSkill} is not in the skill catalogue.`,
    );
  const unknownGrade = Object.keys(input.gradeBand ?? {}).find((id) => !courses.has(id));
  if (unknownGrade)
    throw new HttpError(
      400,
      'UNKNOWN_COURSE',
      `Grade supplied for unknown course ${unknownGrade}.`,
    );
}

export function recommendationsRouter(repository: DataRepository): Router {
  const router = Router();

  router.post('/recommendations', optionalAuth(repository), async (request, response) => {
    const input = StudentInputSchema.parse(request.body);
    const dataset = await repository.getEngineDataset(input.programSlug);
    if (!dataset) throw new HttpError(404, 'PROGRAM_NOT_FOUND', 'Program not found.');
    validateAgainstDataset(input, dataset);
    const recommendation = recommend(input, dataset);
    const dataVersion = await repository.getDataVersion();
    if (!dataVersion)
      throw new HttpError(503, 'DATA_NOT_READY', 'Recommendation data is not ready yet.');
    const recommendationId = await repository.createRecommendation({
      ...(request.authUser ? { userId: request.authUser.id } : {}),
      profileSnapshot: input,
      engineVersion: recommendation.engineVersion,
      dataVersion,
      results: recommendation.results,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });
    response.status(201).json({
      id: recommendationId,
      programSlug: recommendation.programSlug,
      engineVersion: recommendation.engineVersion,
      dataVersion,
      results: recommendation.results,
    });
  });

  router.get('/recommendations/:id', optionalAuth(repository), async (request, response) => {
    const id = request.params.id;
    if (typeof id !== 'string' || !recommendationIdSchema.test(id))
      throw new HttpError(404, 'NOT_FOUND', 'Recommendation not found.');
    const recommendation = await repository.getRecommendation(id);
    if (!recommendation) throw new HttpError(404, 'NOT_FOUND', 'Recommendation not found.');
    assertRecommendationAccess(recommendation, request.authUser?.id);
    const expiresAt = new Date(String(recommendation.expiresAt));
    if (!Number.isFinite(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) {
      throw new HttpError(404, 'NOT_FOUND', 'Recommendation not found.');
    }
    const snapshot = recommendation.profileSnapshot;
    const programSlug =
      typeof snapshot === 'object' &&
      snapshot !== null &&
      'programSlug' in snapshot &&
      typeof snapshot.programSlug === 'string'
        ? snapshot.programSlug
        : undefined;
    response.setHeader('Cache-Control', 'private, no-store');
    response.json({
      id,
      ...(programSlug ? { programSlug } : {}),
      profileSnapshot: recommendation.profileSnapshot,
      engineVersion: recommendation.engineVersion,
      dataVersion: recommendation.dataVersion,
      results: recommendation.results,
      createdAt: recommendation.createdAt,
      expiresAt: recommendation.expiresAt,
    });
  });

  router.delete('/recommendations/:id', optionalAuth(repository), async (request, response) => {
    const id = request.params.id;
    if (typeof id !== 'string' || !recommendationIdSchema.test(id))
      throw new HttpError(404, 'NOT_FOUND', 'Recommendation not found.');
    const recommendation = await repository.getRecommendation(id);
    if (!recommendation) throw new HttpError(404, 'NOT_FOUND', 'Recommendation not found.');
    assertRecommendationAccess(recommendation, request.authUser?.id);
    if (!(await repository.deleteRecommendation(id))) {
      throw new HttpError(404, 'NOT_FOUND', 'Recommendation not found.');
    }
    response.status(204).end();
  });

  router.post('/recommendations/simulate', async (request, response) => {
    if (!featureFlags.whatIf) throw new HttpError(404, 'NOT_FOUND', 'Route not found.');
    const { student, actions } = SimulationInputSchema.parse(request.body);
    const dataset = await repository.getEngineDataset(student.programSlug);
    if (!dataset) throw new HttpError(404, 'PROGRAM_NOT_FOUND', 'Program not found.');
    validateAgainstDataset(student, dataset);
    try {
      response.json({ deltas: simulate(student, actions, dataset) });
    } catch (error) {
      throw new HttpError(
        400,
        'INVALID_ACTION',
        error instanceof Error ? error.message : 'Simulation action is invalid.',
      );
    }
  });

  return router;
}
