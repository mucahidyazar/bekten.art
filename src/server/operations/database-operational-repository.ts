import {projectQueries} from '@/db/queries'

import {
  createOperationalRepository,
  type OperationalDatabase,
} from './operational-repository'

export const operationalRepository = createOperationalRepository(
  projectQueries as unknown as OperationalDatabase,
)
