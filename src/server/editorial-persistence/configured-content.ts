import {projectQueries} from '@/db/queries'

import {createDatabaseEditorialContentRepository} from './database-content-repository'
import {editorialEntityCodecs} from './editorial-entity-codecs'

import type {EditorialContentDatabase} from './database-content-repository'

export const editorialContentRepository =
  createDatabaseEditorialContentRepository(
    projectQueries as unknown as EditorialContentDatabase,
    editorialEntityCodecs,
  )
