# Tracepath

Tracepath is a degree-aware career mapping app for University of Lahore students. The monorepo contains the React student experience, Express API, shared Zod schemas, a deterministic recommendation engine, and curated seed data.

## Current build

The student-facing experience includes the landing page, four-step intake with a local draft, roadmap explorer, results, career details, compare, method, profile, what-if simulator, feedback, and an exploratory degree-fit page at `/degree-fit`. Degree-fit rankings use deterministic curriculum alignment; optional AI only suggests catalogue skills after free-text input, and students must confirm suggestions. The internal design route is `/design`.

## Local development

Use Node.js 22 or newer and install workspace dependencies with `npm install`. Copy `.env.example` to an untracked root `.env`, then set a unique local `JWT_SECRET` and the local `MONGODB_URI` and `WEB_ORIGIN` values. Start MongoDB with `docker compose up -d`, seed the catalogue with `npm run seed`, and run `npm run dev` to start the workspaces. The API loads the root `.env` file. Validate seed data with `npm run data:validate`.

The web app expects the API at `http://localhost:4000/api/v1` by default. Set `VITE_API_BASE` to override it. Playwright accessibility and screenshot checks are available through `npm run test:e2e --workspace @tracepath/web` after installing the Playwright Chromium browser.

## Curriculum data

All 12 seeded program entries now show courses in every semester. The BS Artificial Intelligence entry displays the UOL BS Robotics and Artificial Intelligence roadmap it links to; this is not a distinct, verified BS AI curriculum, so its separate total credit hours remain under review. Other published credit or placement discrepancies remain flagged. Speculative course ideas stay separate from official courses and recommendation scoring. See [docs/data-report.md](docs/data-report.md) and [docs/open-data-items.md](docs/open-data-items.md).

Phase 5 adds optional explanations and semantic skill suggestions behind API feature flags. Template explanations work without an AI key. To enable NVIDIA NIM features, set `NVIDIA_API_KEY`, `LLM_MODEL`, and the matching `ENABLE_*` flags in an untracked `.env`. Never put API keys in source files or commit them. Create or rotate an administrator using `ADMIN_EMAIL`, `ADMIN_NAME`, and `ADMIN_PASSWORD` in the local environment, then run `npm run admin:create`; public registration cannot grant administrator access.

## Phase 6 delivery and deployment

The delivery overview is in [docs/delivery-pack.md](docs/delivery-pack.md), with hosting setup in [docs/deployment.md](docs/deployment.md). `render.yaml` prepares Render web and API services; MongoDB Atlas and production environment values still need to be provisioned. The evaluation export command is `npm run evaluation:export`; it exports de-identified feedback and compares current engine rankings against human rankings entered in `data/evaluation/human-rankings.csv`.

Data gaps are fully itemized in [docs/open-data-items.md](docs/open-data-items.md). Phase notes are in `docs/phase-1-notes.md` through `docs/phase-6-notes.md`.
