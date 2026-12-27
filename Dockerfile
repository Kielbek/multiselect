# syntax=docker/dockerfile:1.7
# KursDoPolicji.pl: gotowa strona, API i baza SQLite w jednym małym kontenerze.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
# Adres trafia do mapy witryny i linków kanonicznych, więc musi być znany przy budowaniu.
ARG SITE_URL=https://kursdopolicji.pl
RUN SITE_URL=$SITE_URL npm run build && npm run build:serwer

FROM node:22-alpine
ENV NODE_ENV=production PORT=4000 DATA_DIR=/data
WORKDIR /app
# Do działania wystarczy sam Node.
RUN rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx \
      /usr/local/bin/corepack /opt/yarn* /usr/local/bin/yarn /usr/local/bin/yarnpkg \
 && mkdir -p /data && chown node:node /data
COPY --from=build /app/dist/serwer ./
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/api/health > /dev/null || exit 1
CMD ["node", "--disable-warning=ExperimentalWarning", "--max-old-space-size=192", "main.mjs"]
