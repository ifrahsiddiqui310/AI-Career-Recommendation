# AGENTS.md: Tracepath

## Project
MERN + TypeScript monorepo. Career recommender for University of Lahore students. Full spec: docs/SPEC.md.

## Standing rules
1. Work on ONE phase at a time as defined in docs/SPEC.md section 7. Do not build ahead.
2. Data honesty: never invent UOL courses, credit hours, semesters or career facts. Unknown = null + needsReview.
3. Recommendation scores come only from packages/engine (deterministic, pure, no I/O). LLMs may explain, never score.
4. UI must follow docs/SPEC.md section 6. No gradients, emoji icons, generic card grids, unmodified component-library styling, or placeholder copy.
5. TypeScript strict. Validate all external input with Zod schemas from packages/shared.
6. Every change ships with tests. Run `npm run lint && npm run typecheck && npm test && npm run data:validate` before finishing.
7. Accessibility is a requirement (WCAG 2.2 AA).
8. Secrets only via environment variables. Never commit .env.
9. At the end of each phase write docs/phase-N-notes.md (decisions, trade-offs, known gaps).

## Commands
`npm run dev` ? `npm run seed` ? `npm run data:validate` ? `npm run data:report` ? `npm test` ? `npm run lint` ? `npm run typecheck`
