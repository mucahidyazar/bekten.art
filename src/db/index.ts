import 'server-only'

import {createDatabase} from './client'
import * as schema from './schema'

const processState = globalThis as typeof globalThis & {
  bektenDatabase?: ReturnType<typeof createDatabase> & {schema: typeof schema}
}

/** Connect only when a server operation needs the database. */
export function db() {
  const cached = processState.bektenDatabase

  if (cached?.schema === schema) return cached.db

  const url = process.env.DATABASE_URL?.trim()

  if (!url) throw new Error('DATABASE_URL is required')

  if (cached) void cached.client.end({timeout: 2}).catch(() => undefined)
  const next = createDatabase(url)

  processState.bektenDatabase = {...next, schema}

  return next.db
}
