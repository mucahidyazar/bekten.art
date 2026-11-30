import {projectQueries} from '@/db/queries'
import {
  createRetentionService,
  type RetentionDatabase,
} from '@/server/operations/retention'

export function getConfiguredRetentionService() {
  return createRetentionService(projectQueries as unknown as RetentionDatabase)
}
