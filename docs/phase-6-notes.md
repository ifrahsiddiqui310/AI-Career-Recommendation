# Phase 6 notes — Hardening, evaluation, deployment, and delivery

## Prepared

- Added a Render blueprint for the static web service and Node API, with an API health path and production configuration.
- Switched CI and Render builds to `npm ci`; CI now includes the production build.
- Added API production start support and trusted one reverse proxy in production for Render rate limiting.
- Added architecture and data-model diagrams, API summary, demo script, user guide, deployment instructions, and limitations in the delivery pack.
- Added an evaluation export command that omits feedback comments and recommendation identifiers.
- Replaced the legacy Zod-to-JSON-Schema adapter with Zod 4's native JSON Schema conversion and migrated enum records and transformed feature-flag defaults.
- Added route-level lazy loading and an accessible page-loading status. Added a Vite-manifest check in CI to measure and enforce the 180 KiB gzipped JavaScript budget for the landing route; its first run is pending.
- Corrected ESLint's global ignores so generated `dist` output is not linted.
- Clarified that the web and API should use same-site sibling subdomains, or a tested same-origin proxy, for `SameSite=Lax` session cookies.
- Updated the deployment checklist to call out the still-unimplemented account-deletion behavior.

## Validation completed

- ESLint passed.
- TypeScript checks passed independently for shared, engine, API, and web workspaces. The root Turbo command could not spawn its child process in this Windows environment.
- API tests passed: 18 tests. Engine tests passed: 20 tests. Root data/seeder tests passed: 6 tests.
- Data validation passed: 63 skills, 40 course mappings, 20 careers, 12 programs, and 48 non-official course ideas.
- API production compilation passed.
- Dependency audit reported zero vulnerabilities, including the production-only audit.
- GitHub Actions run [50288667533](https://github.com/ifrahsiddiqui310/AI-Career-Recommendation/actions/runs/50288667533) passed clean `npm ci`, audit, lint, typecheck, unit/API tests, data validation, production builds, and all 27 Playwright browser tests.
- Current local lint, workspace typechecks, tests, and data validation pass. The new bundle-budget check has not yet run against the updated build manifest.

## Validation still blocked or outstanding

- Local Windows clean-install/build attempts are limited by running development processes and Application Control blocking Rollup's native module. Do not stop the owner's processes; use the Linux CI build for release verification.
- The already-running Vite preview still serves its pre-upgrade Zod prebundle and reports that `prefault` is unavailable. Direct Zod 4 runtime checks and API tests pass; the existing dev process was left running. Restart the preview after a clean dependency install before using it.
- The new landing-route bundle-budget measurement is pending its CI run. Lighthouse, API p95, and coverage-threshold measurements are also outstanding.
- No live Atlas database was available, so seeding against production, API health checks against Atlas, administrator bootstrap, and browser smoke checks remain undone.
- No production deployment or release tag has been made. The implementation changes are tracked on the `main` branch.

## Remaining release blockers

- The owner must configure Atlas, Render environment values, the rotated NVIDIA key (if enabling AI), initial administrator access, backups, monitoring, and recovery procedures. Never paste production secrets into source files or chat.
- The data still contains roadmap gaps and draft/unreviewed mappings and career evidence. Faculty or senior-student review and student evaluation have not occurred; the human-ranking fixture has no entries.
- Account deletion is not implemented. Recommendation snapshots are not account-owned, so deletion semantics need to be decided before promising complete account erasure.
- Confirm cookie behavior on the chosen production domains, pass the enforced landing-route bundle budget, measure Lighthouse/API performance, and run production browser/accessibility smoke tests before public release.
- Deployment acceptance remains open until the external setup and release checks above are complete.
