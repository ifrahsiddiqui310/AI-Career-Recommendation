# Deployment guide

Tracepath runs as a static Vite frontend on Vercel and an Express API with a private single-node MongoDB on Railway. Browsers only ever talk to the Vercel origin: `vercel.json` rewrites `/api/*` to the Railway API before the SPA fallback, so the `SameSite=Lax`, HTTP-only session cookies stay first-party.

## Live services

| Piece    | Where                                                                                                 | Configured by                       |
| -------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------- |
| Web      | Vercel project `tracepath`, https://tracepath-plum.vercel.app                                         | `vercel.json`                       |
| API      | Railway project `tracepath`, service `tracepath-api`, https://tracepath-api-production.up.railway.app | `Dockerfile`, `.railway/railway.ts` |
| Database | Railway service `MongoDB` (private network only, no public TCP proxy)                                 | Railway MongoDB template            |

Railway's `railway.json` (Config as Code) stops being read on 2027-01-01, so the API service is managed through Railway infrastructure-as-code in `.railway/railway.ts`. It declares only the build and health check; variables are deliberately unmanaged so secrets never enter the repository. Preview changes with `railway config plan` and apply them with `railway config apply`.

## How it fits together

- **Web build.** Vercel runs `npm ci`, builds `@tracepath/shared`, then the web app into `apps/web/dist`. Production builds call `/api/v1` unless `VITE_API_BASE` overrides it; the Vercel project also sets `VITE_API_BASE=/api/v1` explicitly.
- **API image.** The multi-stage `Dockerfile` compiles shared, engine and API with dev dependencies, then installs production dependencies only for those three workspaces. The image includes `data/` because the API reads `data/suggestions/course-ideas.json` at runtime, and `scripts/seed*.mjs` so the catalogue can be seeded from inside the private network.
- **Client addresses.** Requests pass through two proxies (Vercel, then Railway's edge), so the API sets `TRUST_PROXY_HOPS=2`. With one hop every student would share Vercel's egress address and the 10-per-window auth limiter would lock everyone out together. Trade-off: a client calling the Railway URL directly can forge one `X-Forwarded-For` entry and choose its own rate-limit key; it still cannot bypass origin checks or authentication.
- **Origins.** `WEB_ORIGIN` is the exact production Vercel origin. Vercel preview deployments use other origins and are rejected by the API's origin guard; add their origins to the comma-separated list if previews need a working API.

## Environment variables

| Variable                                      | Service       | Value                                                                                                                                                                      |
| --------------------------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                                    | Railway       | `production` (also baked into the image)                                                                                                                                   |
| `MONGODB_URI`                                 | Railway       | `mongodb://tracepath_app:<password>@${{MongoDB.RAILWAY_PRIVATE_DOMAIN}}:27017/tracepath?authSource=tracepath`, a `readWrite`-only user on `tracepath`, never the root user |
| `JWT_SECRET`                                  | Railway       | 64-character random value, generated at setup and stored only in Railway                                                                                                   |
| `WEB_ORIGIN`                                  | Railway       | `https://tracepath-plum.vercel.app`                                                                                                                                        |
| `TRUST_PROXY_HOPS`                            | Railway       | `2`                                                                                                                                                                        |
| `PORT`                                        | Railway       | Supplied by Railway; do not set                                                                                                                                            |
| `ENABLE_*` flags                              | Railway       | LLM explanations and semantic skills `false`; the other features `true`                                                                                                    |
| `NVIDIA_API_KEY`, `LLM_MODEL`                 | Railway       | Unset. Only add the key if intentionally enabling LLM explanations                                                                                                         |
| `VITE_API_BASE`                               | Vercel        | `/api/v1`                                                                                                                                                                  |
| `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD` | One-off shell | Admin bootstrap inputs; never stored in either service                                                                                                                     |

`COOKIE_DOMAIN` stays unset. `RATE_LIMIT_WINDOW_MS` and `RATE_LIMIT_MAX` use the defaults.

## Operating tasks

These run inside Railway's private network, through `railway ssh` (which needs an SSH key registered with `railway ssh keys add`).

- **Create the application database user** (once, on the `MongoDB` service, using the root credentials the template provides there):
  `mongosh -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --eval "db.getSiblingDB('tracepath').createUser({user:'tracepath_app',pwd:'<password from MONGODB_URI>',roles:[{role:'readWrite',db:'tracepath'}]})"`
- **Seed the catalogue** (on `tracepath-api`): `node scripts/seed.mjs`. Seeding replaces catalogue records wholesale, including any review-status edits made in the admin console, so it is run deliberately and never as part of each deploy.
- **Bootstrap the administrator** (on `tracepath-api`): set `ADMIN_EMAIL`, `ADMIN_NAME` and `ADMIN_PASSWORD` in the shell only, then run `node apps/api/dist/scripts/create-admin.js` (locally: `npm run admin:create`). Public administrator registration stays disabled.
- **After reseeding or admin edits**, browsers may show the previous catalogue for up to 60 seconds. Catalogue responses are `private, max-age=60`, so Vercel's edge never stores them.
- **Redeploy.** API: `railway up --service tracepath-api`. Web: `vercel deploy --prod`. If the Railway domain ever changes, update the `/api/:path*` destination in `vercel.json` (Vercel rewrites cannot read environment variables).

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
