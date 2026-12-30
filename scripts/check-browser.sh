#!/bin/sh
set -eu
. ./scripts/test-database.sh

E2E_FIXTURES_CONFIRMATION=bekten-art-e2e-fixtures NODE_ENV=test pnpm db:seed:e2e
pnpm lint
pnpm build
PLAYWRIGHT_WEB_SERVER_COMMAND="node scripts/start-e2e-production.mjs" pnpm e2e
