import 'dotenv/config'

import {fileURLToPath} from 'node:url'

import {readMigrationFiles} from 'drizzle-orm/migrator'
import postgres from 'postgres'

import {baselineMatches} from './baseline.mjs'

const folder = fileURLToPath(new URL('../../drizzle/', import.meta.url))
const migrations = readMigrationFiles({migrationsFolder: folder})
const baseline = migrations[0]
const url = process.env.MIGRATION_DATABASE_URL?.trim()

if (!url) throw new Error('MIGRATION_DATABASE_URL is required')

const client = postgres(url, {
  max: 1,
  connect_timeout: 5,
  connection: {
    application_name: 'bekten-schema-migrations',
    lock_timeout: 12_000,
    statement_timeout: 120_000,
  },
  onnotice: () => undefined,
})

try {
  await client.begin(async sql => {
    await sql`select pg_advisory_xact_lock(214838511)`
    const [state] = await sql`
      select to_regclass('drizzle.__drizzle_migrations') is not null as has_ledger,
             to_regclass('public._prisma_migrations') is not null as has_legacy_ledger,
             exists (
               select 1 from pg_tables where schemaname = 'public' and tablename <> '_prisma_migrations'
             ) as has_tables
    `
    let adoptBaseline = false

    if (!state.has_ledger && (state.has_tables || state.has_legacy_ledger)) {
      if (!state.has_legacy_ledger || !(await baselineMatches(sql))) {
        throw new Error('LEGACY_SCHEMA_MISMATCH')
      }
      adoptBaseline = true
    }

    await sql`create schema if not exists drizzle`
    await sql`
      create table if not exists drizzle.__drizzle_migrations (
        id serial primary key,
        hash text not null,
        created_at bigint
      )
    `
    // Check the full applied prefix so edited migration files fail closed.
    const applied = await sql`
      select hash, created_at from drizzle.__drizzle_migrations order by created_at, id
    `

    if (
      applied.some(
        (row, index) =>
          row.hash !== migrations[index]?.hash ||
          Number(row.created_at) !== migrations[index]?.folderMillis,
      ) ||
      (state.has_ledger && applied.length === 0 && state.has_tables)
    ) {
      throw new Error('MIGRATION_LEDGER_MISMATCH')
    }

    for (const migration of migrations.slice(applied.length)) {
      if (!(adoptBaseline && migration === baseline)) {
        for (const statement of migration.sql) {
          if (statement.trim()) await sql.unsafe(statement)
        }
      }
      await sql`
        insert into drizzle.__drizzle_migrations (hash, created_at)
        values (${migration.hash}, ${migration.folderMillis})
      `
    }
  })
  console.log('Bekten database migrations are current.')
} catch (error) {
  const code = error?.cause?.code ?? error?.code
  const reason = [
    'MIGRATION_LEDGER_MISMATCH',
    'LEGACY_SCHEMA_MISMATCH',
  ].includes(error?.message)
    ? error.message
    : /^[A-Z0-9_]{1,30}$/.test(code ?? '')
      ? code
      : 'MIGRATION_FAILED'

  console.error(`[db:migrate] ${reason}`)
  process.exitCode = 1
} finally {
  await client.end({timeout: 2})
}
