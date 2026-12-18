# Tracepath API image for Railway. The web app is deployed separately on Vercel.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
COPY packages/engine/package.json packages/engine/
# Dev dependencies (TypeScript) are needed to compile; lifecycle scripts (husky) are not.
RUN npm ci --include=dev --ignore-scripts
COPY tsconfig.json ./
COPY packages ./packages
COPY apps/api ./apps/api
RUN npm run build --workspace @tracepath/shared \
  && npm run build --workspace @tracepath/engine \
  && npm run build --workspace @tracepath/api

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
COPY packages/engine/package.json packages/engine/
RUN npm ci --omit=dev --ignore-scripts \
  --workspace @tracepath/api --workspace @tracepath/shared --workspace @tracepath/engine \
  && npm cache clean --force
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/packages/engine/dist packages/engine/dist
COPY --from=build /app/apps/api/dist apps/api/dist
# The API reads data/suggestions at runtime; data/seed and scripts allow a manual
# `node scripts/seed.mjs` through `railway ssh`; the admin bootstrap is compiled
# into apps/api/dist/scripts/create-admin.js.
COPY data ./data
COPY scripts/seed.mjs scripts/seed-utils.mjs ./scripts/
USER node
CMD ["node", "apps/api/dist/index.js"]
