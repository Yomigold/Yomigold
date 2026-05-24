FROM node:20-alpine AS base
WORKDIR /app
RUN apk add --no-cache openssl

FROM base AS deps
COPY package*.json ./
COPY apps/api/package*.json ./apps/api/
COPY packages/shared/package*.json ./packages/shared/
COPY packages/database/package*.json ./packages/database/
RUN npm ci --workspace=apps/api --workspace=packages/shared --workspace=packages/database

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build --workspace=packages/shared
RUN npm run db:generate --workspace=packages/database
RUN npm run build --workspace=apps/api

FROM base AS runner
ENV NODE_ENV=production
WORKDIR /app/apps/api
COPY --from=builder /app/apps/api/dist ./dist
COPY --from=builder /app/node_modules ../../node_modules
COPY --from=builder /app/packages/database/prisma ../../packages/database/prisma
EXPOSE 3001
CMD ["node", "dist/main"]
