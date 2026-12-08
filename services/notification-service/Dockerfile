FROM node:20-alpine AS builder
WORKDIR /app
COPY services/notification-service/package*.json ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001

COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --chown=nodejs:nodejs services/notification-service/ ./
COPY --chown=nodejs:nodejs shared/ ../shared/
RUN ln -s /app/node_modules /node_modules

USER nodejs
EXPOSE 5011

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:5011/health || exit 1

CMD ["node", "src/server.js"]

