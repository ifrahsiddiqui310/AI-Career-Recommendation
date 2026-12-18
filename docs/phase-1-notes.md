# Phase 1 notes

- Established the npm workspaces monorepo, strict TypeScript defaults, CI, Docker Compose MongoDB, and deterministic seed tooling.
- Skills and career requirements follow `TRACEPATH_SPEC.md` (copied to `docs/SPEC.md`). Course skill contributions remain draft pending expert review; career descriptions are starter copy and should be reviewed before a demo.
- The seeder uses deterministic replacement upserts and stores a SHA-256 `dataVersion` in MongoDB metadata.
- Unknown institutional facts must remain null and marked for review. Non-official course ideas are stored separately and do not enter official course rows or recommendation scoring.

## Curriculum refresh

- All 12 seeded program entries now have courses in every semester; the BS Artificial Intelligence entry uses the roadmap for the UOL BS Robotics and Artificial Intelligence program it links to. A regression test checks semester coverage and verifies the shared source schedule.
- The BS AI entry still has a null, review-flagged total credit value because UOL has not verified it as a distinct standalone BS AI curriculum.
- Published discrepancies in program totals, fee tables, internship placement, and course placement are retained as review notes rather than reconciled by guessing. See [the generated data report](./data-report.md) and [open data items](./open-data-items.md).
- The separate course-ideas catalogue remains non-official and is excluded from official roadmaps and recommendation scores.
- Verification passed: `npm run lint`, `npm run typecheck`, `npm test`, and `npm run data:validate`. The engine golden fixtures were updated to use the current course IDs and actual Semester 4 course rows.
- Seeded the configured local MongoDB and verified that all 12 stored program records match their seed course counts and semester coverage.
- Run `npm run data:report` after future seed changes to refresh the completeness snapshot.
