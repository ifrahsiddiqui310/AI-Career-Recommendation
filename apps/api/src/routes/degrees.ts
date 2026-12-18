import { Router } from 'express';
import { recommendDegrees } from '@tracepath/engine';
import { DegreeFitInputSchema } from '@tracepath/shared';
import { HttpError } from '../http/errors.js';
import type { DataRepository } from '../types.js';

const degreeFitNotice =
  'Exploratory fit only. Results use current course-to-skill mappings, which still need review; verify degree requirements with UOL. This is not an admissions decision or a guarantee.';

export function degreeRecommendationsRouter(repository: DataRepository): Router {
  const router = Router();

  router.post('/degree-recommendations', async (request, response) => {
    const input = DegreeFitInputSchema.parse(request.body);
    const dataset = await repository.getDegreeFitDataset();
    if (!dataset)
      throw new HttpError(503, 'DATA_NOT_READY', 'Degree recommendation data is not ready yet.');

    const knownSkills = new Set(dataset.skills.map((skill) => skill.id));
    const unknownSkill =
      input.selfSkills.find((skill) => !knownSkills.has(skill.skillId))?.skillId ??
      input.interests?.find((interest) => interest.skillId && !knownSkills.has(interest.skillId))
        ?.skillId;
    if (unknownSkill)
      throw new HttpError(
        400,
        'UNKNOWN_SKILL',
        `Skill ${unknownSkill} is not in the skill catalogue.`,
      );

    const knownFamilies = new Set(dataset.careers.map((career) => career.family));
    const unknownFamily = input.interests?.find(
      (interest) => interest.careerFamily && !knownFamilies.has(interest.careerFamily),
    )?.careerFamily;
    if (unknownFamily)
      throw new HttpError(400, 'UNKNOWN_CAREER_FAMILY', 'Choose a listed career family.');

    const dataVersion = await repository.getDataVersion();
    if (!dataVersion)
      throw new HttpError(503, 'DATA_NOT_READY', 'Recommendation data is not ready yet.');
    response.setHeader('Cache-Control', 'private, no-store');
    response.json({
      ...recommendDegrees(input, dataset),
      dataVersion,
      notice: degreeFitNotice,
    });
  });

  return router;
}
