import {drizzle} from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

import * as schema from './schema/index.ts'
import * as relations from './schema/relations.ts'

export type Database = ReturnType<typeof createDatabase>['db']

export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export function createDatabase(url: string) {
  const client = postgres(url, {
    max: 5,
    connect_timeout: 5,
    idle_timeout: 30,
    onnotice: () => undefined,
    connection: {application_name: 'bekten-art', statement_timeout: 15_000},
  })

  return {
    client,
    db: drizzle(client, {
      casing: 'snake_case',
      schema: {...schema, ...relations},
    }),
  }
}
