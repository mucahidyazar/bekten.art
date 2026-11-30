import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

import postgres from 'postgres'

const PRODUCTION_DATA_TABLES = Object.freeze([
  'users',
  'socials',
  'accounts',
  'sessions',
  'verification_tokens',
  'password_reset_tokens',
  'artworks',
  'collections',
  'exhibitions',
  'exhibition_artworks',
  'journal_entries',
  'pages',
  'news_articles',
  'press_items',
  'testimonials',
  'workshop_items',
  'memories',
  'artist_stats',
  'contact_info',
  'feedback',
  'newsletter_subscribers',
  'media_objects',
  'content_media_placements',
  'content_revisions',
  'inquiries',
  'inquiry_internal_notes',
  'audit_events',
  'outbox_jobs',
  'email_webhook_events',
  'auth_rate_limits',
  'ui_translation_overrides',
  'instagram_posts',
])

async function inventoryProductionData(environment = process.env) {
  if (!environment.DATABASE_URL) {
    throw new Error('DATABASE_URL is required')
  }

  const sql = postgres(environment.DATABASE_URL, {
    connect_timeout: 5,
    max: 1,
    connection: {statement_timeout: 10_000},
  })

  try {
    const existing = await sql`
      SELECT table_name
        FROM information_schema.tables
       WHERE table_schema = 'public'
         AND table_name = ANY(${sql.array(PRODUCTION_DATA_TABLES)}::text[])
    `
    const existingTables = new Set(existing.map(row => row.table_name))
    const counts = {}

    for (const table of PRODUCTION_DATA_TABLES) {
      if (!existingTables.has(table)) {
        counts[table] = null
        continue
      }

      const [result] =
        await sql`SELECT COUNT(*)::int AS count FROM ${sql.identifier('public', table)}`

      counts[table] = result.count
    }

    const media = existingTables.has('media_objects')
      ? await sql`
          SELECT provider,
                 COUNT(*)::int AS objects,
                 COALESCE(SUM(size_bytes), 0)::bigint::text AS bytes
            FROM media_objects
           GROUP BY provider
           ORDER BY provider
        `
      : []

    return Object.freeze({
      capturedAt: new Date().toISOString(),
      counts: Object.freeze({...counts}),
      media: Object.freeze(media.map(row => Object.freeze({...row}))),
    })
  } finally {
    await sql.end({timeout: 5})
  }
}

export {PRODUCTION_DATA_TABLES, inventoryProductionData}

const entryUrl = process.argv[1]
  ? pathToFileURL(resolve(process.argv[1])).href
  : ''

if (entryUrl === import.meta.url) {
  inventoryProductionData()
    .then(report => {
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
    })
    .catch(error => {
      process.stderr.write(
        `${error instanceof Error ? error.message : 'Production inventory failed'}\n`,
      )
      process.exitCode = 1
    })
}
