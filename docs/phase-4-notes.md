# Phase 4 notes — Design system and student experience

## Delivered

- Added the self-hosted Fraunces, Instrument Sans, and JetBrains Mono fonts; light/dark design tokens; responsive foundations; focus styles; and reduced-motion rules.
- Built restyled UI primitives and the trace map, match view, skill ledger, eight-semester roadmap, and four-step intake.
- Added the landing, intake, results, career, program explorer, compare, method, profile, design-reference, and not-found routes.
- Typeset the scoring formulas on the Method page with KaTeX.
- Added a typed API client validated with shared Zod schemas, TanStack Query, local draft persistence, retry/error states, and responsive controls.
- Added four clearly non-official course-topic ideas for each of the 12 currently seeded programs. They are served separately from program roadmaps, have no semester or credit-hour values, and are excluded from engine scoring.
- Added data validation to ensure every seeded program has suggestions, suggestions do not duplicate official course titles, and suggestion records remain separate from seed curriculum.
- Recommendation reads return the stored profile snapshot so results can report the actual completed-course count. Mongoose catalogue responses strip `_id`/`__v` and seed-only `dataVersion` metadata, which are not part of the shared API schemas.
- Added Playwright page accessibility checks using axe-core and screenshot generation at 320, 768, and 1440 px in light and dark themes.

## Anti-vibe checklist

- No gradient backgrounds, emoji icons, fake testimonials, invented user counts, or generic three-card hero.
- Landing copy uses actual seed program values and catalogue careers; roadmap unknowns stay labelled for review.
- Match is shown as a numeral and trace bar. Skill evidence uses a sortable table. No donut or radial score chart.
- Controls use the project tokens, square geometry, visible focus rings, and semantic labels. Reduced motion is respected.
- Responsive layout has a horizontally scrollable roadmap and trace map, and mobile intake actions remain available near the bottom edge.

## Checks and known gaps

- `npm run lint`, `npm run typecheck`, `npm test`, and `npm run data:validate` pass. The API production build and compiled catalogue-module load also pass. The targeted Playwright course-ideas test passes, including an axe check scoped to the new section; six responsive homepage screenshots were generated at 320, 768, and 1440 px in light and dark themes.
- The full Playwright suite is not green: 15 tests passed and 8 failed, including color-contrast findings from shared styles on unchanged pages and an existing results-error assertion. Lighthouse scores remain unverified.
- Results use real recommendation API payloads, but the full recommendation flow still depends on a running, seeded MongoDB-backed API.
- The API's recommendation snapshot retains anonymous student input for the existing 30-day recommendation lifetime; authentication/profile sync is outside this phase.
- The `/admin/*` route remains reserved for Phase 5. Career market evidence, faculty review, and incomplete program source extracts remain data work, not UI claims.
- This incremental change does not complete the remaining Phase 4 acceptance criteria; no phase tag was created.
