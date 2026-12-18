import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import type { AuthUser, DataRepository } from '../types.js';
import { HttpError } from './errors.js';

declare module 'express-serve-static-core' {
  interface Request {
    authUser?: AuthUser;
  }
}

const allowedOrigins = new Set(config.WEB_ORIGIN.split(',').map((origin) => origin.trim()));

export const assignRequestId = (request: Request, response: Response, next: NextFunction): void => {
  const supplied = request.header('x-request-id');
  const requestId = supplied && /^[A-Za-z0-9._-]{1,100}$/.test(supplied) ? supplied : randomUUID();
  response.setHeader('X-Request-Id', requestId);
  response.locals.requestId = requestId;
  next();
};

function checkSafeValue(value: unknown): void {
  if (Array.isArray(value)) {
    value.forEach(checkSafeValue);
  } else if (typeof value === 'object' && value !== null) {
    for (const [key, child] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        throw new HttpError(400, 'INVALID_INPUT', 'MongoDB operators are not allowed in input.');
      }
      checkSafeValue(child);
    }
  }
}

export const sanitizeInput = (request: Request, _response: Response, next: NextFunction): void => {
  try {
    checkSafeValue(request.body);
    checkSafeValue(request.query);
    checkSafeValue(request.params);
    next();
  } catch (error) {
    next(error);
  }
};

export const csrfOriginGuard = (
  request: Request,
  _response: Response,
  next: NextFunction,
): void => {
  const origin = request.header('origin');
  if (origin && !allowedOrigins.has(origin)) {
    next(new HttpError(403, 'ORIGIN_FORBIDDEN', 'This request origin is not allowed.'));
    return;
  }
  next();
};

export const requireAuth =
  (repository: DataRepository) =>
  async (request: Request, _response: Response, next: NextFunction): Promise<void> => {
    const token = request.cookies?.tracepath_session;
    if (typeof token !== 'string') {
      next(new HttpError(401, 'UNAUTHENTICATED', 'Sign in to continue.'));
      return;
    }
    try {
      const claims = jwt.verify(token, config.JWT_SECRET, {
        issuer: 'tracepath',
      }) as jwt.JwtPayload;
      if (typeof claims.sub !== 'string') throw new Error('invalid claims');
      const user = await repository.findUserById(claims.sub);
      if (!user) throw new Error('unknown user');
      request.authUser = user;
      next();
    } catch {
      next(new HttpError(401, 'UNAUTHENTICATED', 'Sign in to continue.'));
    }
  };

export const optionalAuth =
  (repository: DataRepository) =>
  async (request: Request, _response: Response, next: NextFunction): Promise<void> => {
    const token = request.cookies?.tracepath_session;
    if (typeof token !== 'string') {
      next();
      return;
    }
    let claims: jwt.JwtPayload;
    try {
      claims = jwt.verify(token, config.JWT_SECRET, { issuer: 'tracepath' }) as jwt.JwtPayload;
    } catch {
      next();
      return;
    }
    if (typeof claims.sub === 'string') {
      const user = await repository.findUserById(claims.sub);
      if (user) request.authUser = user;
    }
    next();
  };

export const requireAdmin = (request: Request, _response: Response, next: NextFunction): void => {
  if (request.authUser?.role !== 'admin') {
    next(new HttpError(403, 'FORBIDDEN', 'Administrator access is required.'));
    return;
  }
  next();
};
