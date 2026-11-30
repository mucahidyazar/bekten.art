import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

import {connectDatabase} from './db/connect.mjs'
import {executeVerifiedInstagramSeed} from './lib/verified-instagram-content.mjs'

function createDatabase(environment) {
  const connectionString = environment.DATABASE_URL?.trim()

  if (!connectionString || !/^postgres(?:ql)?:\/\//u.test(connectionString)) {
    throw new Error('VERIFIED_INSTAGRAM_DATABASE_CONFIGURATION_INVALID')
  }

  return connectDatabase(connectionString)
}

async function main(environment = process.env) {
  const database = createDatabase(environment)

  try {
    const result = await executeVerifiedInstagramSeed({database, environment})

    console.log(
      `Verified Instagram seed complete: ${result.created} created, ${result.existing} preserved, ${result.sources} verified sources, ${result.rejected} rejected.`,
    )
  } finally {
    await database.close()
  }
}

const invokedPath = process.argv[1]
  ? pathToFileURL(resolve(process.argv[1])).href
  : ''

if (import.meta.url === invokedPath) {
  main().catch(error => {
    const message =
      error instanceof Error &&
      /^VERIFIED_INSTAGRAM_[A-Z0-9_]+$/u.test(error.message)
        ? error.message
        : 'VERIFIED_INSTAGRAM_SEED_FAILED'

    console.error(message)
    process.exitCode = 1
  })
}
