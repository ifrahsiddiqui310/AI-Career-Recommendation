# Phase 1 notes

- Established the npm workspaces monorepo, strict TypeScript defaults, CI, Docker Compose MongoDB, and seed tooling.
- Seed records derive from `TRACEPATH_SPEC.md` (copied to `docs/SPEC.md`). Unknown BSES details are null and marked for review. Other programs include only fragments explicitly named in Section 2.4; absent fragments remain empty rather than inferred.
- Skills and career requirements follow Section 3. Course skill contributions are the spec estimates and remain draft pending expert review. Career narrative copy is a starter seed description derived from role names; review before demo.
- `data:harvest` reads pasted text only and updates unresolved entries while preserving resolved records. It logs names that could not be paired with credit hours.
- The seeder uses deterministic replacement upserts and stores a SHA-256 `dataVersion` in MongoDB metadata.
- The host environment has Python 3.14 but no Node.js/npm, so npm validation, tests, typecheck, lint, and MongoDB double-seed verification could not be run here. The workspace also has no `.git` directory, so a phase commit/tag is not available in this checkout.
- No additional course, credit hour, or semester was intentionally introduced beyond source fragments in the specification; secondary-program credit hours not explicitly given remain null.
