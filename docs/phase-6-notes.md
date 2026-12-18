# Phase 6 notes — Hardening, evaluation, deployment, and delivery

## Current hosting decision and status

- The selected target is Railway Free for the API and MongoDB, with Vercel Hobby for the frontend. The current Railway workspace is a temporary Trial ($5 or 30 days); the user approved using it without a card or paid upgrade. The earlier Render Free blueprint remains as historical configuration.
- Added Vercel's supported `vercel.json` config and `proxy.ts` routing middleware so `/api/*` stays same-origin in the browser while forwarding to Railway. `RAILWAY_API_ORIGIN` is validated as an HTTPS origin.
- Atlas remains unchanged; the user deferred migrating its records. Its currently listed database user has broad `atlasAdmin` access and must not be used by the app or a future migration.
- No Railway or Vercel service has been created, no data has been migrated, and hosted connectivity, cookies, backups, and recovery remain unverified. Keep deployment on the no-paid-services path; do not add a card, expose MongoDB publicly, or upgrade.

## Prepared

- Added a Render blueprint for the static web service and Node API, with an API health path and production configuration.
- Switched CI and Render builds to `npm ci`; CI now includes the production build.
- Added API production start support and trusted one reverse proxy in production for Render rate limiting.
- Added architecture and data-model diagrams, API summary, demo script, user guide, deployment instructions, and limitations in the delivery pack.
- Added an evaluation export command that omits feedback comments and recommendation identifiers.
- Replaced the legacy Zod-to-JSON-Schema adapter with Zod 4's native JSON Schema conversion and migrated enum records and transformed feature-flag defaults.
- Added route-level lazy loading and an accessible page-loading status. A Vite-manifest check in CI measures and enforces the 180 KiB gzipped JavaScript budget for the landing route; the latest measured total is 135.91 KiB.
- Corrected ESLint's global ignores so generated `dist` output is not linted.
- Clarified that the web and API should use same-site sibling subdomains, or a tested same-origin proxy, for `SameSite=Lax` session cookies.
- Added password-confirmed account deletion that removes account-owned profiles, recommendation snapshots, linked feedback, admin audit records, and the current browser's anonymous profile. New recommendations created in an authenticated session are account-owned and inaccessible from other sessions.
- Added profile-page sign-up, sign-in, and self-service account deletion controls.
- Documented that pre-existing anonymous recommendation snapshots remain bearer-ID controlled and expire within 30 days; account deletion cannot retroactively associate or delete them. The current-device intake draft remains local browser data and is not server-side account data.
- Updated the deployment checklist with the account-erasure contract and target-environment verification steps.
- Earlier deployment preparation changed the Render API blueprint to the Free plan and removed its fixed `PORT` override so Render's runtime `PORT` is used; the API binds to `0.0.0.0`. The current deployment guide documents Railway Free/Vercel Hobby instead.

## Validation completed

- ESLint passed.
- TypeScript checks passed independently for shared, engine, API, and web workspaces. The root Turbo command could not spawn its child process in this Windows environment.
- API tests passed: 20 tests, including account ownership and deletion cases. Engine tests passed: 20 tests. Root data/seeder tests passed: 6 tests.
- Data validation passed: 63 skills, 40 course mappings, 20 careers, 12 programs, and 48 non-official course ideas.
- API production compilation passed.
- Dependency audit reported zero vulnerabilities, including the production-only audit.
- GitHub Actions run [50294291911](https://github.com/ifrahsiddiqui310/AI-Career-Recommendation/actions/runs/50294291911) passed clean `npm ci`, audit, lint, typecheck, unit/API tests, data validation, production builds, the 135.91 KiB landing-route budget check, and all 28 Playwright browser tests.
- Current local lint, workspace typechecks, tests, and data validation pass.
- For the free-hosting update, the Render YAML parsed and passed assertions for the Free API plan, Render-provided port, private database URI, generated JWT secret, and unchanged static-site service. Lint, typecheck, tests, data validation, and the API build passed.
- For the Railway/Vercel configuration, lint, typecheck, all root/engine/API tests, and data validation passed. The focused Vercel proxy tests confirm same-origin routing and forwarding of paths, query strings, cookies, request bodies, and response cookies.
- The Vercel frontend build command was attempted locally; shared compiled successfully, but Windows Application Control blocked Rollup's native module. The proxy TypeScript check passed. Run the Vercel build in its Linux deployment environment before considering the frontend build verified.
- No live Atlas URI or hosted service was used, so database connectivity and hosted cookie behavior remain unverified.

## Validation still blocked or outstanding

- Local Windows clean-install/build attempts are limited by running development processes and Application Control blocking Rollup's native module. Do not stop the owner's processes; use the Linux CI build for release verification.
- The new Playwright account lifecycle test passed in Linux CI; the local Windows browser suite cannot start because the same Application Control policy blocks Rollup.
- The already-running Vite preview still serves its pre-upgrade Zod prebundle and reports that `prefault` is unavailable. Direct Zod 4 runtime checks and API tests pass; the existing dev process was left running. Restart the preview after a clean dependency install before using it.
- Lighthouse, API p95, and coverage-threshold measurements remain outstanding.
- No live Atlas or Railway connection was used, so migration, seeding, Railway API health checks, administrator bootstrap, and hosted browser smoke checks remain undone.
- No production deployment or release tag has been made. The implementation changes are tracked on the `main` branch.

## Remaining release blockers

- The owner must configure Railway/Vercel environment values, a least-privilege Railway MongoDB application user, the rotated NVIDIA key (if enabling AI), initial administrator access, backups, monitoring, and recovery procedures. Never paste production secrets into source files or chat.
- The data still contains roadmap gaps and draft/unreviewed mappings and career evidence. Faculty or senior-student review and student evaluation have not occurred; the human-ranking fixture has no entries.
- Account deletion and ownership semantics are implemented in the API and profile page, but the cascade still needs a hosted database smoke test.
- Confirm same-origin cookie behavior through the Vercel proxy, pass the enforced landing-route bundle budget, measure Lighthouse/API performance, and run production browser/accessibility smoke tests before public release.
- Deployment acceptance remains open until the external setup and release checks above are complete.

## Deployment to Vercel and Railway (2026-12-18)

### What is live

- Web: https://tracepath-plum.vercel.app (Vercel project `tracepath`, Hobby). `/api/*` is rewritten to the Railway API, so the browser only ever talks to the Vercel origin and session cookies stay first-party.
- API: Railway project `tracepath`, service `tracepath-api`, built from the root `Dockerfile` and configured by `.railway/railway.ts`; health check `/api/v1/health`.
- Database: Railway MongoDB template on the private network only. The API connects as `tracepath_app`, a user with `readWrite` on `tracepath` only, not the root user. The catalogue was seeded from inside the API container (1053 records, dataVersion `4d1c361f…`). No Atlas data was migrated.

### Fixes made while deploying

- `vercel.json` used a `proxy` property that Vercel's documentation does not describe. Replaced it with a documented external rewrite placed before the SPA fallback, and removed `proxy.ts`, `proxy-handler.mjs` and their tests.
- Vercel read `render.yaml` as two container services and refused the build. Render is no longer a target, so the file was removed.
- `trust proxy` was hard-coded to one hop. Behind Vercel plus Railway's edge, that would have keyed every rate limit on Vercel's egress address, letting one person's 10 failed sign-ins lock out every student. It is now `TRUST_PROXY_HOPS` (default 1, set to 2 on Railway), with a schema test.
- Production web builds fall back to `/api/v1` instead of `http://localhost:4000/api/v1` when `VITE_API_BASE` is unset.
- Added a multi-stage `Dockerfile`. It includes `data/`, which the API reads at runtime (`data/suggestions/course-ideas.json`); the previous Render and Railway build commands would also have failed under `NODE_ENV=production`, because `npm ci` skips the TypeScript dev dependency.
- The `mongodb` driver used by `scripts/seed.mjs` moved from a root dev dependency to an API dependency. Mongoose pins its own nested copy, so without this the seed could not run in the production image.
- The admin bootstrap moved from `scripts/create-admin.ts` (needed `tsx` and API sources) to `apps/api/src/scripts/create-admin.ts`. It now compiles to `apps/api/dist/scripts/create-admin.js` and can run inside the container; `npm run admin:create` still works locally.
- Railway stops reading `railway.json` on 2027-01-01, so the service is managed through Railway infrastructure-as-code (`.railway/railway.ts`, `railway` SDK as a root dev dependency). Variables are deliberately unmanaged so secrets stay out of the repository.

### Verified on the live deployment

Through https://tracepath-plum.vercel.app: SPA home and deep links return 200; `/api/v1/health` reports the seeded dataVersion; the catalogue returns 12 programs; register sets an HTTP-only session cookie; `/auth/me` returns the account; a recommendation is produced; a foreign `Origin` gets 403; `DELETE /auth/me` returns 204, after which `/auth/me` is 401. The smoke-test account was deleted.

### Trade-offs and known gaps

- Catalogue responses were `public, max-age=300, stale-while-revalidate=600`. After going live, Vercel's edge kept serving the empty pre-seed program list (`X-Vercel-Cache: STALE`), so the intake page showed no degrees. They are now `private, max-age=60`: browsers cache briefly, and the shared edge does not cache them at all. The trade-off is that every visitor's first catalogue request goes to Railway.
- With `TRUST_PROXY_HOPS=2`, a client calling the Railway URL directly can choose its own rate-limit key by forging one `X-Forwarded-For` entry. Origin checks and authentication are unaffected. Closing this needs a shared-secret header from Vercel or a private Railway endpoint.
- Vercel preview deployments use other origins and are rejected by the API until they are added to `WEB_ORIGIN`.
- The administrator account has not been bootstrapped; that needs the owner's credentials (see the deployment guide).
- Lighthouse, API p95, backups of the Railway volume, monitoring and alerting remain open. Railway Free credits and sleep behaviour make this a demo/staging deployment, not a production-grade one.
- An SSH key (`tracepath-deploy`) is registered on the owner's Railway account for operating tasks; remove it with `railway ssh keys remove` when no longer needed.
