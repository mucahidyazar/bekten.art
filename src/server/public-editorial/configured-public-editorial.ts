import {projectQueries} from '@/db/queries'

import {createDatabasePublicEditorialReader} from './database-public-editorial-reader'

export const publicEditorialReader = createDatabasePublicEditorialReader(
  projectQueries as import('./database-public-editorial-reader').PublicEditorialDatabase,
)
