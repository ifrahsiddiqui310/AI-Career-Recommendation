# Phase 5 notes — Intelligence, depth, and admin

## Delivered

- Added a what-if panel on results. It submits course, project, or skill scenarios to the existing deterministic engine endpoint; displayed deltas come from `packages/engine`.
- Added elective recommendations from the engine's marginal-gain actions, with an elective chooser and separate scenario flow.
- Added server-side narrative explanations. The API sends only the selected `CareerResult`, validates a 120–180 word summary and four-part plan, rejects ungrounded numeric mentions, and caches validated responses by SHA-256 of the result payload. Missing keys, disabled flags, SDK failures, or invalid output use a template explanation.
- Added optional skill suggestions from short free-text descriptions. Email, phone, URL, and common self-identification phrases are removed before the server-side model call. Suggestions are catalogue IDs only and affect a student's profile only after an explicit add action.
- Added browser print styles and a `Print or save as PDF` action for result reports.
- Added rating/agreement/comment feedback and administrator-only feedback aggregates.
- Added a role-protected admin console: validated program import with preview diff, mapping contribution/rationale editor and review workflow, career JSON editor, data completeness view, feedback dashboard, and audit trail. Admin changes update the live models, recalculate `dataVersion`, and write before/after audit records.
- Added `npm run admin:create` for an explicit local bootstrap/rotation of an administrator. Public registration still creates student accounts only.
- Added server feature flags in `.env.example`, API feature discovery, OpenAPI entries, API/UI tests, and the README instructions.
- Corrected public MongoDB catalogue serialization to strip seed-only `dataVersion` metadata while retaining the saved recommendation's own version.

## Decisions and trade-offs

- The simulator is a view of hypothetical engine input; it never edits the stored result or saved profile.
- Project scenarios use uplift values already curated in the career seed. Skill scenarios are labelled as project-supported assumptions. No score is calculated in the browser.
- PDF uses the browser print dialog and print stylesheet, avoiding a second PDF rendering stack.
- NVIDIA NIM is server-only and optional. `ENABLE_LLM_EXPLANATIONS` and `ENABLE_SEMANTIC_SKILLS` default off; the template explanation remains available without a key. Configure `NVIDIA_API_KEY` and `LLM_MODEL` in the environment.
- The JSON editors keep validation at the shared-schema boundary. Program imports have a dry-run diff before apply. Mapping and career updates are audit logged and bump the live data version.
- Administrator provisioning is a CLI operation using environment variables, not a public role-escalation route.

## Checks and known gaps

- Added API checks for role protection, feature discovery, snapshot reopening, template explanation schema/number validation, plus Playwright checks for admin sign-in, what-if calculation, explanation, feedback, axe page checks, and responsive screenshots.
- Node.js, npm, and TypeScript compiler are not installed in this workspace, so tests, lint, typecheck, builds, database-backed admin flows, AI calls, and Playwright screenshots were not run.
- NVIDIA-backed features require a configured key and enabled flags; template fallback is the default in the example environment. No model call or semantic suggestion was exercised here.
- PDF output depends on the browser's print-to-PDF support and was not rendered for high- and low-confidence examples in this session.
- Admin reports and edits require a running seeded MongoDB instance and a bootstrapped admin. The API only updates live database records; source seed JSON still needs to be updated separately before the next reseed.
- Text PII redaction covers email, phone, URL, and common self-identification forms. Students are also told not to enter identifying details; arbitrary free text cannot be perfectly classified without a separate privacy-reviewed filter.
- This workspace has no `.git` directory, so no phase tag could be created.
