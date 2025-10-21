FROM node:20-alpine AS base
WORKDIR /app
RUN corepack enable

FROM base AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml .npmrc* ./
COPY packages ./packages
COPY tsconfig.base.json ./
RUN pnpm -w install --frozen-lockfile && pnpm -C packages/workers install --frozen-lockfile

FROM deps AS build
RUN pnpm -C packages/workers run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/packages/workers/dist ./packages/workers/dist
COPY packages/workers/package.json ./packages/workers/package.json
RUN pnpm -C packages/workers install --prod
ENV WORKERS_PORT=3001
EXPOSE 3001
CMD ["node", "packages/workers/dist/main.js"]
