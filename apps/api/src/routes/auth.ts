import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { DeleteAccountInputSchema, LoginInputSchema, RegisterInputSchema } from '@tracepath/shared';
import { config } from '../config.js';
import { HttpError } from '../http/errors.js';
import { requireAuth } from '../http/middleware.js';
import type { DataRepository } from '../types.js';

const dummyPasswordHash = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
const cookieOptions = () => ({
  httpOnly: true,
  secure: config.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 8 * 60 * 60 * 1000,
  ...(config.COOKIE_DOMAIN ? { domain: config.COOKIE_DOMAIN } : {}),
});
const publicUser = (user: { id: string; email: string; name: string; role: string }) => ({
  id: user.id,
  email: user.email,
  name: user.name,
  role: user.role,
});

export function authRouter(repository: DataRepository): Router {
  const router = Router();
  const authenticated = requireAuth(repository);

  router.post('/register', async (request, response) => {
    const input = RegisterInputSchema.parse(request.body);
    if (await repository.findUserByEmail(input.email)) {
      throw new HttpError(409, 'CONFLICT', 'An account with this email already exists.');
    }
    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await repository.createUser({
      email: input.email.toLowerCase(),
      passwordHash,
      name: input.name,
    });
    const token = jwt.sign({ email: user.email, name: user.name }, config.JWT_SECRET, {
      subject: user.id,
      issuer: 'tracepath',
      expiresIn: '8h',
    });
    response.cookie('tracepath_session', token, cookieOptions());
    response.status(201).json({ user: publicUser(user) });
  });

  router.post('/login', async (request, response) => {
    const input = LoginInputSchema.parse(request.body);
    const user = await repository.findUserByEmail(input.email);
    const passwordMatches = await bcrypt.compare(
      input.password,
      user?.passwordHash ?? dummyPasswordHash,
    );
    if (!user || !user.passwordHash || !passwordMatches) {
      throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    }
    const token = jwt.sign({ email: user.email, name: user.name }, config.JWT_SECRET, {
      subject: user.id,
      issuer: 'tracepath',
      expiresIn: '8h',
    });
    response.cookie('tracepath_session', token, cookieOptions());
    response.json({ user: publicUser(user) });
  });

  router.post('/logout', (_request, response) => {
    response.clearCookie('tracepath_session', cookieOptions());
    response.status(204).end();
  });

  router.get('/me', authenticated, (request, response) => {
    if (!request.authUser) throw new HttpError(401, 'UNAUTHENTICATED', 'Sign in to continue.');
    response.json({ user: publicUser(request.authUser) });
  });

  router.delete('/me', authenticated, async (request, response) => {
    if (!request.authUser) throw new HttpError(401, 'UNAUTHENTICATED', 'Sign in to continue.');
    const input = DeleteAccountInputSchema.parse(request.body);
    const user = await repository.findUserByIdWithPasswordHash(request.authUser.id);
    const passwordMatches = await bcrypt.compare(
      input.password,
      user?.passwordHash ?? dummyPasswordHash,
    );
    if (!user || !user.passwordHash || !passwordMatches) {
      throw new HttpError(401, 'INVALID_CREDENTIALS', 'Password is incorrect.');
    }
    const anonymousToken = request.cookies?.tracepath_profile;
    if (
      !(await repository.deleteAccount(
        user.id,
        typeof anonymousToken === 'string' && anonymousToken.length >= 32
          ? anonymousToken
          : undefined,
      ))
    ) {
      throw new HttpError(404, 'NOT_FOUND', 'Account not found.');
    }
    response.clearCookie('tracepath_session', cookieOptions());
    response.clearCookie('tracepath_profile', {
      ...cookieOptions(),
      path: '/api/v1',
    });
    response.status(204).end();
  });
  return router;
}
