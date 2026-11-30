import 'server-only'

import {createDataAccess} from './repositories'

import {db} from './index'

export const projectQueries = createDataAccess(db)
