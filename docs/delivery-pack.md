# Tracepath delivery pack

## Architecture

```mermaid
flowchart LR
  Student[Student browser] --> Web[React + Vite app]
  Web -->|typed REST requests| API[Express API]
  API --> Shared[Shared Zod schemas]
  API --> Engine[Pure recommendation engine]
  API --> Mongo[(MongoDB Atlas or local MongoDB)]
  Admin[Faculty reviewer] --> Web
  API -. optional, server-side only .-> LLM[NVIDIA NIM API]
  Seed[Versioned JSON seed data] -->|npm run seed| Mongo
```

The engine scores profiles deterministically. The optional model can phrase explanations or suggest catalogue skills; it never changes recommendation scores. The browser stores intake drafts locally. Recommendation snapshots are stored with a 30-day expiry.

## Data model

```mermaid
erDiagram
  UNIVERSITY ||--o{ DEPARTMENT : contains
  PROGRAM ||--o{ PROGRAM_COURSE : includes
  COURSE ||--o{ PROGRAM_COURSE : appears_in
  COURSE ||--o{ COURSE_SKILL : maps_to
  SKILL ||--o{ COURSE_SKILL : receives
  CAREER ||--o{ RECOMMENDATION_RESULT : ranked_in
  USER ||--o| PROFILE : owns
  PROFILE ||--o{ RECOMMENDATION : snapshots
  RECOMMENDATION ||--o{ FEEDBACK : receives
  USER ||--o{ AUDIT_LOG : performs
```

Collections are implemented in `apps/api/src/models/index.ts`. Recommendation results embed the engine output; `programCourses`, `courseSkills`, and catalogue records keep the editable knowledge base.

## API summary

The OpenAPI document is served at `/api/docs/openapi.json` and the readable index at `/api/docs`.

| Route                                         | Purpose                                     |
| --------------------------------------------- | ------------------------------------------- |
| `GET /api/v1/health`                          | API and data-version health check           |
| `GET /api/v1/programs`, `/skills`, `/careers` | Read catalogue data                         |
| `POST /api/v1/recommendations`                | Calculate and save a recommendation         |
| `GET` or `DELETE /api/v1/recommendations/:id` | Read or delete an expiring snapshot         |
| `POST /api/v1/recommendations/simulate`       | Calculate hypothetical marginal changes     |
| `/api/v1/auth/*`, `/api/v1/me/profile`        | Optional account and saved profile routes   |
| `/api/v1/admin/*`                             | Admin-only knowledge-base and review routes |

## Demo script

1. Open the landing page and select BS Embedded Systems.
2. Mark completed courses through a chosen semester; leave unknown roadmap entries visibly flagged.
3. Add a self-reported skill with evidence and calculate recommendations.
4. Open a career, inspect strengths and gaps, then try a course or project in What if.
5. Compare two careers and visit Method to explain the scoring formula and confidence limits.
6. Save or print the results. Submit feedback if the demo environment has feedback enabled.
7. Sign in with a provisioned reviewer account, preview a program import, inspect the completeness and feedback views, and review an audit entry.

Do not present the current seeded career ranking as faculty-validated; the evidence and review flags are listed in [open data items](open-data-items.md).

## User guide

- Pick the closest listed UOL program and current semester.
- Mark only courses actually completed or in progress. Unknown course details remain flagged.
- Self-reported skills are optional; select evidence that reflects your experience.
- Treat percentages as similarity estimates, not predictions of employment or success.
- Read the skill gaps and Method page before acting on a ranking. What-if changes are hypothetical.
- Results are saved in an expiring snapshot; use the delete control when you want to remove one sooner. Intake drafts stay in the current browser.

## Limitations and future work

- The BSES roadmap and additional degree fragments contain unknown credits, placements, or semester content.
- Course-to-skill contributions and career requirements need faculty/senior review; labour-market evidence is not yet collected.
- The curated career catalogue is not a complete list of jobs, and similarity scores are not outcome probabilities.
- The evaluation requires UOL reviewers and students; no participant results are included yet.
- Future work includes more reviewed programs, a completed gold-set study, deployment monitoring and error tracking, and re-evaluation after roadmap updates.

## Deployment

See [deployment guide](deployment.md) for the Vercel and Railway setup, MongoDB configuration, required secrets, and release checks.
