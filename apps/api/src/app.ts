import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import pino from 'pino';
const require = createRequire(import.meta.url);
const pinoHttp = require('pino-http') as typeof import('pino-http').default;
import { config } from './config.js';
import { errorHandler, HttpError } from './http/errors.js';
import { assignRequestId, csrfOriginGuard, sanitizeInput } from './http/middleware.js';
import { openApiDocument } from './openapi.js';
import { mongooseRepository } from './repositories/mongoose-repository.js';
import { authRouter } from './routes/auth.js';
import { catalogueRouter } from './routes/catalogue.js';
import { profileRouter } from './routes/profile.js';
import { recommendationsRouter } from './routes/recommendations.js';
import { degreeRecommendationsRouter } from './routes/degrees.js';
import { intelligenceRouter } from './routes/intelligence.js';
import { adminRouter } from './routes/admin.js';
import type { DataRepository } from './types.js';

const allowedOrigins = new Set(config.WEB_ORIGIN.split(',').map((origin) => origin.trim()));
const logger = pino({
  level: config.NODE_ENV === 'production' ? 'info' : 'debug',
  redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers.set-cookie'],
});

export function createApp(repository: DataRepository = mongooseRepository): express.Express {
  const app = express();
  // Production hosting runs behind trusted reverse proxies (Vercel's rewrite, then
  // Railway's edge). Trusting exactly that many hops lets rate limiting key on the
  // student's address instead of the shared Vercel egress address.
  if (config.NODE_ENV === 'production') app.set('trust proxy', config.TRUST_PROXY_HOPS);
  app.disable('x-powered-by');
  app.use(assignRequestId);
  app.use(
    pinoHttp({
      logger,
      genReqId: (_request, response) => String(response.getHeader('X-Request-Id') ?? randomUUID()),
      customProps: (_request, response) => ({ requestId: response.getHeader('X-Request-Id') }),
    }),
  );
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'"],
          imgSrc: ["'self'", 'data:'],
        },
      },
    }),
  );
  app.use(
    cors({
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-Request-Id'],
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) callback(null, true);
        else
          callback(new HttpError(403, 'ORIGIN_FORBIDDEN', 'This request origin is not allowed.'));
      },
    }),
  );
  app.use(express.json({ limit: '32kb', strict: true }));
  app.use(cookieParser());
  app.use(sanitizeInput);
  app.use(csrfOriginGuard);
  app.use(
    rateLimit({
      windowMs: config.RATE_LIMIT_WINDOW_MS,
      limit: config.RATE_LIMIT_MAX,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      handler: (_request, response) =>
        response.status(429).json({
          error: { code: 'RATE_LIMITED', message: 'Too many requests. Try again shortly.' },
        }),
    }),
  );
  app.use(
    '/api/v1/auth',
    rateLimit({
      windowMs: config.RATE_LIMIT_WINDOW_MS,
      limit: Math.min(10, config.RATE_LIMIT_MAX),
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      handler: (_request, response) =>
        response.status(429).json({
          error: {
            code: 'RATE_LIMITED',
            message: 'Too many authentication attempts. Try again shortly.',
          },
        }),
    }),
    authRouter(repository),
  );
  app.use('/api/v1', catalogueRouter(repository));
  app.use('/api/v1', profileRouter(repository));
  app.use('/api/v1', recommendationsRouter(repository));
  app.use('/api/v1', degreeRecommendationsRouter(repository));
  app.use(
    '/api/v1',
    rateLimit({
      windowMs: config.RATE_LIMIT_WINDOW_MS,
      limit: 30,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
    }),
    intelligenceRouter(repository),
  );
  app.use('/api/v1/admin', adminRouter(repository));
  app.get('/api/docs/openapi.json', (_request, response) => response.json(openApiDocument));
  app.get('/api/docs', (_request, response) => {
    response
      .type('html')
      .send(
        `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Tracepath API</title></head><body><main><h1>Tracepath API</h1><p>OpenAPI 3.1 specification for the current API.</p><p><a href="/api/docs/openapi.json">View the OpenAPI document</a></p></main></body></html>`,
      );
  });
  app.use((_request, _response, next) => next(new HttpError(404, 'NOT_FOUND', 'Route not found.')));
  app.use(errorHandler);
  return app;
}
