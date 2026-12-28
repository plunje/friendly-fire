# Friendly Fire: API + SSE + frontend in één Node-proces.
# De build-stages draaien op de architectuur van de bouwmachine; hun uitvoer
# is gewone JavaScript, dus de laatste stage voor linux/arm64 (Raspberry Pi) kopieert alleen bestanden.

FROM --platform=$BUILDPLATFORM node:22-alpine AS frontend
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
# De frontend importeert de view-types uit de backend
COPY backend/src/types.ts /src/backend/src/types.ts
RUN npm run build

FROM --platform=$BUILDPLATFORM node:22-alpine AS backend
WORKDIR /src/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build && npm ci --omit=dev

FROM node:22-alpine
ARG VERSION=dev
ENV NODE_ENV=production \
    DATA_DIR=/data \
    PORT=8080 \
    APP_VERSION=$VERSION
# Zelfde relatieve paden als in de repo, zodat server.ts ../../../frontend/dist vindt
WORKDIR /app/backend
COPY --from=backend --chown=node:node /src/backend/package.json ./package.json
COPY --from=backend --chown=node:node /src/backend/node_modules ./node_modules
COPY --from=backend --chown=node:node /src/backend/dist ./dist
COPY --from=frontend --chown=node:node /src/frontend/dist /app/frontend/dist
RUN mkdir -p /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=60s --timeout=5s --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/src/server.js"]
