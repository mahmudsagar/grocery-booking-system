# syntax=docker/dockerfile:1
# Multi-stage, bookworm-slim. Targets: development | production
#   docker compose -f docker-compose.dev.yml build     -> target: development
#   docker compose -f docker-compose.prod.yml build    -> target: production

FROM node:22-bookworm-slim AS dependencies
WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

# --- Dev: bind-mount repo in compose; anonymous volume keeps node_modules ---
FROM dependencies AS development
COPY tsconfig.json ./
COPY src ./src
ENV NODE_ENV=development
EXPOSE 3000
CMD ["npm", "run", "dev"]

# --- Compile ---
FROM dependencies AS build
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# --- Prod runtime (minimal deps) ---
FROM node:22-bookworm-slim AS production
WORKDIR /app

ENV NODE_ENV=production

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci --omit=dev \
  && npm install prisma@5.22.0 --no-save --no-audit

COPY prisma ./prisma
COPY --from=build /app/dist ./dist
RUN npx prisma generate

USER node

EXPOSE 3000

ENTRYPOINT ["sh", "-c", "npx prisma migrate deploy && exec node dist/server.js"]
