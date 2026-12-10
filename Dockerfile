# Image production (F2). Build: docker build -t gia-su-ai .
# Target mặc định "app": server Next standalone. Target "migrate": chạy prisma migrate deploy rồi thoát.
ARG NODE_VERSION=26

FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
# postinstall chạy prisma generate (cần schema), nên chép prisma trước
RUN npm ci

FROM deps AS build
WORKDIR /app
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Biến giả để build không lỗi; env() đọc lười nên build không gọi model hay CSDL
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build \
    OPENAI_BASE_URL=http://build.invalid/v1 \
    OPENAI_API_KEY=build \
    BETTER_AUTH_SECRET=build-time-placeholder-secret-not-used-at-runtime
RUN mkdir -p public && npm run build

# Chạy migration khi deploy (docker compose chạy service này trước app)
FROM node:${NODE_VERSION}-alpine AS migrate
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json prisma.config.ts ./
COPY prisma ./prisma
USER node
CMD ["node_modules/.bin/prisma", "migrate", "deploy"]

FROM node:${NODE_VERSION}-alpine AS app
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health/live >/dev/null || exit 1
CMD ["node", "server.js"]
