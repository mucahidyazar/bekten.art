import {eq, gte, inArray} from 'drizzle-orm'

import {db} from '@/db'
import {auditEvents, mediaObjects, outboxJobs} from '@/db/schema'

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000

export async function getStudioOperationalCounts(now = new Date()) {
  const auditWindowStart = new Date(now.getTime() - DAY_IN_MILLISECONDS)
  const [pendingDeliveries, failedDeliveries, problemMedia, recentAuditEvents] =
    await Promise.all([
      db().$count(outboxJobs, eq(outboxJobs.status, 'PENDING')),
      db().$count(outboxJobs, eq(outboxJobs.status, 'FAILED')),
      db().$count(
        mediaObjects,
        inArray(mediaObjects.status, ['FAILED', 'QUARANTINED']),
      ),
      db().$count(auditEvents, gte(auditEvents.createdAt, auditWindowStart)),
    ])

  return Object.freeze({
    failedDeliveries,
    pendingDeliveries,
    problemMedia,
    recentAuditEvents,
  })
}
