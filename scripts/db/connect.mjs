import {createDatabase} from '../../src/db/client.ts'
import {createDataAccess} from '../../src/db/repositories.ts'

export function connectDatabase(url) {
  const {client, db} = createDatabase(url)

  return {
    ...createDataAccess(() => db),
    close: () => client.end({timeout: 5}),
  }
}
