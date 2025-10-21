FROM node:20-alpine AS base
WORKDIR /app
RUN corepack enable

FROM base AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml .npmrc* ./
COPY packages ./packages
COPY tsconfig.base.json ./
RUN pnpm -w install --frozen-lockfile

FROM deps AS build
RUN sh -lc "cd packages/app && node ../../node_modules/next/dist/bin/next build --turbopack"

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/packages/app/.next ./packages/app/.next
COPY packages/app/public ./packages/app/public
ENV PORT=3002
EXPOSE 3002
CMD ["pnpm","-w","-F","@workflows/app","start"]
