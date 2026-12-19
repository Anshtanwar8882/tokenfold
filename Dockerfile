FROM node:26-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY src ./src
COPY server ./server
COPY *.test.mjs smoke.mjs index.html tsconfig.json vite.config.ts ./
RUN npm run lint && npm run build && npm prune --omit=dev

FROM node:26-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends fonts-liberation && rm -rf /var/lib/apt/lists/* && mkdir /data && chown node:node /data
WORKDIR /app
ENV TOKENFOLD_DATA_DIR=/data HOST=0.0.0.0 PORT=4180 LEDGER_PATH=/data/usage.sqlite REPORT_PATH=/data/reports.sqlite
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/src ./src
COPY --from=build /app/server ./server
COPY package.json ./
USER node
EXPOSE 4180
CMD ["node","server/start.ts"]
