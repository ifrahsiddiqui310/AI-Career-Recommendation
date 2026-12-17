# Phase 2 notes

- Added the Express API with a Mongoose repository boundary and models aligned to the MongoDB collections. Recommendation and feedback schemas were added in Phase 2; recommendation routes were wired in Phase 3 and feedback remains for a later phase.
- Implemented catalog read routes for programs, skills, and careers, including program and career details; health returns the current seed data version.
- Added ETag-backed Express JSON responses and public cache headers for catalogue data.
- Added registration, login, logout, and current-account routes. Passwords use bcryptjs cost 12, registration fixes the role to `student`, login uses one generic credential error, and the session cookie is HttpOnly, SameSite=Lax, and Secure in production. The role is reloaded from the database on each authenticated request.
- Added anonymous and account profile reads/writes. Anonymous profiles use a random opaque token in an HttpOnly cookie; the token is excluded from response bodies. Profiles are owner-scoped.
- Added Helmet with a restrictive CSP, allow-listed credentialed CORS, request IDs and Pino request logging, body limits, Mongo operator rejection, origin checks for mutations, global and auth-specific rate limits, Zod validation, and a standard JSON error response.
- `/api/docs` serves a small documentation page and `/api/docs/openapi.json` publishes the OpenAPI 3.1 document with request schemas generated from shared Zod schemas.
- Career seed records now include `evidenceNotesTodo: true` until current job-posting research is supplied.
- Added Supertest/Vitest API coverage for catalogue and health responses, validation, registration/duplicate handling, role escalation attempts, generic auth failures, expired sessions, anonymous profile persistence, docs, auth rate limits, recommendations, simulation, and snapshot deletion. The test environment uses a repository fake and does not need MongoDB.
- Runtime checks are still blocked in this workspace because Node.js/npm are unavailable. The phase tests, lint, typecheck, and MongoDB behavior remain unexecuted here.
