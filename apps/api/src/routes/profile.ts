import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { ProfileInputSchema } from '@tracepath/shared';
import { config } from '../config.js';
import { HttpError } from '../http/errors.js';
import type { DataRepository } from '../types.js';

const profileCookie = () => ({
  httpOnly: true,
  secure: config.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/api/v1',
  maxAge: 30 * 24 * 60 * 60 * 1000,
  ...(config.COOKIE_DOMAIN ? { domain: config.COOKIE_DOMAIN } : {}),
});

async function resolveOwner(request: import('express').Request, repository: DataRepository) {
  const session = request.cookies?.tracepath_session;
  if (typeof session === 'string') {
    try {
      const claims = jwt.verify(session, config.JWT_SECRET, {
        issuer: 'tracepath',
      }) as jwt.JwtPayload;
      if (typeof claims.sub === 'string' && (await repository.findUserById(claims.sub))) {
        return { userId: claims.sub };
      }
    } catch {
      // Continue to the anonymous profile cookie if the optional account cookie is stale.
    }
  }
  const anonymousToken = request.cookies?.tracepath_profile;
  return typeof anonymousToken === 'string' && anonymousToken.length >= 32
    ? { anonymousToken }
    : null;
}

function clientProfile(profile: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(profile).filter(([key]) => key !== 'anonymousToken' && key !== 'userId'),
  );
}

export function profileRouter(repository: DataRepository): Router {
  const router = Router();

  router.get('/me/profile', async (request, response) => {
    const owner = await resolveOwner(request, repository);
    if (!owner) throw new HttpError(404, 'NOT_FOUND', 'No saved profile was found.');
    const profile = await repository.getProfile(owner);
    if (!profile) throw new HttpError(404, 'NOT_FOUND', 'No saved profile was found.');
    response.setHeader('Cache-Control', 'private, no-store');
    response.json({ profile: clientProfile(profile) });
  });

  router.put('/me/profile', async (request, response) => {
    const input = ProfileInputSchema.parse(request.body);
    if (!(await repository.getProgram(input.programId))) {
      throw new HttpError(400, 'UNKNOWN_PROGRAM', 'Choose a program from the available catalogue.');
    }
    const owner = await resolveOwner(request, repository);
    const effectiveOwner = owner ?? { anonymousToken: randomBytes(32).toString('base64url') };
    const profile = await repository.saveProfile(effectiveOwner, input);
    if ('anonymousToken' in effectiveOwner) {
      response.cookie('tracepath_profile', effectiveOwner.anonymousToken, profileCookie());
    }
    response.setHeader('Cache-Control', 'private, no-store');
    response.json({ profile: clientProfile(profile) });
  });

  return router;
}
