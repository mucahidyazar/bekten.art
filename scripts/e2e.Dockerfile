# Local Git hook only. No production settings are passed to the test container.
FROM node:24-bookworm-slim AS local-browser
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 PLAYWRIGHT_BROWSERS_PATH=/opt/playwright
RUN apt-get update \
  && apt-get install -y --no-install-recommends postgresql postgresql-client libpq-dev openssl \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable \
  && corepack prepare pnpm@11.21.0 --activate
COPY --chown=node:node package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY --chown=node:node scripts/seed-runtime/package.json ./scripts/seed-runtime/
RUN chown node:node /app
USER node
RUN pnpm install --frozen-lockfile
USER root
RUN /app/node_modules/.bin/playwright install --with-deps chromium
COPY --chown=node:node . .
USER node
ARG STAGED_TREE
RUN --network=none test -n "$STAGED_TREE" && sh scripts/check-browser.sh
