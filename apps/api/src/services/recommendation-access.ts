import { HttpError } from '../http/errors.js';

export function assertRecommendationAccess(
  recommendation: { userId?: unknown },
  userId: string | undefined,
): void {
  if (typeof recommendation.userId === 'string' && recommendation.userId !== userId) {
    throw new HttpError(404, 'NOT_FOUND', 'Recommendation not found.');
  }
}
