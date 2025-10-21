FROM node:20-alpine AS base
WORKDIR /app
RUN corepack enable

FROM base AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml .npmrc* ./
COPY packages ./packages
COPY tsconfig.base.json ./
RUN pnpm -w install --frozen-lockfile && pnpm -C packages/app install --frozen-lockfile

FROM deps AS build
RUN pnpm -C packages/app run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/packages/app/.next ./packages/app/.next
COPY packages/app/public ./packages/app/public
COPY packages/app/package.json ./packages/app/package.json
RUN pnpm -C packages/app install --prod
ENV PORT=3002
EXPOSE 3002
CMD ["sh","-lc","cd packages/app && pnpm start"]
