import {projectQueries} from '@/db/queries'
import {
  createContentService,
  createDatabaseContentRepository,
  type ContentDatabase,
} from '@/server/content'

export const contentRepository = createDatabaseContentRepository(
  projectQueries as unknown as ContentDatabase,
)

export const contentService = createContentService(contentRepository)
