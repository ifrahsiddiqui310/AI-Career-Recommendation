# Phase 4 notes — Design system and student experience

## Delivered

- Added the self-hosted Fraunces, Instrument Sans, and JetBrains Mono fonts; light/dark design tokens; responsive foundations; focus styles; and reduced-motion rules.
- Built restyled UI primitives and the trace map, match view, skill ledger, eight-semester roadmap, and four-step intake.
- Added the landing, intake, results, career, program explorer, compare, method, profile, design-reference, and not-found routes.
- Typeset the scoring formulas on the Method page with KaTeX.
- Added a typed API client validated with shared Zod schemas, TanStack Query, local draft persistence, retry/error states, and responsive controls.
- Recommendation reads return the stored profile snapshot so results can report the actual completed-course count. Mongoose catalogue responses strip `_id`/`__v` and seed-only `dataVersion` metadata, which are not part of the shared API schemas.
- Added Playwright page accessibility checks using axe-core and screenshot generation at 320, 768, and 1440 px in light and dark themes.

## Anti-vibe checklist

- No gradient backgrounds, emoji icons, fake testimonials, invented user counts, or generic three-card hero.
- Landing copy uses actual seed program values and catalogue careers; roadmap unknowns stay labelled for review.
- Match is shown as a numeral and trace bar. Skill evidence uses a sortable table. No donut or radial score chart.
- Controls use the project tokens, square geometry, visible focus rings, and semantic labels. Reduced motion is respected.
- Responsive layout has a horizontally scrollable roadmap and trace map, and mobile intake actions remain available near the bottom edge.

## Checks and known gaps

- Playwright + axe checks and six responsive screenshot cases are authored in `apps/web/e2e/pages.spec.ts`; screenshots are written to `docs/phase-4-screenshots/` when the suite runs.
- Checks were not executable in this workspace session: Node.js/npm are not installed. Therefore axe results, screenshots, lint, typecheck, production build, and Lighthouse scores remain unverified.
- Results use real recommendation API payloads, but the full recommendation flow still depends on a running, seeded MongoDB-backed API.
- The API's recommendation snapshot retains anonymous student input for the existing 30-day recommendation lifetime; authentication/profile sync is outside this phase.
- The `/admin/*` route remains reserved for Phase 5. Career market evidence, faculty review, and incomplete program source extracts remain data work, not UI claims.
- This workspace has no `.git` directory, so a phase tag cannot be created here.
