# syntax=docker/dockerfile:1.7
FROM node:22.22.0-alpine AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable
WORKDIR /app

FROM base AS dependencies
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY apps/worker/package.json apps/worker/package.json
COPY packages/catalog/package.json packages/catalog/package.json
COPY packages/contracts/package.json packages/contracts/package.json
COPY packages/database/package.json packages/database/package.json
RUN pnpm install --frozen-lockfile

FROM dependencies AS builder
COPY . .
RUN pnpm build

FROM node:22.22.0-alpine AS api
ENV NODE_ENV=production
WORKDIR /app
RUN addgroup -S dshhub && adduser -S dshhub -G dshhub
COPY --from=builder --chown=dshhub:dshhub /app/apps/api/dist ./apps/api/dist
COPY --from=dependencies --chown=dshhub:dshhub /app/node_modules ./node_modules
COPY --from=dependencies --chown=dshhub:dshhub /app/apps/api/node_modules ./apps/api/node_modules
USER dshhub
EXPOSE 4100
CMD ["node", "apps/api/dist/server.js"]

FROM node:22.22.0-alpine AS migrate
ENV NODE_ENV=production
WORKDIR /app
COPY --from=builder /app/packages/database/dist ./packages/database/dist
COPY --from=builder /app/packages/database/migrations ./packages/database/migrations
COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=dependencies /app/packages/database/node_modules ./packages/database/node_modules
CMD ["node", "packages/database/dist/migrate.js"]

FROM node:22.22.0-alpine AS worker
ENV NODE_ENV=production
WORKDIR /app
RUN addgroup -S dshhub && adduser -S dshhub -G dshhub
COPY --from=builder --chown=dshhub:dshhub /app/apps/worker/dist ./apps/worker/dist
COPY --from=dependencies --chown=dshhub:dshhub /app/node_modules ./node_modules
COPY --from=dependencies --chown=dshhub:dshhub /app/apps/worker/node_modules ./apps/worker/node_modules
USER dshhub
CMD ["node", "apps/worker/dist/worker.js"]

FROM node:22.22.0-alpine AS web
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
WORKDIR /app
RUN addgroup -S dshhub && adduser -S dshhub -G dshhub
COPY --from=builder --chown=dshhub:dshhub /app/apps/web/.next/standalone ./
COPY --from=builder --chown=dshhub:dshhub /app/apps/web/.next/static ./apps/web/.next/static
USER dshhub
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
