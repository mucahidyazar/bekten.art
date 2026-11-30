import {lte, sql} from 'drizzle-orm'

import {db} from '@/db'
import {authRateLimits} from '@/db/schema'

import {createDatabaseRateLimitStore} from './database-rate-limit'
import {consumeRateLimit} from './rate-limit'
import {getRequiredAuthSecret} from './request-context'

const store = createDatabaseRateLimitStore({
  async consume({action, key, now, resetBefore}) {
    const reset = lte(authRateLimits.windowStart, resetBefore)
    const [row] = await db()
      .insert(authRateLimits)
      .values({
        action,
        key,
        attempts: 1,
        windowStart: now,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [authRateLimits.action, authRateLimits.key],
        set: {
          attempts: sql`case when ${reset} then 1 else ${authRateLimits.attempts} + 1 end`,
          windowStart: sql`case when ${reset} then ${authRateLimits.windowStart.mapToDriverValue(now)}::timestamp else ${authRateLimits.windowStart} end`,
          updatedAt: now,
        },
      })
      .returning({
        attempts: authRateLimits.attempts,
        window_start: authRateLimits.windowStart,
      })

    return row
  },
})

export function consumeConfiguredRateLimit(
  input: Readonly<{
    action: string
    identifier: string
    policy: Readonly<{limit: number; windowMs: number}>
  }>,
) {
  return consumeRateLimit({...input, secret: getRequiredAuthSecret()}, store)
}
