#!/bin/sh
set -eu

export CI=true
export NEXT_TELEMETRY_DISABLED=1
export DATABASE_URL=postgresql://postgres@127.0.0.1:5432/bekten
export MIGRATION_DATABASE_URL=$DATABASE_URL
export NEXT_PUBLIC_APP_URL=https://bekten.art
export NEXT_PUBLIC_GOOGLE_ANALYTICS_ID=G-TEST0000
export NEXT_PUBLIC_GOOGLE_TAG_MANAGER_ID=GTM-TEST0000
export NEXTAUTH_SECRET=ci-only-nextauth-secret-00000000000000000000000000000000

pg_bin=$(pg_config --bindir)
database=$(mktemp -d)
cleanup() {
  "$pg_bin/pg_ctl" -D "$database" -m immediate -w stop >/dev/null 2>&1 || true
  rm -rf "$database"
}
trap cleanup EXIT
"$pg_bin/initdb" --auth=trust --encoding=UTF8 --locale=C.UTF-8 --username=postgres -D "$database" >/dev/null
"$pg_bin/pg_ctl" -D "$database" -l "$database/server.log" -o '-h 127.0.0.1 -k /tmp' -w start >/dev/null
"$pg_bin/createdb" -h 127.0.0.1 -U postgres bekten

pnpm db:migrate:deploy
E2E_FIXTURES_CONFIRMATION=bekten-art-e2e-fixtures NODE_ENV=test pnpm db:seed:e2e
pnpm lint
pnpm type-check
pnpm test:coverage
pnpm build

PLAYWRIGHT_WEB_SERVER_COMMAND="node scripts/start-e2e-production.mjs" pnpm e2e
