FROM node:20-alpine AS base
WORKDIR /app
RUN corepack enable

FROM base AS deps
WORKDIR /app
# Copy only root manifests and API manifests + prisma
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml .npmrc* ./
COPY tsconfig.base.json ./
COPY packages/api/package.json ./packages/api/package.json
# Copy API-local prisma schema
## Prisma schema not needed anymore (using pg for health). Skipping prisma copy.
# Install workspace and api deps
RUN pnpm -w install --no-frozen-lockfile && pnpm -C packages/api install --no-frozen-lockfile
## Skip prisma generate

FROM deps AS build
WORKDIR /app
COPY packages ./packages
# Bring API node_modules into build stage for tsc
COPY --from=deps /app/packages/api/node_modules ./packages/api/node_modules
# Build API using local typescript binary
RUN node packages/api/node_modules/typescript/bin/tsc -p packages/api/tsconfig.json

FROM node:20-alpine AS runner
WORKDIR /app/packages/api
RUN corepack enable
ENV NODE_ENV=production
COPY --from=deps /app/packages/api/node_modules ./node_modules
COPY --from=build /app/packages/api/dist ./dist
COPY packages/api/package.json ./package.json
RUN pnpm install --prod --no-frozen-lockfile
ENV PORT=3000
EXPOSE 3000
CMD ["node", "dist/main.js"]
