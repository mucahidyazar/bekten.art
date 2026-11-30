import {eq} from 'drizzle-orm'

import {auth} from '@/auth'
import {db} from '@/db'
import {users} from '@/db/schema'

import {createStudioAccess} from './roles'

const configuredStudioAccess = createStudioAccess({
  async findUserById(userId: string) {
    const [user] = await db()
      .select({
        id: users.id,
        role: users.role,
        studioStatus: users.studioStatus,
      })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1)

    return user ?? null
  },
  getSession: auth,
})

export const requireStudioEditor = configuredStudioAccess.requireEditor
export const requireStudioOwner = configuredStudioAccess.requireOwner
