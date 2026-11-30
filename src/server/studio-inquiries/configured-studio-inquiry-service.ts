import {randomUUID} from 'node:crypto'

import {projectQueries} from '@/db/queries'

import {
  createDatabaseStudioInquiryService,
  type StudioInquiryDatabase,
} from './database-studio-inquiry-service'

export const configuredStudioInquiryService =
  createDatabaseStudioInquiryService(
    projectQueries as unknown as StudioInquiryDatabase,
    {generateId: randomUUID},
  )
