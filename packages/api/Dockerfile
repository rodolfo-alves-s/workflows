FROM node:20-alpine AS base
WORKDIR /app
RUN corepack enable

FROM base AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml .npmrc* ./
COPY packages ./packages
COPY tsconfig.base.json ./
RUN pnpm -w install --frozen-lockfile && pnpm -C packages/api install --frozen-lockfile

FROM deps AS build
ARG DATABASE_URL=postgresql://workflows:workflows@db:5432/workflows?schema=public
ENV DATABASE_URL=$DATABASE_URL
RUN pnpm -C packages/shared run prisma:compose && pnpm -C packages/shared exec prisma generate --schema prisma/schema.prisma
RUN pnpm -C packages/api run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NODE_PATH=/app/node_modules
COPY --from=deps /app/node_modules ./node_modules
COPY package.json pnpm-workspace.yaml ./
COPY --from=build /app/packages/api/dist ./packages/api/dist
COPY packages/api/package.json ./packages/api/package.json
RUN pnpm -C packages/api install --prod
ENV PORT=3000
EXPOSE 3000
CMD ["node", "-r", "reflect-metadata", "packages/api/dist/main.js"]
