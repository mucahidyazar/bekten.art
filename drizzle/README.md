# Bekten database migrations

`pnpm db:generate` generates SQL from `src/db/schema/index.ts`. Review each
migration before running `pnpm db:migrate:deploy` with `MIGRATION_DATABASE_URL`.

The first migration is a schema-only baseline with the four stock locales. The
migration command adopts the baseline in place after verifying an existing
installation. The historical migration ledger remains available for rollback.

Drizzle Kit cannot represent the immutable-row triggers or the media folder
index's `NULLS NOT DISTINCT` behavior in the table definitions. The baseline
SQL preserves both. Check both when reviewing migrations that touch the affected
tables or indexes.
