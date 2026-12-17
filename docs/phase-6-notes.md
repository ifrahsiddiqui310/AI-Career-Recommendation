# Phase 6 notes — Hardening, evaluation, deployment, and delivery

## Prepared

- Added a Render blueprint for a static web service and Node API, including API health checks, production flags, and non-synchronized secret/config values.
- Added the API production start command and trusted one reverse proxy in production so rate limiting can use the forwarded client address on Render.
- Added architecture and data-model diagrams, API summary, demo script, user guide, deployment instructions, and limitations in `docs/delivery-pack.md` and `docs/deployment.md`.
- Added `docs/open-data-items.md` as a complete snapshot of the generated seed completeness report. It lists the current per-program course gaps and all draft skill mappings and career evidence items.
- Added an evaluation export command. It writes feedback without recommendation IDs or comments and compares deterministic fixture rankings with anonymized human rank entries, reporting top-1, top-3, and Kendall's tau when reviews exist.
- Added the high/critical dependency audit to CI.

## Static security review

- The API uses Helmet with a restrictive script policy, explicit CORS origins, request-size and rate limits, cookie redaction in Pino, Zod boundary validation, origin checks for cookie-authenticated writes, and httpOnly/SameSite cookies set Secure in production.
- Admin routes require authentication and the admin role; edit flows validate data and write audit records.
- The evaluation exporter omits feedback comments and recommendation identifiers to reduce exported personal information.
- The hosting template keeps database URI and web origin as manual environment values and generates a JWT secret. NVIDIA features default off.
- No Sentry/error-tracking configuration or automated secret-scanning workflow is included. Enable GitHub secret scanning for the repository and configure PII scrubbing if error tracking is added.

## Remaining release blockers

- This workspace has no `.git` metadata, so release tagging and remote deployment cannot be performed from here.
- Node.js/npm are unavailable in the recorded environment. CI, `npm audit`, lint, typecheck, unit/API tests, browser tests, production builds, and Lighthouse/accessibility scores have not been executed during this phase. The Render blueprint and evaluation exporter have not been run.
- Production hosting and MongoDB Atlas need owner credentials and service setup. No live URL, monitoring, backup, or restore check exists yet.
- `docs/open-data-items.md` still includes unknown BSES roadmap details and unreviewed skills, mappings, and careers. Faculty/senior data review and student evaluation have not occurred; `human-rankings.csv` contains only its header.
- Deployment acceptance therefore remains open. This phase records prepared work separately from externally dependent release tasks.
