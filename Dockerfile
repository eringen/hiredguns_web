# syntax=docker/dockerfile:1
FROM node:24.15.0-bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends \
    make gcc libc6-dev cmake python3 python3-pil ffmpeg curl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY Makefile ./
COPY tools/render-music.c tools/render-music.c
# Verified archives are build inputs only; existing build output is never copied.
COPY external/downloads/HiredGunsCD32_DevFiles.tar.xz external/downloads/libxmp-4.6.2.tar.gz external/downloads/
RUN make build/render-music
COPY tools/ tools/
COPY src/ src/
COPY web/ web/
RUN make preview-build && npm test

FROM node:24.15.0-alpine AS runtime
ENV NODE_ENV=production PORT=8013
WORKDIR /app
COPY --from=build --chown=node:node /app/node_modules/ node_modules/
COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/src/ src/
COPY --from=build --chown=node:node /app/tools/multiplayer-server.mjs /app/tools/room-capacity.mjs tools/
COPY --from=build --chown=node:node /app/build/preview/ build/preview/
USER node
EXPOSE 8013
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"
CMD ["node", "tools/multiplayer-server.mjs"]
