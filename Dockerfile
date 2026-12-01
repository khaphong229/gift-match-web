# =============================================================================
# DOCKERFILE FOR NEXT.JS (GIFTMATCH WEB) - STANDALONE MULTI-STAGE BUILD
# =============================================================================

# Stage 1: Base image
FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Stage 2: Dependencies
FROM base AS deps
COPY package*.json ./
RUN npm ci --legacy-peer-deps

# Stage 3: Builder
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Environment variables needed during build
ARG NEXT_PUBLIC_APP_URL=https://giftmatch.io.vn
ARG NEXT_PUBLIC_API_GATEWAY_URL=https://gateway.giftmatch.io.vn/api/v1
ARG API_GATEWAY_URL=https://gateway.giftmatch.io.vn
ARG NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_cmVsYXhlZC10dXJrZXktNjcuY2xlcmsuYWNjb3VudHMuZGV2JA
ARG CLERK_SECRET_KEY=your_clerk_secret_key
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID=480541155563-u7bd0ko9dt4pijmst1o69fkmrg39kjjk.apps.googleusercontent.com
ARG NEXT_PUBLIC_LOGGING_LEVEL=info

ENV NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL}
ENV NEXT_PUBLIC_API_GATEWAY_URL=${NEXT_PUBLIC_API_GATEWAY_URL}
ENV API_GATEWAY_URL=${API_GATEWAY_URL}
ENV NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}
ENV CLERK_SECRET_KEY=${CLERK_SECRET_KEY}
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=${NEXT_PUBLIC_GOOGLE_CLIENT_ID}
ENV NEXT_PUBLIC_LOGGING_LEVEL=${NEXT_PUBLIC_LOGGING_LEVEL}
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# Disable Sentry during docker build if not configured
ENV NEXT_PUBLIC_SENTRY_DISABLED=true

RUN npm run build

# Stage 4: Production Runner
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy public & standalone build output
COPY --from=builder /app/public ./public

# Set correct permission for prerender cache
RUN mkdir .next && chown nextjs:nodejs .next

# Copy standalone build assets
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
