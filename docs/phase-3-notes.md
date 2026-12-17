# Phase 3 notes

- `packages/engine` is a pure TypeScript package. It imports only its own types and has no imports from the API, database, or network libraries.
- Course IDs use lowercase kebab-case titles. The suffix “(elective)” is normalized away so the BSES elective pool title “Machine Learning” joins the Section 3.2 mapping “Machine Learning (elective)”. The database seeder uses the same normalization.
- Course contributions are summed per skill with the supplied status and grade factors, then capped at 0.8. Missing course statuses mean `planned`; only selected electives contribute to the current score.
- Multiple self-skill entries combine by probabilistic union. For one entry with several evidence kinds, the strongest evidence factor is used; an empty evidence list is treated as `none`. This gives one user claim one best-supported evidence factor rather than multiplying evidence labels together.
- Interest alignment counts an interest once if its skill or career family matches. With no interests, the score remains the weighted coverage score.
- `gateApplied` reports that a core requirement is below 0.25, even when the uncapped score was already below 0.70. The 0.70 cap only changes a score that exceeds the cap.
- Project and certification uplifts are direct skill-level increases, capped by the engine's 0.95 maximum. They appear as what-if actions and do not affect projected-at-graduation results.
- The graduate-studies profile describes a bonus for any domain skill the student already scores highly in. The engine interprets this as the highest non-required skill at level 0.40 or above, with bonus weight 1 and required level 0.40. Ties resolve by skill ID for deterministic output.
- If an elective pool has no known `pickCount`, projection chooses one course by iterative marginal gain. The official pick count remains unknown in the source data, so this assumption is noted in the result methodology.
- Career explanations retain source references for course and self-reported evidence. The result includes strengths, partial matches, gaps, gate status, current/projected scores, confidence, and five highest-gain actions at most.
- API recommendation snapshots include only the submitted student input, engine/data versions, and results; snapshots receive a 30-day expiry and can be deleted by their opaque ID.
- Added ten BSES golden fixtures, property tests running 1,000 cases per invariant, a core-gate regression, API endpoint tests, and a ranking benchmark script. Node.js/npm are unavailable in this workspace, so these tests, typechecks, and timing checks could not be executed here.
