# ---- deps ------------------------------------------------------------------
FROM node:22-slim AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# ---- build -----------------------------------------------------------------
FROM node:22-slim AS build
WORKDIR /app

# NEXT_PUBLIC_* values are inlined into the browser bundle (and the CSP headers in
# next.config.mjs) at BUILD time - changing them later needs a rebuild.
# They are the URLs the BROWSER uses to reach the APIs.
ARG NEXT_PUBLIC_BACKEND_API_URL=http://localhost:8000
ARG NEXT_PUBLIC_BACKEND_ERP_API_URL=http://localhost:4000
ARG NEXT_PUBLIC_BACKEND_API_FOLLOW_HOST=true
ARG NEXT_PUBLIC_NEXORA_AI_API_URL=http://localhost:8100
ENV NEXT_PUBLIC_BACKEND_API_URL=$NEXT_PUBLIC_BACKEND_API_URL \
    NEXT_PUBLIC_BACKEND_ERP_API_URL=$NEXT_PUBLIC_BACKEND_ERP_API_URL \
    NEXT_PUBLIC_BACKEND_API_FOLLOW_HOST=$NEXT_PUBLIC_BACKEND_API_FOLLOW_HOST \
    NEXT_PUBLIC_NEXORA_AI_API_URL=$NEXT_PUBLIC_NEXORA_AI_API_URL \
    NEXT_TELEMETRY_DISABLED=1

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build && npm prune --omit=dev

# ---- runtime ---------------------------------------------------------------
FROM node:22-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000

COPY --from=build --chown=node:node /app/package.json ./package.json
COPY --from=build --chown=node:node /app/next.config.mjs ./next.config.mjs
COPY --from=build --chown=node:node /app/public ./public
COPY --from=build --chown=node:node /app/.next ./.next
COPY --from=build --chown=node:node /app/node_modules ./node_modules

USER node
EXPOSE 3000
CMD ["npx", "next", "start", "-p", "3000", "-H", "0.0.0.0"]
