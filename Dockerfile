# syntax=docker/dockerfile:1
#
#   docker build -t site --build-arg SITE_URL=https://www.example.com .
#   docker run -p 4321:4321 --env-file .env.production site
#
# Pages are prerendered at build time, so the public (client) variables —
# SITE_URL, SITE_INDEXABLE, ANALYTICS_*, TURNSTILE_SITE_KEY — are build args:
# one image per site/environment. Server variables (LEAD_*, SMTP_*, ...) are
# read at runtime. The image runs the Node server as the non-root `node` user.

ARG NODE_VERSION=24

# ─── Dependencies ───────────────────────────────────────────────────────────
FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /app
ENV HUSKY=0
COPY package.json package-lock.json ./
RUN npm ci

# ─── Production dependencies (what the server imports at runtime) ───────────
FROM node:${NODE_VERSION}-alpine AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

# ─── Build ──────────────────────────────────────────────────────────────────
FROM deps AS build
COPY . .
ARG SITE_URL=http://localhost:4321
ARG SITE_INDEXABLE=true
ARG ANALYTICS_PROVIDER=none
ARG GA4_MEASUREMENT_ID=
ARG PLAUSIBLE_DOMAIN=
ARG PLAUSIBLE_SCRIPT_URL=
ARG UMAMI_WEBSITE_ID=
ARG UMAMI_SCRIPT_URL=
ARG TURNSTILE_SITE_KEY=
ENV SITE_URL=${SITE_URL} \
    SITE_INDEXABLE=${SITE_INDEXABLE} \
    ANALYTICS_PROVIDER=${ANALYTICS_PROVIDER} \
    GA4_MEASUREMENT_ID=${GA4_MEASUREMENT_ID} \
    PLAUSIBLE_DOMAIN=${PLAUSIBLE_DOMAIN} \
    PLAUSIBLE_SCRIPT_URL=${PLAUSIBLE_SCRIPT_URL} \
    UMAMI_WEBSITE_ID=${UMAMI_WEBSITE_ID} \
    UMAMI_SCRIPT_URL=${UMAMI_SCRIPT_URL} \
    TURNSTILE_SITE_KEY=${TURNSTILE_SITE_KEY} \
    ASTRO_TELEMETRY_DISABLED=1
RUN npm run build

# ─── Runtime ────────────────────────────────────────────────────────────────
FROM node:${NODE_VERSION}-alpine AS runtime
# Set by the release workflow; reported by /health.
ARG APP_VERSION=dev
ENV NODE_ENV=production \
    APP_VERSION=${APP_VERSION} \
    HOST=0.0.0.0 \
    PORT=4321
WORKDIR /app
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
USER node
EXPOSE 4321
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/health" >/dev/null || exit 1
CMD ["node", "dist/server/entry.mjs"]
