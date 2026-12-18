# Deployment guide

The target deployment is a Railway API and single-node MongoDB service with a Vercel-hosted static Vite frontend. `vercel.json` configures the frontend build and SPA fallback; `proxy.ts` forwards API requests through Vercel to Railway, preserving same-origin session cookies. The existing `render.yaml` is retained but is not part of this deployment.

## Current readiness

Atlas remains untouched. The user has deferred copying its data, so a new Railway database must be initialized with the project seed data only; existing Atlas accounts and records will not be present there. Atlas last showed 142.28 MB used of 512 MB, and its only listed database user has the broad `atlasAdmin` role. No Railway or Vercel service has been deployed and no live connection has been verified. Railway currently shows a temporary Trial workspace ($5 or 30 days); the user approved temporary use without adding a card or upgrading.

## Setup

1. Keep the Atlas cluster unchanged. Before migration, create a dedicated Atlas migration user with `read` access scoped to the `tracepath` database. Do not use the existing `atlasAdmin` account. Back up the source database before copying it, and keep Atlas available until Railway data and the hosted app have been verified.
2. In Railway, stay on the **Free** plan. Create one project with the MongoDB template and API service. Keep MongoDB private to the project, mount its persistent volume at `/data/db`, and use a database volume no larger than the Free plan's 0.5 GB limit. Do not add a card, enable a public TCP proxy, or upgrade. Connect the API service to the public GitHub repository at the repository root. Build with `npm run build --workspace @tracepath/shared && npm run build --workspace @tracepath/engine && npm run build --workspace @tracepath/api`; start with `npm run start --workspace @tracepath/api`, and set the health-check path to `/api/v1/health`.
3. Use a least-privilege MongoDB application user with `readWrite` access only to `tracepath`. Set the API's `MONGODB_URI` privately in Railway to the Railway MongoDB service's internal connection string and the `tracepath` database. Do not use the MongoDB root/admin URI as the application's permanent credential.
4. Atlas data migration is deferred. Initialize the Railway database with `npm run seed`; this loads the project catalogue, not Atlas user accounts or existing user records. If migration is requested later, first create a dedicated Atlas migration user with `read` access scoped to `tracepath`, verify a backup, and migrate through a trusted environment. Keep URIs private and do not expose Railway MongoDB publicly.
5. In Vercel, import the same GitHub repository with the repository root as the project root. Set `RAILWAY_API_ORIGIN` to the API's HTTPS origin (for example, `https://<api-service>.up.railway.app`) and `VITE_API_BASE` to `/api/v1`. The `proxy.ts` middleware forwards `/api/*` requests to Railway before the SPA fallback. This keeps browser API requests on the Vercel origin so the existing `SameSite=Lax` cookies work without cross-site-cookie reliance.
6. Set the API's `WEB_ORIGIN` to the exact Vercel HTTPS origin and `JWT_SECRET` privately in Railway. Railway supplies `PORT`; do not set a fixed port. Keep `COOKIE_DOMAIN` unset. `NVIDIA_API_KEY` is optional and LLM features remain disabled unless intentionally configured.
7. From a trusted environment connected to the Railway database, run `npm run seed` to initialize the project catalogue, then bootstrap the initial administrator with `ADMIN_EMAIL`, `ADMIN_NAME`, and `ADMIN_PASSWORD` and run `npm run admin:create`. Keep all credentials private and do not enable public administrator registration.
8. Verify `/api/v1/health`, `/api/docs`, API proxying, CORS/origin checks, cookie-backed sign-in, account deletion, and data ownership in a real browser using the deployed Vercel URL. Keep Atlas intact until these checks pass.

### Environment variables

| Variable                                                                                                                                                         | Where/how to configure                                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `MONGODB_URI`                                                                                                                                                    | Required API secret. Set privately in Railway to the private Railway MongoDB URL scoped to `tracepath`; use the same value for trusted tasks. |
| `WEB_ORIGIN`                                                                                                                                                     | Required API setting. Set to the exact HTTPS origin of the Vercel site.                                                                       |
| `JWT_SECRET`                                                                                                                                                     | Required API secret. Generate and enter it privately in Railway; never copy it to GitHub or Vercel.                                           |
| `PORT`                                                                                                                                                           | Railway supplies the runtime port. Do not set a fixed value. Locally it defaults to `4000`.                                                   |
| `VITE_API_BASE`                                                                                                                                                  | Set in Vercel to `/api/v1`; Vercel proxies this path to Railway. It is not a secret.                                                          |
| `RAILWAY_API_ORIGIN`                                                                                                                                             | Set in Vercel to the API's HTTPS origin, without a path. Used by `proxy.ts` for runtime API forwarding.                                       |
| `NODE_ENV`                                                                                                                                                       | Set to `production` in Railway.                                                                                                               |
| `ENABLE_LLM_EXPLANATIONS`, `ENABLE_SEMANTIC_SKILLS`, `ENABLE_WHAT_IF`, `ENABLE_ELECTIVE_ADVISOR`, `ENABLE_PDF_EXPORT`, `ENABLE_FEEDBACK`, `ENABLE_ADMIN_CONSOLE` | Set in Railway. LLM and semantic-skill features default off; other listed features default on.                                                |
| `NVIDIA_API_KEY`, `LLM_MODEL`                                                                                                                                    | Optional. LLM explanations are disabled by default; only set the private key if intentionally enabling that feature.                          |
| `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD`                                                                                                                    | One-time admin bootstrap inputs for a trusted environment; do not commit or expose them in frontend code.                                     |

`COOKIE_DOMAIN`, `RATE_LIMIT_WINDOW_MS`, and `RATE_LIMIT_MAX` are optional; leave the cookie domain unset and use the application's rate-limit defaults. The root `.gitignore` excludes `.env` files while allowing the placeholder `.env.example`.

### Railway Free and Vercel Hobby limitations

Railway's [Free plan](https://docs.railway.com/pricing/free-plan) has no subscription fee or required card, but includes only $5/month in resource credits. CPU, memory, egress, and volume storage use those credits; when they run out, services stop until the next billing cycle. Free services sleep after 5–10 minutes without outbound traffic, but active API↔database connections prevent sleep and can consume the allowance. The single-node MongoDB volume is capped at 0.5 GB, and the database does not provide high availability. Keep backups outside the Railway volume.

Vercel's [Hobby plan](https://vercel.com/pricing) is $0 for personal projects and has usage limits; deployments may be paused after limits are exceeded. Vercel static assets do not sleep, but the Railway API and database can cold-start. These plans are suitable for a demo/staging deployment, not production availability or recovery guarantees.

## Release checklist

- For any production release, use a production-suitable host/database plan, configure `NODE_ENV`, database URI, a long random JWT secret, exact web origin, and public API base URL.
- Keep LLM flags off until the API key is configured; confirm the template path works without the key.
- Seed and inspect the completeness dashboard. Do not mark unverified data reviewed to clear warnings.
- Run the repository CI and browser accessibility suite from a Node 22 environment.
- Verify secure, HTTP-only session cookies, CORS, API rate limits, admin bootstrap, backup policy, and recovery procedure. The API and web must use HTTPS; validate cookie behavior on the actual origins.
- Students can register, sign in, and delete their account from `/me`; the API operation is `DELETE /api/v1/auth/me` and requires the signed-in user's password. It deletes the account, saved profile, the current browser's anonymous profile if present, account-owned recommendation snapshots, linked feedback, and audit records for that actor; retries can finish a partial cascade because the user record is removed last.
- Recommendations created while signed in belong to that account and are hidden from other sessions. Anonymous snapshots remain bearer-ID controlled, expire after 30 days, and cannot be retroactively associated with an account. Deleting an account does not clear local browser drafts or anonymous snapshots created before signing in.
- Test account deletion and ownership behavior in the target environment before launch; MongoDB child collections are deleted in sequence, so investigate and retry any reported deletion failure before confirming erasure.
- Set up hosting-provider alerts and log retention. Sentry or equivalent error tracking is not configured in this repository yet.

## Local production build

Use Node.js 22 or newer, install the locked workspaces with `npm ci`, build shared and engine before API, then build the web workspace. Set API values from `.env.example`; for Vercel, set `VITE_API_BASE=/api/v1` so browser requests use the same-origin Railway proxy. For local development, Docker Compose starts MongoDB only; app processes run through `npm run dev`.
