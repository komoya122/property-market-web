# syntax=docker/dockerfile:1

# Pinned to a patch release so builds are reproducible; bump it deliberately.
ARG NODE_IMAGE=node:24.22.3-alpine3.24

FROM ${NODE_IMAGE} AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable pnpm

FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
  pnpm install --frozen-lockfile --ignore-scripts

FROM base AS builder
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm build && pnpm build:migrate

FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# apk upgrade pulls OS security fixes published after the base image was cut.
# The standalone server needs only `node`. npm, npx, yarn and corepack are
# build tooling, and their bundled packages carry most of the image's CVEs.
RUN apk upgrade --no-cache \
  && rm -rf /usr/local/lib/node_modules \
    /usr/local/bin/npm /usr/local/bin/npx \
    /usr/local/bin/corepack \
    /usr/local/bin/yarn /usr/local/bin/yarnpkg /opt/yarn-*

COPY --from=builder /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
# One-shot migrator: `node migrate.mjs` applies drizzle/*.sql (seed.sql is excluded).
COPY --from=builder /app/dist/migrate.mjs ./migrate.mjs
COPY --from=builder /app/drizzle/meta ./drizzle/meta
COPY --from=builder /app/drizzle/[0-9]*.sql ./drizzle/

# Numeric uid of the image's `node` user, so Kubernetes runAsNonRoot can verify it.
USER 1000:1000
EXPOSE 3000

CMD ["node", "server.js"]
