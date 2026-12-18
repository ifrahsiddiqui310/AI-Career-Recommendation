import { readFileSync } from 'node:fs';
import { Router } from 'express';
import { z } from 'zod';
import { CourseIdeasByProgramSchema } from '@tracepath/shared';
import type { DataRepository } from '../types.js';
import { HttpError } from '../http/errors.js';
import { featureFlags } from '../services/features.js';

const SlugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
// Browser-only caching. A shared cache (Vercel's edge in front of this API) would keep
// serving an empty pre-seed catalogue, or pre-edit admin data, long after it changed.
const cache = 'private, max-age=60';
const courseIdeasByProgram = CourseIdeasByProgramSchema.parse(
  JSON.parse(
    readFileSync(
      new URL('../../../../data/suggestions/course-ideas.json', import.meta.url),
      'utf8',
    ),
  ),
);
const courseIdeasNotice =
  'These are brainstorming ideas, not confirmed UOL course offerings. They have no semester or credit-hour values, are not part of the official roadmap, and never affect recommendation scores.';

export function catalogueRouter(repository: DataRepository): Router {
  const router = Router();
  router.get('/features', (_request, response) => response.json(featureFlags));
  router.get('/health', async (_request, response) => {
    response.json({ status: 'ok', dataVersion: await repository.getDataVersion() });
  });
  router.get('/programs', async (_request, response) => {
    response.setHeader('Cache-Control', cache);
    response.json(await repository.getPrograms());
  });
  router.get('/programs/:slug', async (request, response) => {
    const slug = SlugSchema.parse(request.params.slug);
    const program = await repository.getProgram(slug);
    if (!program) throw new HttpError(404, 'NOT_FOUND', 'Program not found.');
    response.setHeader('Cache-Control', cache);
    response.json(program);
  });
  router.get('/programs/:slug/course-ideas', async (request, response) => {
    const slug = SlugSchema.parse(request.params.slug);
    const program = await repository.getProgram(slug);
    if (!program) throw new HttpError(404, 'NOT_FOUND', 'Program not found.');
    response.setHeader('Cache-Control', cache);
    response.json({
      programSlug: slug,
      status: 'suggested_not_official',
      notice: courseIdeasNotice,
      ideas: Object.prototype.hasOwnProperty.call(courseIdeasByProgram, slug)
        ? courseIdeasByProgram[slug]
        : [],
    });
  });
  router.get('/skills', async (_request, response) => {
    response.setHeader('Cache-Control', cache);
    response.json(await repository.getSkills());
  });
  router.get('/careers', async (_request, response) => {
    response.setHeader('Cache-Control', cache);
    response.json(await repository.getCareers());
  });
  router.get('/careers/:slug', async (request, response) => {
    const slug = SlugSchema.parse(request.params.slug);
    const career = await repository.getCareer(slug);
    if (!career) throw new HttpError(404, 'NOT_FOUND', 'Career not found.');
    response.setHeader('Cache-Control', cache);
    response.json(career);
  });
  return router;
}
