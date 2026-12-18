# Deployment guide

`render.yaml` describes a Node API and static Vite site. It prepares hosting; it does not deploy the app or create a MongoDB Atlas database.

## Setup

1. Create a MongoDB Atlas database and a database user with access only to the Tracepath database. Allow network access from the API host and set `MONGODB_URI` as a private API environment variable.
2. Create the Render services from the blueprint. The API builds shared and engine packages before compiling the API. Its health path is `/api/v1/health`.
3. Use a custom domain with the web app and API on sibling subdomains (for example, `app.example.com` and `api.example.com`). The session cookie uses `SameSite=Lax`; unrelated hosting domains may be treated as cross-site by browsers and break cookie-backed authentication. If sibling subdomains are not available, configure a same-origin reverse proxy or validate an alternative cookie policy in real browsers before release. Copy the web origin into the API's `WEB_ORIGIN` value. Set `VITE_API_BASE` on the static service to the API origin plus `/api/v1`, then redeploy the static service because Vite embeds this value at build time.
4. Render generates `JWT_SECRET`. Keep it private. `NVIDIA_API_KEY` is optional; LLM features are disabled in the blueprint. Set `LLM_MODEL` and enable each relevant flag only after reviewing provider settings and testing the fallback path.
5. Bootstrap the first administrator in a trusted environment with `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD`, and `MONGODB_URI`, then run `npm run admin:create`. Do not enable public administrator registration.
6. Run the seed command once from a trusted environment pointed at the Atlas database. Verify `/api/v1/health`, the API docs, and browser origin configuration before sharing the URL.

`WEB_ORIGIN` and `VITE_API_BASE` are intentionally entered after the first deploy because each service receives its generated origin from the host. API and web must use HTTPS in production. The API trusts one reverse proxy in production for client IP rate limiting; revise that setting if the hosting topology changes.

## Release checklist

- Set production `NODE_ENV`, database URI, a long random JWT secret, exact web origin, and public API base URL.
- Keep LLM flags off until the API key is configured; confirm the template path works without the key.
- Seed and inspect the completeness dashboard. Do not mark unverified data reviewed to clear warnings.
- Run the repository CI and browser accessibility suite from a Node 22 environment.
- Verify secure, HTTP-only session cookies, CORS, API rate limits, admin bootstrap, backup policy, and recovery procedure.
- Students can register, sign in, and delete their account from `/me`; the API operation is `DELETE /api/v1/auth/me` and requires the signed-in user's password. It deletes the account, saved profile, the current browser's anonymous profile if present, account-owned recommendation snapshots, linked feedback, and audit records for that actor; retries can finish a partial cascade because the user record is removed last.
- Recommendations created while signed in belong to that account and are hidden from other sessions. Anonymous snapshots remain bearer-ID controlled, expire after 30 days, and cannot be retroactively associated with an account. Deleting an account does not clear local browser drafts or anonymous snapshots created before signing in.
- Test account deletion and ownership behavior in the target environment before launch; MongoDB child collections are deleted in sequence, so investigate and retry any reported deletion failure before confirming erasure.
- Set up hosting-provider alerts and log retention. Sentry or equivalent error tracking is not configured in this repository yet.

## Local production build

Use Node.js 22 or newer, install the locked workspaces with `npm ci`, build shared and engine before API, then build the web workspace. Set the API environment values from `.env.example`; configure `VITE_API_BASE` to the deployed API path at web build time. For local development, Docker Compose starts MongoDB only; the app processes run through `npm run dev`.
