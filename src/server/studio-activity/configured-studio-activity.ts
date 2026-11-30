import {projectQueries} from '@/db/queries'

import {createDatabaseStudioActivityRepository} from './database-studio-activity-repository'
import {createStudioActivityService} from './studio-activity-service'

export const configuredStudioActivity = createStudioActivityService(
  createDatabaseStudioActivityRepository(projectQueries as never),
)
