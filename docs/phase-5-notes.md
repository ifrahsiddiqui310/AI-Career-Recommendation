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
- Added `/degree-fit`, a separate exploratory program-matching page. The pure engine ranks program roadmaps from selected interests and current skills, reports mapping/review coverage, and keeps AI outside of scoring. Optional semantic skill suggestions require explicit student confirmation.
- Added server feature flags in `.env.example`, API feature discovery, OpenAPI entries, API/UI tests, and the README instructions.
- Corrected public MongoDB catalogue serialization to strip seed-only `dataVersion` metadata while retaining the saved recommendation's own version.

## Decisions and trade-offs

- The simulator is a view of hypothetical engine input; it never edits the stored result or saved profile.
- Project scenarios use uplift values already curated in the career seed. Skill scenarios are labelled as project-supported assumptions. No score is calculated in the browser.
- PDF uses the browser print dialog and print stylesheet, avoiding a second PDF rendering stack.
- NVIDIA NIM is server-only and optional. `ENABLE_LLM_EXPLANATIONS` and `ENABLE_SEMANTIC_SKILLS` default off; the template explanation remains available without a key. Configure `NVIDIA_API_KEY` and `LLM_MODEL` in the environment.
- The JSON editors keep validation at the shared-schema boundary. Program imports have a dry-run diff before apply. Mapping and career updates are audit logged and bump the live data version.
- Administrator provisioning is a CLI operation using environment variables, not a public role-escalation route.
- Degree-fit uses the current prototype weighting of 70% stated interests and 30% self-reported skills when both are present. This is disclosed in the UI and Method page and is not a validated measure of academic or admissions fit.
- Degree-fit rejects duplicate skill and interest entries so repeating an input cannot increase its influence. Its warning remains explicit because existing course-to-skill mappings are sparse and draft.

## Checks and known gaps

- Added API checks for role protection, feature discovery, snapshot reopening, template explanation schema/number validation, plus Playwright checks for admin sign-in, what-if calculation, explanation, feedback, axe page checks, and responsive screenshots.
- The degree-fit addition passed workspace lint, TypeScript checks, the root unit/API/data test command, data validation, a web production build, and focused Playwright tests for rankings, confirmed AI skill suggestions, WCAG axe checks, and 320px light/dark layouts. The full Playwright suite was not rerun for this addition.
- NVIDIA-backed features require a configured key and enabled flags; template fallback is the default in the example environment. Live model calls were not exercised; the semantic-suggestion UI was tested with mocked API output and explicit user confirmation.
- PDF output depends on the browser's print-to-PDF support and was not rendered for high- and low-confidence examples in this session.
- Admin reports and edits require a running seeded MongoDB instance and a bootstrapped admin. The API only updates live database records; source seed JSON still needs to be updated separately before the next reseed.
- Text PII redaction covers email, phone, URL, and common self-identification forms. Students are also told not to enter identifying details; arbitrary free text cannot be perfectly classified without a separate privacy-reviewed filter.
- This workspace has no `.git` directory, so no phase tag could be created.
