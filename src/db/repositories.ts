import {and, desc, eq, exists, getTableColumns, sql} from 'drizzle-orm'

import * as tables from './schema/index.ts'
import {
  orderColumns,
  selectedColumns,
  tableQueries,
  whereColumns,
} from './table-queries.ts'

import type {Conditions, Connection, ReadOptions} from './table-queries.ts'

type AuditRead = Omit<ReadOptions, 'select'> & {
  select?: ReadOptions['select'] & {actorUser?: unknown}
}
type ImageRead = Omit<ReadOptions, 'select'> & {
  include?: {media_object?: boolean | {select?: ReadOptions['select']}}
  select?: Record<string, boolean | {select: ReadOptions['select']}>
}

export function createDataAccess(connect: () => Connection) {
  return {
    ...createRepositoryQueries(connect),
    transaction<Result>(
      action: (
        transaction: ReturnType<typeof createRepositoryQueries>,
      ) => Promise<Result>,
      options?: {isolationLevel: 'Serializable'},
    ) {
      return connect().transaction(
        transaction => action(createRepositoryQueries(() => transaction)),
        options ? {isolationLevel: 'serializable'} : undefined,
      )
    },
  }
}

export function createRepositoryQueries(connect: () => Connection) {
  const bindTable = <Table extends Parameters<typeof tableQueries>[1]>(
    table: Table,
  ) => tableQueries(connect, table)
  const auditEvents = bindTable(tables.auditEvents)
  const inquiries = bindTable(tables.inquiries)
  const instagramPosts = bindTable(tables.instagramPosts)
  const mediaObjects = bindTable(tables.mediaObjects)

  function auditFilter(where: Conditions = {}) {
    const {actorUser, ...eventFilter} = where
    const event = whereColumns(getTableColumns(tables.auditEvents), eventFilter)

    if (!actorUser) return event

    return and(
      event,
      exists(
        connect()
          .select({id: tables.users.id})
          .from(tables.users)
          .where(
            and(
              eq(tables.users.id, tables.auditEvents.actorUserId),
              whereColumns(
                getTableColumns(tables.users),
                actorUser as Conditions,
              ),
            ),
          ),
      ),
    )
  }

  async function auditList(options: AuditRead = {}) {
    const columns = getTableColumns(tables.auditEvents)
    const selection = Object.fromEntries(
      Object.entries(options.select ?? {}).filter(
        (entry): entry is [string, boolean] => typeof entry[1] === 'boolean',
      ),
    )
    const query = connect()
      .select({
        ...selectedColumns(columns, options.select ? selection : undefined),
        actorUser: {email: tables.users.email, name: tables.users.name},
      })
      .from(tables.auditEvents)
      .leftJoin(
        tables.users,
        eq(tables.auditEvents.actorUserId, tables.users.id),
      )
      .where(auditFilter(options.where))
      .$dynamic()

    if (options.orderBy)
      query.orderBy(...orderColumns(columns, options.orderBy))
    if (options.take !== undefined) query.limit(options.take)
    if (options.skip !== undefined) query.offset(options.skip)

    return (await query) as ((typeof tables.auditEvents)['$inferSelect'] & {
      actorUser: {email: string | null; name: string | null} | null
    })[]
  }

  type InstagramRow = (typeof tables.instagramPosts)['$inferSelect'] & {
    media_object?: (typeof tables.mediaObjects)['$inferSelect'] | null
  }
  type MediaRow = (typeof tables.mediaObjects)['$inferSelect'] & {
    _count?: {contentPlacements: number}
  }

  async function instagramList(
    options: ImageRead = {},
  ): Promise<InstagramRow[]> {
    const {media_object: nested, ...selection} = options.select ?? {}
    const relation = options.include?.media_object ?? nested
    const select = options.select
      ? (selection as ReadOptions['select'])
      : undefined

    if (!relation) return instagramPosts.findMany({...options, select})

    const posts = getTableColumns(tables.instagramPosts)
    const image = getTableColumns(tables.mediaObjects)
    const query = connect()
      .select({
        ...selectedColumns(posts, select),
        media_object: selectedColumns(
          image,
          typeof relation === 'object' ? relation.select : undefined,
        ),
      })
      .from(tables.instagramPosts)
      .leftJoin(
        tables.mediaObjects,
        eq(tables.instagramPosts.media_object_id, tables.mediaObjects.id),
      )
      .where(whereColumns(posts, options.where))
      .$dynamic()

    if (options.orderBy) query.orderBy(...orderColumns(posts, options.orderBy))
    if (options.take !== undefined) query.limit(options.take)

    return (await query) as InstagramRow[]
  }

  return {
    account: bindTable(tables.accounts),
    artistStat: bindTable(tables.artistStats),
    artwork: bindTable(tables.artworks),
    auditEvent: {
      ...auditEvents,
      findMany: auditList,
      count: ({where}: {where?: Conditions} = {}) =>
        connect().$count(tables.auditEvents, auditFilter(where)),
    },
    collection: bindTable(tables.collections),
    contactInfo: bindTable(tables.contactInfo),
    contentMediaPlacement: bindTable(tables.contentMediaPlacements),
    contentRevision: bindTable(tables.contentRevisions),
    emailWebhookEvent: bindTable(tables.emailWebhookEvents),
    exhibition: bindTable(tables.exhibitions),
    exhibitionArtwork: bindTable(tables.exhibitionArtworks),
    feedback: bindTable(tables.feedback),
    instagramPost: {
      ...instagramPosts,
      findMany: instagramList,
      async findUnique(options: ImageRead) {
        const [post] = await instagramList({...options, take: 1})

        return post ?? null
      },
    },
    inquiry: {
      ...inquiries,
      async findUnique(
        options: ReadOptions & {include?: {internalNotes?: unknown}},
      ) {
        if (!options.include?.internalNotes)
          return inquiries.findUnique(options)
        const row = await connect().query.inquiries.findFirst({
          where: whereColumns(getTableColumns(tables.inquiries), options.where),
          with: {
            inquiryInternalNotes: {
              with: {user: {columns: {email: true, name: true}}},
              orderBy: desc(tables.inquiryInternalNotes.createdAt),
              limit: 100,
            },
          },
        })

        if (!row) return null
        const {inquiryInternalNotes, ...record} = row

        return {
          ...record,
          internalNotes: inquiryInternalNotes.map(({user, ...note}) => ({
            ...note,
            authorUser: user,
          })),
        }
      },
    },
    inquiryInternalNote: bindTable(tables.inquiryInternalNotes),
    journalEntry: bindTable(tables.journalEntries),
    mediaFolder: bindTable(tables.mediaFolders),
    mediaObject: {
      ...mediaObjects,
      async findUnique(
        options: ReadOptions & {include?: {_count?: unknown}},
      ): Promise<MediaRow | null> {
        if (!options.include?._count) return mediaObjects.findUnique(options)
        const [row] = await connect()
          .select({
            ...getTableColumns(tables.mediaObjects),
            placements: connect().$count(
              tables.contentMediaPlacements,
              eq(
                tables.contentMediaPlacements.mediaObjectId,
                tables.mediaObjects.id,
              ),
            ),
          })
          .from(tables.mediaObjects)
          .where(
            whereColumns(getTableColumns(tables.mediaObjects), options.where),
          )
          .limit(1)

        if (!row) return null
        const {placements, ...media} = row

        return {...media, _count: {contentPlacements: placements}}
      },
    },
    memory: bindTable(tables.memories),
    newsArticle: bindTable(tables.newsArticles),
    newsletterSubscriber: bindTable(tables.newsletterSubscribers),
    outboxJob: bindTable(tables.outboxJobs),
    page: bindTable(tables.pages),
    pressItem: bindTable(tables.pressItems),
    rateLimitBucket: bindTable(tables.authRateLimits),
    session: bindTable(tables.sessions),
    siteLocale: bindTable(tables.siteLocales),
    social: bindTable(tables.socials),
    testimonial: bindTable(tables.testimonials),
    uiTranslationOverride: bindTable(tables.uiTranslationOverrides),
    user: bindTable(tables.users),
    verificationToken: bindTable(tables.verificationTokens),
    workshopItem: bindTable(tables.workshopItems),
    async queryRows<Result>(
      strings: TemplateStringsArray,
      ...values: readonly unknown[]
    ): Promise<Result> {
      const params = values.map(value => {
        if (value instanceof Date) return sql.param(value.toISOString())
        if (Array.isArray(value))
          return sql`array[${sql.join(
            value.map(item => sql.param(item)),
            sql`, `,
          )}]`

        return sql.param(value)
      })

      return (await connect().execute(
        sql(strings, ...params),
      )) as unknown as Result
    },
  }
}
