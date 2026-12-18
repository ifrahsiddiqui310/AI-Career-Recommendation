# Deployment guide

`render.yaml` describes a Node API and static Vite site. It prepares hosting; it does not deploy the app or create a MongoDB Atlas database.

## Current readiness

The blueprint targets a $0 staging deployment using the existing MongoDB Atlas M0 database, a Render Free API web service, and a free Render static site. It does not create hosting resources or change the Atlas database. No hosted services or live database connection have been verified. Render explicitly advises against using its Free web services for production; academic review and the hosted checks below also remain outstanding.

## Setup

1. Keep the existing Atlas M0 cluster. Create or use a database user scoped to the Tracepath database, and store its connection string only as the API's private `MONGODB_URI` environment variable. In Atlas Network Access, allow the outbound CIDR ranges shown for the Render API service under **Connect > Outbound**. Do not put the URI in frontend variables, source files, or GitHub.
2. Push the updated repository to GitHub. In Render, choose **New > Blueprint**, connect the repository and branch, and apply `render.yaml`. Before applying, confirm `tracepath-api` is on the **Free** plan and `tracepath-web` is a static site. Do not approve a paid upgrade or add paid services. The API build compiles shared and engine packages before the API; its health path is `/api/v1/health`.
3. After Render provides the service URLs, set the API's `WEB_ORIGIN` to the exact HTTPS URL of the static site. Set the static site's `VITE_API_BASE` to the API URL plus `/api/v1`, then redeploy the static site because Vite embeds this value at build time. The generated `onrender.com` URLs can be used without purchasing a domain.
4. `MONGODB_URI` and `WEB_ORIGIN` are entered privately in Render. Render generates `JWT_SECRET`; keep it private. Render supplies `PORT` (default `10000`); do not override it in the blueprint. The API reads that value and listens on `0.0.0.0`. `NVIDIA_API_KEY` is optional and LLM features remain disabled; only configure a key and enable the feature after reviewing the provider and fallback behavior. Leave `COOKIE_DOMAIN` unset for Render's generated domains.
5. From a trusted environment, run `npm run seed` once with `MONGODB_URI` set to the Atlas URI. Bootstrap the first administrator with `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD`, and `MONGODB_URI`, then run `npm run admin:create`. Keep these values out of GitHub and do not enable public administrator registration.
6. Verify `/api/v1/health`, `/api/docs`, CORS, and cookie-backed sign-in in a real browser using the deployed URLs. The session cookie uses `SameSite=Lax`; confirm that the browser treats the origins as expected before relying on authenticated features. Test account deletion and ownership behavior against the hosted Atlas database.

### Environment variables

| Variable                                                                                                                                                         | Where/how to configure                                                                                                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MONGODB_URI`                                                                                                                                                    | Required API secret. Set privately in Render to the existing Atlas M0 connection string. Also needed in the trusted environment for seed/admin commands. |
| `WEB_ORIGIN`                                                                                                                                                     | Required API setting. Set to the exact HTTPS origin of the Render static site.                                                                           |
| `JWT_SECRET`                                                                                                                                                     | Required API secret. The blueprint asks Render to generate it; do not copy it into GitHub or the frontend.                                               |
| `PORT`                                                                                                                                                           | Render supplies this at runtime (default `10000`). Do not set a fixed value in the blueprint. Locally it defaults to `4000`.                             |
| `VITE_API_BASE`                                                                                                                                                  | Required public frontend build setting. Set to the API URL plus `/api/v1`; it is not a secret.                                                           |
| `NODE_ENV`                                                                                                                                                       | Set to `production` by the blueprint.                                                                                                                    |
| `ENABLE_LLM_EXPLANATIONS`, `ENABLE_SEMANTIC_SKILLS`, `ENABLE_WHAT_IF`, `ENABLE_ELECTIVE_ADVISOR`, `ENABLE_PDF_EXPORT`, `ENABLE_FEEDBACK`, `ENABLE_ADMIN_CONSOLE` | Set by the blueprint. LLM and semantic-skill features default off; other listed features default on.                                                     |
| `NVIDIA_API_KEY`, `LLM_MODEL`                                                                                                                                    | Optional. LLM explanations are disabled by default; only set the private key if intentionally enabling that feature.                                     |
| `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD`                                                                                                                    | One-time admin bootstrap inputs for a trusted environment; do not commit or expose them in frontend code.                                                |

`COOKIE_DOMAIN`, `RATE_LIMIT_WINDOW_MS`, and `RATE_LIMIT_MAX` are optional; leave the cookie domain unset for generated Render URLs and use the application's defaults for rate limits. The root `.gitignore` excludes `.env` files while allowing the placeholder `.env.example`.

### Render Free limitations

Render's [Free web services](https://render.com/docs/free) are intended for testing and hobby projects, not production:

- The API spins down after 15 minutes without inbound traffic; its next request can wait about a minute for a cold start.
- A free instance has 0.1 CPU and 512 MB RAM. Render may restart it, and its local filesystem is ephemeral; do not store user data or uploads there.
- Free web services share a 750-instance-hour monthly workspace allowance. Bandwidth and build-pipeline minutes also have included limits; exhausting limits can suspend services or prevent new builds. To avoid billable overages, do not add a payment method; Render documents that free services/builds are suspended when limits are exhausted and no payment method is on file. Do not authorize a paid upgrade.
- Free instances do not support persistent disks, multiple instances/scaling, SSH, or one-off jobs. Render may suspend a free service that makes unusually high outbound traffic, including traffic to an external database.
- Render static sites are free, but still count toward included bandwidth and build-pipeline usage.

The application stores persistent records in Atlas, not on Render's filesystem. Atlas M0's own free-tier limits still apply. A free deployment is suitable for staging/demo use only and does not provide production availability or recovery guarantees.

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

Use Node.js 22 or newer, install the locked workspaces with `npm ci`, build shared and engine before API, then build the web workspace. Set the API environment values from `.env.example`; configure `VITE_API_BASE` to the deployed API path at web build time. For local development, Docker Compose starts MongoDB only; the app processes run through `npm run dev`.
