/* eslint-disable sort-exports/sort-exports -- Keep dependent schema declarations grouped. */

import {randomUUID} from 'node:crypto'

import {sql} from 'drizzle-orm'
import {
  pgTable,
  uniqueIndex,
  index,
  foreignKey,
  text,
  uuid,
  integer,
  timestamp,
  check,
  varchar,
  date,
  boolean,
  jsonb,
  char,
  primaryKey,
  pgEnum,
} from 'drizzle-orm/pg-core'

export const availabilityStatus = pgEnum('AvailabilityStatus', [
  'AVAILABLE',
  'ON_REQUEST',
  'RESERVED',
  'NOT_AVAILABLE',
])
export const contentRevisionOperation = pgEnum('ContentRevisionOperation', [
  'PUBLISH',
  'RESTORE',
])
export const contentStatus = pgEnum('ContentStatus', [
  'DRAFT',
  'PUBLISHED',
  'ARCHIVED',
])
export const editorialEntityType = pgEnum('EditorialEntityType', [
  'ARTWORK',
  'COLLECTION',
  'EXHIBITION',
  'JOURNAL_ENTRY',
  'PAGE',
  'PRESS_ENTRY',
])
export const feedbackStatus = pgEnum('FeedbackStatus', [
  'NEW',
  'IN_REVIEW',
  'RESOLVED',
  'SPAM',
])
export const inquiryStatus = pgEnum('InquiryStatus', [
  'NEW',
  'IN_REVIEW',
  'RESPONDED',
  'CLOSED',
  'ARCHIVED',
])
export const inquiryType = pgEnum('InquiryType', [
  'AVAILABILITY',
  'COMMISSION',
  'PRIVATE_VIEWING',
  'COLLECTOR',
  'GENERAL',
])
export const mediaPlacementCrop = pgEnum('MediaPlacementCrop', [
  'ORIGINAL',
  'LANDSCAPE',
  'PORTRAIT',
  'SQUARE',
])
export const mediaPlacementRole = pgEnum('MediaPlacementRole', [
  'HERO',
  'THUMBNAIL',
  'GALLERY',
  'INLINE',
  'SEO',
])
export const mediaStatus = pgEnum('MediaStatus', [
  'UPLOADING',
  'READY',
  'FAILED',
  'QUARANTINED',
])
export const mediaVisibility = pgEnum('MediaVisibility', ['PRIVATE', 'PUBLIC'])
export const newsCategory = pgEnum('NewsCategory', [
  'NEWS',
  'FEATURE',
  'INTERVIEW',
  'EXHIBITION',
  'BIOGRAPHY',
])
export const newsletterStatus = pgEnum('NewsletterStatus', [
  'PENDING',
  'ACTIVE',
  'UNSUBSCRIBED',
  'BOUNCED',
])
export const outboxStatus = pgEnum('OutboxStatus', [
  'PENDING',
  'PROCESSING',
  'COMPLETED',
  'FAILED',
])
export const pressCategory = pgEnum('PressCategory', [
  'INTERVIEW',
  'REVIEW',
  'FEATURE',
  'NEWS',
])
export const siteLocaleStatus = pgEnum('SiteLocaleStatus', [
  'DRAFT',
  'ACTIVE',
  'DISABLED',
])
export const studioAccountStatus = pgEnum('StudioAccountStatus', [
  'INVITED',
  'ACTIVE',
  'SUSPENDED',
])
export const testimonialCategory = pgEnum('TestimonialCategory', [
  'ARTIST',
  'BUSINESSPERSON',
  'POLITICIAN',
  'COLLECTOR',
  'CRITIC',
  'JOURNALIST',
  'CURATOR',
])
export const textDirection = pgEnum('TextDirection', ['LTR', 'RTL'])
export const userRole = pgEnum('UserRole', [
  'USER',
  'ARTIST',
  'ADMIN',
  'EDITOR',
  'OWNER',
])

export const accounts = pgTable(
  'accounts',
  {
    id: text().primaryKey().notNull().$defaultFn(randomUUID),
    userId: uuid('userId').notNull(),
    type: text().notNull(),
    provider: text().notNull(),
    providerAccountId: text('providerAccountId').notNull(),
    refresh_token: text('refresh_token'),
    access_token: text('access_token'),
    expires_at: integer('expires_at'),
    token_type: text('token_type'),
    scope: text(),
    id_token: text('id_token'),
    session_state: text('session_state'),
    created_at: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updated_at: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    uniqueIndex('accounts_provider_providerAccountId_key').using(
      'btree',
      table.provider,
      table.providerAccountId,
    ),
    index('accounts_userId_idx').using('btree', table.userId),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'accounts_userId_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
  ],
)

export const sessions = pgTable(
  'sessions',
  {
    id: text().primaryKey().notNull().$defaultFn(randomUUID),
    sessionToken: text('sessionToken').notNull(),
    userId: uuid('userId').notNull(),
    expires: timestamp({precision: 3, mode: 'date'}).notNull(),
    created_at: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updated_at: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    uniqueIndex('sessions_sessionToken_key').using('btree', table.sessionToken),
    index('sessions_userId_idx').using('btree', table.userId),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'sessions_userId_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
  ],
)

export const verificationTokens = pgTable(
  'verification_tokens',
  {
    identifier: text().notNull(),
    token: text().notNull(),
    expires: timestamp({precision: 3, mode: 'date'}).notNull(),
  },
  table => [
    uniqueIndex('verification_tokens_identifier_token_key').using(
      'btree',
      table.identifier,
      table.token,
    ),
    uniqueIndex('verification_tokens_token_key').using('btree', table.token),
  ],
)

export const socials = pgTable(
  'socials',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    user_id: uuid('user_id').notNull(),
    platform: text().notNull(),
    url: text().notNull(),
    created_at: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updated_at: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    index('socials_user_id_idx').using('btree', table.user_id),
    foreignKey({
      columns: [table.user_id],
      foreignColumns: [users.id],
      name: 'socials_user_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
  ],
)

export const users = pgTable(
  'users',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    name: text(),
    email: text(),
    emailVerified: timestamp('email_verified', {precision: 3, mode: 'date'}),
    image: text(),
    role: userRole().default('USER').notNull(),
    phone: text(),
    address: text(),
    bio: text(),
    website: text(),
    twitter: text(),
    instagram: text(),
    linkedin: text(),
    github: text(),
    working_hours: text('working_hours'),
    map_embed_url: text('map_embed_url'),
    years_experience: integer('years_experience').default(0).notNull(),
    artworks_count: integer('artworks_count').default(0).notNull(),
    exhibitions_count: integer('exhibitions_count').default(0).notNull(),
    last_sign_in_at: timestamp('last_sign_in_at', {precision: 3, mode: 'date'}),
    created_at: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updated_at: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
    sessionVersion: integer('session_version').default(0).notNull(),
    studioStatus: studioAccountStatus('studio_status')
      .default('ACTIVE')
      .notNull(),
    invitedAt: timestamp('invited_at', {precision: 3, mode: 'date'}),
    acceptedAt: timestamp('accepted_at', {precision: 3, mode: 'date'}),
    suspendedAt: timestamp('suspended_at', {precision: 3, mode: 'date'}),
    invitedByUserId: uuid('invited_by_user_id'),
  },
  table => [
    uniqueIndex('users_email_key').using('btree', table.email),
    index('users_invited_by_user_id_idx').using('btree', table.invitedByUserId),
    index('users_studio_status_role_idx').using(
      'btree',
      table.studioStatus,
      table.role,
    ),
    foreignKey({
      columns: [table.invitedByUserId],
      foreignColumns: [table.id],
      name: 'users_invited_by_user_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
  ],
)

export const testimonials = pgTable(
  'testimonials',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    locale: varchar({length: 15}).notNull(),
    name: varchar({length: 120}).notNull(),
    title: varchar({length: 180}).notNull(),
    company: varchar({length: 150}),
    location: varchar({length: 150}),
    quote: text().notNull(),
    avatarUrl: text('avatar_url'),
    avatarAlt: varchar('avatar_alt', {length: 300}),
    objectKey: varchar('object_key', {length: 1024}),
    category: testimonialCategory().notNull(),
    sourceUrl: text('source_url'),
    displayOrder: integer('display_order').default(0).notNull(),
    status: contentStatus().default('DRAFT').notNull(),
    publishedAt: timestamp('published_at', {precision: 3, mode: 'date'}),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    index('testimonials_locale_status_display_order_idx').using(
      'btree',
      table.locale,
      table.status,
      table.displayOrder,
    ),
    index('testimonials_status_published_at_idx').using(
      'btree',
      table.status,
      table.publishedAt,
    ),
    check('testimonials_display_order_check', sql`display_order >= 0`),
    check(
      'testimonials_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
    check(
      'testimonials_publication_check',
      sql`(status <> 'PUBLISHED'::"ContentStatus") OR (published_at IS NOT NULL)`,
    ),
  ],
)

export const memories = pgTable(
  'memories',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    locale: varchar({length: 15}).notNull(),
    slug: varchar({length: 160}).notNull(),
    title: varchar({length: 160}).notNull(),
    description: text().notNull(),
    imageUrl: text('image_url').notNull(),
    imageAlt: varchar('image_alt', {length: 300}).notNull(),
    objectKey: varchar('object_key', {length: 1024}),
    capturedAt: date('captured_at', {mode: 'date'}),
    displayOrder: integer('display_order').default(0).notNull(),
    status: contentStatus().default('DRAFT').notNull(),
    publishedAt: timestamp('published_at', {precision: 3, mode: 'date'}),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    uniqueIndex('memories_locale_slug_key').using(
      'btree',
      table.locale,
      table.slug,
    ),
    index('memories_locale_status_display_order_idx').using(
      'btree',
      table.locale,
      table.status,
      table.displayOrder,
    ),
    index('memories_status_published_at_idx').using(
      'btree',
      table.status,
      table.publishedAt,
    ),
    check('memories_display_order_check', sql`display_order >= 0`),
    check(
      'memories_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
    check(
      'memories_publication_check',
      sql`(status <> 'PUBLISHED'::"ContentStatus") OR (published_at IS NOT NULL)`,
    ),
  ],
)

export const newsArticles = pgTable(
  'news_articles',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    locale: varchar({length: 15}).notNull(),
    slug: varchar({length: 160}).notNull(),
    title: varchar({length: 200}).notNull(),
    subtitle: varchar({length: 300}),
    excerpt: text().notNull(),
    body: text().notNull(),
    imageUrl: text('image_url'),
    imageAlt: varchar('image_alt', {length: 300}),
    objectKey: varchar('object_key', {length: 1024}),
    eventAt: timestamp('event_at', {precision: 3, mode: 'date'}),
    location: varchar({length: 200}),
    address: varchar({length: 300}),
    note: varchar({length: 500}),
    sourceUrl: text('source_url'),
    category: newsCategory().default('NEWS').notNull(),
    displayOrder: integer('display_order').default(0).notNull(),
    status: contentStatus().default('DRAFT').notNull(),
    publishedAt: timestamp('published_at', {precision: 3, mode: 'date'}),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    index('news_articles_event_at_idx').using('btree', table.eventAt),
    uniqueIndex('news_articles_locale_slug_key').using(
      'btree',
      table.locale,
      table.slug,
    ),
    index('news_articles_locale_status_display_order_idx').using(
      'btree',
      table.locale,
      table.status,
      table.displayOrder,
    ),
    index('news_articles_status_published_at_idx').using(
      'btree',
      table.status,
      table.publishedAt,
    ),
    check('news_articles_display_order_check', sql`display_order >= 0`),
    check(
      'news_articles_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
    check(
      'news_articles_publication_check',
      sql`(status <> 'PUBLISHED'::"ContentStatus") OR (published_at IS NOT NULL)`,
    ),
  ],
)

export const workshopItems = pgTable(
  'workshop_items',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    locale: varchar({length: 15}).notNull(),
    slug: varchar({length: 160}).notNull(),
    title: varchar({length: 200}).notNull(),
    description: text().notNull(),
    imageUrl: text('image_url'),
    imageAlt: varchar('image_alt', {length: 300}),
    objectKey: varchar('object_key', {length: 1024}),
    startsAt: timestamp('starts_at', {precision: 3, mode: 'date'}),
    endsAt: timestamp('ends_at', {precision: 3, mode: 'date'}),
    location: varchar({length: 200}),
    registrationUrl: text('registration_url'),
    displayOrder: integer('display_order').default(0).notNull(),
    status: contentStatus().default('DRAFT').notNull(),
    publishedAt: timestamp('published_at', {precision: 3, mode: 'date'}),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    uniqueIndex('workshop_items_locale_slug_key').using(
      'btree',
      table.locale,
      table.slug,
    ),
    index('workshop_items_locale_status_display_order_idx').using(
      'btree',
      table.locale,
      table.status,
      table.displayOrder,
    ),
    index('workshop_items_status_published_at_idx').using(
      'btree',
      table.status,
      table.publishedAt,
    ),
    check(
      'workshop_items_dates_check',
      sql`(starts_at IS NULL) OR (ends_at IS NULL) OR (ends_at > starts_at)`,
    ),
    check('workshop_items_display_order_check', sql`display_order >= 0`),
    check(
      'workshop_items_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
    check(
      'workshop_items_publication_check',
      sql`(status <> 'PUBLISHED'::"ContentStatus") OR (published_at IS NOT NULL)`,
    ),
  ],
)

export const artistStats = pgTable(
  'artist_stats',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    locale: varchar({length: 15}).notNull(),
    value: varchar({length: 40}).notNull(),
    label: varchar({length: 100}).notNull(),
    description: varchar({length: 500}).notNull(),
    displayOrder: integer('display_order').default(0).notNull(),
    status: contentStatus().default('DRAFT').notNull(),
    publishedAt: timestamp('published_at', {precision: 3, mode: 'date'}),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    index('artist_stats_locale_status_display_order_idx').using(
      'btree',
      table.locale,
      table.status,
      table.displayOrder,
    ),
    index('artist_stats_status_published_at_idx').using(
      'btree',
      table.status,
      table.publishedAt,
    ),
    check('artist_stats_display_order_check', sql`display_order >= 0`),
    check(
      'artist_stats_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
    check(
      'artist_stats_publication_check',
      sql`(status <> 'PUBLISHED'::"ContentStatus") OR (published_at IS NOT NULL)`,
    ),
  ],
)

export const instagramPosts = pgTable(
  'instagram_posts',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    instagram_media_id: text('instagram_media_id').notNull(),
    shortcode: text().notNull(),
    username: text().notNull(),
    owner_username: text('owner_username'),
    caption: text(),
    media_type: text('media_type').notNull(),
    source_permalink: text('source_permalink').notNull(),
    source_display_url: text('source_display_url').notNull(),
    thumbnail_url: text('thumbnail_url'),
    alt_text: text('alt_text'),
    posted_at: timestamp('posted_at', {precision: 3, mode: 'date'}),
    display_order: integer('display_order').default(0).notNull(),
    is_active: boolean('is_active').default(true).notNull(),
    is_pinned: boolean('is_pinned').default(false).notNull(),
    raw_payload: jsonb('raw_payload').notNull(),
    synced_at: timestamp('synced_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    created_at: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updated_at: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
    media_object_id: uuid('media_object_id'),
  },
  table => [
    uniqueIndex('instagram_posts_instagram_media_id_key').using(
      'btree',
      table.instagram_media_id,
    ),
    index('instagram_posts_is_active_display_order_idx').using(
      'btree',
      table.is_active,
      table.display_order,
    ),
    uniqueIndex('instagram_posts_media_object_id_key').using(
      'btree',
      table.media_object_id,
    ),
    uniqueIndex('instagram_posts_shortcode_key').using(
      'btree',
      table.shortcode,
    ),
    index('instagram_posts_username_is_active_posted_at_idx').using(
      'btree',
      table.username,
      table.is_active,
      table.posted_at,
    ),
    foreignKey({
      columns: [table.media_object_id],
      foreignColumns: [mediaObjects.id],
      name: 'instagram_posts_media_object_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
  ],
)

export const auditEvents = pgTable(
  'audit_events',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    actorUserId: uuid('actor_user_id'),
    action: varchar({length: 120}).notNull(),
    entityType: varchar('entity_type', {length: 120}).notNull(),
    entityId: varchar('entity_id', {length: 160}),
    requestId: varchar('request_id', {length: 160}),
    ipHash: varchar('ip_hash', {length: 128}),
    userAgent: varchar('user_agent', {length: 1000}),
    metadata: jsonb().default({}).notNull(),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  table => [
    index('audit_events_action_created_at_idx').using(
      'btree',
      table.action,
      table.createdAt,
    ),
    index('audit_events_actor_user_id_created_at_idx').using(
      'btree',
      table.actorUserId,
      table.createdAt,
    ),
    index('audit_events_entity_type_entity_id_created_at_idx').using(
      'btree',
      table.entityType,
      table.entityId,
      table.createdAt,
    ),
    foreignKey({
      columns: [table.actorUserId],
      foreignColumns: [users.id],
      name: 'audit_events_actor_user_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
  ],
)

export const newsletterSubscribers = pgTable(
  'newsletter_subscribers',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    email: varchar({length: 320}).notNull(),
    locale: varchar({length: 15}).notNull(),
    source: varchar({length: 80}).notNull(),
    status: newsletterStatus().default('PENDING').notNull(),
    consentedAt: timestamp('consented_at', {
      precision: 3,
      mode: 'date',
    }).notNull(),
    confirmedAt: timestamp('confirmed_at', {precision: 3, mode: 'date'}),
    unsubscribedAt: timestamp('unsubscribed_at', {precision: 3, mode: 'date'}),
    confirmationTokenHash: varchar('confirmation_token_hash', {length: 128}),
    unsubscribeTokenHash: varchar('unsubscribe_token_hash', {length: 128}),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    uniqueIndex('newsletter_subscribers_confirmation_token_hash_key').using(
      'btree',
      table.confirmationTokenHash,
    ),
    uniqueIndex('newsletter_subscribers_email_key').using('btree', table.email),
    index('newsletter_subscribers_status_created_at_idx').using(
      'btree',
      table.status,
      table.createdAt,
    ),
    uniqueIndex('newsletter_subscribers_unsubscribe_token_hash_key').using(
      'btree',
      table.unsubscribeTokenHash,
    ),
    check(
      'newsletter_subscribers_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
  ],
)

export const outboxJobs = pgTable(
  'outbox_jobs',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    type: varchar({length: 120}).notNull(),
    payload: jsonb().notNull(),
    idempotencyKey: varchar('idempotency_key', {length: 200}).notNull(),
    status: outboxStatus().default('PENDING').notNull(),
    attempts: integer().default(0).notNull(),
    maxAttempts: integer('max_attempts').default(10).notNull(),
    availableAt: timestamp('available_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    lockedAt: timestamp('locked_at', {precision: 3, mode: 'date'}),
    lockedBy: varchar('locked_by', {length: 160}),
    lastError: text('last_error'),
    completedAt: timestamp('completed_at', {precision: 3, mode: 'date'}),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    uniqueIndex('outbox_jobs_idempotency_key_key').using(
      'btree',
      table.idempotencyKey,
    ),
    index('outbox_jobs_locked_at_idx').using('btree', table.lockedAt),
    index('outbox_jobs_status_available_at_idx').using(
      'btree',
      table.status,
      table.availableAt,
    ),
    check(
      'outbox_jobs_attempts_check',
      sql`(attempts >= 0) AND (max_attempts > 0) AND (attempts <= max_attempts)`,
    ),
  ],
)

export const contactInfo = pgTable(
  'contact_info',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    locale: varchar({length: 15}).notNull(),
    email: varchar({length: 320}).notNull(),
    phone: varchar({length: 40}).notNull(),
    address: varchar({length: 500}).notNull(),
    workingHours: varchar('working_hours', {length: 300}),
    mapEmbedUrl: text('map_embed_url'),
    instagramUrl: text('instagram_url'),
    isPrimary: boolean('is_primary').default(false).notNull(),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    index('contact_info_is_primary_idx').using('btree', table.isPrimary),
    uniqueIndex('contact_info_locale_key').using('btree', table.locale),
    check(
      'contact_info_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
  ],
)

export const mediaObjects = pgTable(
  'media_objects',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    provider: varchar({length: 32}).default('garage').notNull(),
    objectKey: varchar('object_key', {length: 1024}).notNull(),
    filename: varchar({length: 255}).notNull(),
    originalFilename: varchar('original_filename', {length: 255}).notNull(),
    mimeType: varchar('mime_type', {length: 127}).notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    checksumSha256: char('checksum_sha256', {length: 64}).notNull(),
    width: integer(),
    height: integer(),
    visibility: mediaVisibility().default('PRIVATE').notNull(),
    status: mediaStatus().default('UPLOADING').notNull(),
    uploadedByUserId: uuid('uploaded_by_user_id'),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
    folderId: uuid('folder_id'),
    displayName: varchar('display_name', {length: 255}).notNull(),
    version: integer().default(1).notNull(),
  },
  table => [
    index('media_objects_checksum_sha256_idx').using(
      'btree',
      table.checksumSha256,
    ),
    index('media_objects_folder_id_created_at_idx').using(
      'btree',
      table.folderId,
      table.createdAt,
    ),
    uniqueIndex('media_objects_object_key_key').using('btree', table.objectKey),
    index('media_objects_status_created_at_idx').using(
      'btree',
      table.status,
      table.createdAt,
    ),
    index('media_objects_visibility_status_idx').using(
      'btree',
      table.visibility,
      table.status,
    ),
    foreignKey({
      columns: [table.folderId],
      foreignColumns: [mediaFolders.id],
      name: 'media_objects_folder_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('restrict'),
    foreignKey({
      columns: [table.uploadedByUserId],
      foreignColumns: [users.id],
      name: 'media_objects_uploaded_by_user_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    check(
      'media_objects_checksum_check',
      sql`checksum_sha256 ~ '^[a-f0-9]{64}$'::text`,
    ),
    check(
      'media_objects_dimensions_check',
      sql`((width IS NULL) OR (width > 0)) AND ((height IS NULL) OR (height > 0))`,
    ),
    check(
      'media_objects_provider_check',
      sql`(provider)::text = 'garage'::text`,
    ),
    check('media_objects_size_check', sql`size_bytes >= 0`),
  ],
)

export const emailWebhookEvents = pgTable(
  'email_webhook_events',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    provider: varchar({length: 40}).notNull(),
    externalId: varchar('external_id', {length: 200}).notNull(),
    eventType: varchar('event_type', {length: 120}).notNull(),
    providerMessageId: varchar('provider_message_id', {length: 160}).notNull(),
    occurredAt: timestamp('occurred_at', {
      precision: 3,
      mode: 'date',
    }).notNull(),
    processedAt: timestamp('processed_at', {
      precision: 3,
      mode: 'date',
    }).notNull(),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  table => [
    index('email_webhook_events_event_type_occurred_at_idx').using(
      'btree',
      table.eventType,
      table.occurredAt,
    ),
    uniqueIndex('email_webhook_events_provider_external_id_key').using(
      'btree',
      table.provider,
      table.externalId,
    ),
    index('email_webhook_events_provider_message_id_idx').using(
      'btree',
      table.providerMessageId,
    ),
  ],
)

export const feedback = pgTable(
  'feedback',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    name: varchar({length: 120}).notNull(),
    email: varchar({length: 320}).notNull(),
    subject: varchar({length: 200}).notNull(),
    message: text().notNull(),
    locale: varchar({length: 15}).notNull(),
    rating: integer(),
    source: varchar({length: 80}).default('contact-form').notNull(),
    status: feedbackStatus().default('NEW').notNull(),
    privacyAcceptedAt: timestamp('privacy_accepted_at', {
      precision: 3,
      mode: 'date',
    }).notNull(),
    purgeAfter: timestamp('purge_after', {precision: 3, mode: 'date'}),
    resolvedAt: timestamp('resolved_at', {precision: 3, mode: 'date'}),
    resolvedByUserId: uuid('resolved_by_user_id'),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    index('feedback_email_created_at_idx').using(
      'btree',
      table.email,
      table.createdAt,
    ),
    index('feedback_purge_after_idx').using('btree', table.purgeAfter),
    index('feedback_status_created_at_idx').using(
      'btree',
      table.status,
      table.createdAt,
    ),
    foreignKey({
      columns: [table.resolvedByUserId],
      foreignColumns: [users.id],
      name: 'feedback_resolved_by_user_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    check(
      'feedback_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
    check(
      'feedback_rating_check',
      sql`(rating IS NULL) OR ((rating >= 1) AND (rating <= 5))`,
    ),
    check(
      'feedback_resolution_check',
      sql`((status = 'RESOLVED'::"FeedbackStatus") AND (resolved_at IS NOT NULL)) OR (status <> 'RESOLVED'::"FeedbackStatus")`,
    ),
  ],
)

export const pressItems = pgTable(
  'press_items',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    locale: varchar({length: 15}).notNull(),
    title: varchar({length: 200}).notNull(),
    subtitle: varchar({length: 300}),
    description: text().notNull(),
    content: text(),
    imageUrl: text('image_url'),
    imageAlt: varchar('image_alt', {length: 300}),
    objectKey: varchar('object_key', {length: 1024}),
    outlet: varchar({length: 200}).notNull(),
    sourceUrl: text('source_url').notNull(),
    publishedOn: date('published_on', {mode: 'date'}),
    category: pressCategory().notNull(),
    displayOrder: integer('display_order').default(0).notNull(),
    status: contentStatus().default('DRAFT').notNull(),
    publishedAt: timestamp('published_at', {precision: 3, mode: 'date'}),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
    seoCanonicalPath: varchar('seo_canonical_path', {length: 2048}),
    seoDescription: varchar('seo_description', {length: 170}),
    seoNoIndex: boolean('seo_no_index').default(false).notNull(),
    seoTitle: varchar('seo_title', {length: 70}),
    slug: varchar({length: 160}).notNull(),
    version: integer().default(1).notNull(),
    translationGroupId: uuid('translation_group_id')
      .defaultRandom()
      .notNull()
      .$defaultFn(randomUUID),
  },
  table => [
    uniqueIndex('press_items_locale_slug_key').using(
      'btree',
      table.locale,
      table.slug,
    ),
    index('press_items_locale_status_display_order_idx').using(
      'btree',
      table.locale,
      table.status,
      table.displayOrder,
    ),
    index('press_items_status_published_at_idx').using(
      'btree',
      table.status,
      table.publishedAt,
    ),
    uniqueIndex('press_items_translation_group_id_locale_key').using(
      'btree',
      table.translationGroupId,
      table.locale,
    ),
    check('press_items_display_order_check', sql`display_order >= 0`),
    check(
      'press_items_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
    check(
      'press_items_publication_check',
      sql`(status <> 'PUBLISHED'::"ContentStatus") OR (published_at IS NOT NULL)`,
    ),
    check(
      'press_items_slug_check',
      sql`(slug)::text ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text`,
    ),
    check('press_items_version_check', sql`version >= 1`),
  ],
)

export const contentRevisions = pgTable(
  'content_revisions',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    entityType: editorialEntityType('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    locale: varchar({length: 15}).notNull(),
    version: integer().notNull(),
    operation: contentRevisionOperation().notNull(),
    snapshot: jsonb().notNull(),
    sourceRevisionId: uuid('source_revision_id'),
    actorUserId: uuid('actor_user_id'),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  table => [
    index('content_revisions_actor_user_id_created_at_idx').using(
      'btree',
      table.actorUserId,
      table.createdAt,
    ),
    index('content_revisions_entity_type_entity_id_created_at_idx').using(
      'btree',
      table.entityType,
      table.entityId,
      table.createdAt,
    ),
    uniqueIndex('content_revisions_entity_type_entity_id_version_key').using(
      'btree',
      table.entityType,
      table.entityId,
      table.version,
    ),
    index('content_revisions_source_revision_id_idx').using(
      'btree',
      table.sourceRevisionId,
    ),
    foreignKey({
      columns: [table.actorUserId],
      foreignColumns: [users.id],
      name: 'content_revisions_actor_user_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    foreignKey({
      columns: [table.sourceRevisionId],
      foreignColumns: [table.id],
      name: 'content_revisions_source_revision_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('restrict'),
    check(
      'content_revisions_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
    check(
      'content_revisions_restore_source_check',
      sql`(operation <> 'RESTORE'::"ContentRevisionOperation") OR (source_revision_id IS NOT NULL)`,
    ),
    check('content_revisions_version_check', sql`version >= 1`),
  ],
)

export const journalEntries = pgTable(
  'journal_entries',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    locale: varchar({length: 15}).notNull(),
    slug: varchar({length: 160}).notNull(),
    title: varchar({length: 200}).notNull(),
    excerpt: text().notNull(),
    body: text().notNull(),
    seoTitle: varchar('seo_title', {length: 70}).notNull(),
    seoDescription: varchar('seo_description', {length: 170}).notNull(),
    seoCanonicalPath: varchar('seo_canonical_path', {length: 2048}).notNull(),
    seoNoIndex: boolean('seo_no_index').default(false).notNull(),
    displayOrder: integer('display_order').default(0).notNull(),
    version: integer().default(1).notNull(),
    status: contentStatus().default('DRAFT').notNull(),
    publishedAt: timestamp('published_at', {precision: 3, mode: 'date'}),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
    translationGroupId: uuid('translation_group_id')
      .defaultRandom()
      .notNull()
      .$defaultFn(randomUUID),
  },
  table => [
    uniqueIndex('journal_entries_locale_slug_key').using(
      'btree',
      table.locale,
      table.slug,
    ),
    index('journal_entries_locale_status_display_order_idx').using(
      'btree',
      table.locale,
      table.status,
      table.displayOrder,
    ),
    index('journal_entries_status_published_at_idx').using(
      'btree',
      table.status,
      table.publishedAt,
    ),
    uniqueIndex('journal_entries_translation_group_id_locale_key').using(
      'btree',
      table.translationGroupId,
      table.locale,
    ),
    check('journal_entries_display_order_check', sql`display_order >= 0`),
    check(
      'journal_entries_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
    check(
      'journal_entries_publication_check',
      sql`(status <> 'PUBLISHED'::"ContentStatus") OR (published_at IS NOT NULL)`,
    ),
    check(
      'journal_entries_slug_check',
      sql`(slug)::text ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text`,
    ),
    check('journal_entries_version_check', sql`version >= 1`),
  ],
)

export const pages = pgTable(
  'pages',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    locale: varchar({length: 15}).notNull(),
    slug: varchar({length: 160}).notNull(),
    title: varchar({length: 200}).notNull(),
    eyebrow: varchar({length: 120}),
    body: text().notNull(),
    seoTitle: varchar('seo_title', {length: 70}).notNull(),
    seoDescription: varchar('seo_description', {length: 170}).notNull(),
    seoCanonicalPath: varchar('seo_canonical_path', {length: 2048}).notNull(),
    seoNoIndex: boolean('seo_no_index').default(false).notNull(),
    displayOrder: integer('display_order').default(0).notNull(),
    version: integer().default(1).notNull(),
    status: contentStatus().default('DRAFT').notNull(),
    publishedAt: timestamp('published_at', {precision: 3, mode: 'date'}),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
    translationGroupId: uuid('translation_group_id')
      .defaultRandom()
      .notNull()
      .$defaultFn(randomUUID),
  },
  table => [
    uniqueIndex('pages_locale_slug_key').using(
      'btree',
      table.locale,
      table.slug,
    ),
    index('pages_locale_status_display_order_idx').using(
      'btree',
      table.locale,
      table.status,
      table.displayOrder,
    ),
    index('pages_status_published_at_idx').using(
      'btree',
      table.status,
      table.publishedAt,
    ),
    uniqueIndex('pages_translation_group_id_locale_key').using(
      'btree',
      table.translationGroupId,
      table.locale,
    ),
    check('pages_display_order_check', sql`display_order >= 0`),
    check(
      'pages_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
    check(
      'pages_publication_check',
      sql`(status <> 'PUBLISHED'::"ContentStatus") OR (published_at IS NOT NULL)`,
    ),
    check(
      'pages_slug_check',
      sql`(slug)::text ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text`,
    ),
    check('pages_version_check', sql`version >= 1`),
  ],
)

export const inquiryInternalNotes = pgTable(
  'inquiry_internal_notes',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    inquiryId: uuid('inquiry_id').notNull(),
    body: text().notNull(),
    authorUserId: uuid('author_user_id'),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  table => [
    index('inquiry_internal_notes_author_user_id_created_at_idx').using(
      'btree',
      table.authorUserId,
      table.createdAt,
    ),
    index('inquiry_internal_notes_inquiry_id_created_at_idx').using(
      'btree',
      table.inquiryId,
      table.createdAt,
    ),
    foreignKey({
      columns: [table.authorUserId],
      foreignColumns: [users.id],
      name: 'inquiry_internal_notes_author_user_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    foreignKey({
      columns: [table.inquiryId],
      foreignColumns: [inquiries.id],
      name: 'inquiry_internal_notes_inquiry_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    check('inquiry_internal_notes_body_check', sql`length(btrim(body)) > 0`),
  ],
)

export const contentMediaPlacements = pgTable(
  'content_media_placements',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    entityType: editorialEntityType('entity_type').notNull(),
    entityId: uuid('entity_id').notNull(),
    mediaObjectId: uuid('media_object_id').notNull(),
    role: mediaPlacementRole().notNull(),
    crop: mediaPlacementCrop().default('ORIGINAL').notNull(),
    altText: varchar('alt_text', {length: 300}).notNull(),
    caption: varchar({length: 1000}),
    credit: varchar({length: 300}),
    focalPoint: jsonb('focal_point'),
    displayOrder: integer('display_order').default(0).notNull(),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    uniqueIndex(
      'content_media_placements_entity_type_entity_id_display_orde_key',
    ).using('btree', table.entityType, table.entityId, table.displayOrder),
    index('content_media_placements_entity_type_entity_id_role_idx').using(
      'btree',
      table.entityType,
      table.entityId,
      table.role,
    ),
    index('content_media_placements_media_object_id_idx').using(
      'btree',
      table.mediaObjectId,
    ),
    foreignKey({
      columns: [table.mediaObjectId],
      foreignColumns: [mediaObjects.id],
      name: 'content_media_placements_media_object_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('restrict'),
    check(
      'content_media_placements_alt_text_check',
      sql`length(btrim((alt_text)::text)) >= 5`,
    ),
    check(
      'content_media_placements_display_order_check',
      sql`display_order >= 0`,
    ),
    check(
      'content_media_placements_focal_point_check',
      sql`(focal_point IS NULL) OR (jsonb_typeof(focal_point) = 'object'::text)`,
    ),
  ],
)

export const collections = pgTable(
  'collections',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    locale: varchar({length: 15}).notNull(),
    slug: varchar({length: 160}).notNull(),
    title: varchar({length: 200}).notNull(),
    description: text().notNull(),
    seoTitle: varchar('seo_title', {length: 70}).notNull(),
    seoDescription: varchar('seo_description', {length: 170}).notNull(),
    seoCanonicalPath: varchar('seo_canonical_path', {length: 2048}).notNull(),
    seoNoIndex: boolean('seo_no_index').default(false).notNull(),
    displayOrder: integer('display_order').default(0).notNull(),
    version: integer().default(1).notNull(),
    status: contentStatus().default('DRAFT').notNull(),
    publishedAt: timestamp('published_at', {precision: 3, mode: 'date'}),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
    translationGroupId: uuid('translation_group_id')
      .defaultRandom()
      .notNull()
      .$defaultFn(randomUUID),
  },
  table => [
    uniqueIndex('collections_locale_slug_key').using(
      'btree',
      table.locale,
      table.slug,
    ),
    index('collections_locale_status_display_order_idx').using(
      'btree',
      table.locale,
      table.status,
      table.displayOrder,
    ),
    index('collections_status_published_at_idx').using(
      'btree',
      table.status,
      table.publishedAt,
    ),
    uniqueIndex('collections_translation_group_id_locale_key').using(
      'btree',
      table.translationGroupId,
      table.locale,
    ),
    check('collections_display_order_check', sql`display_order >= 0`),
    check(
      'collections_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
    check(
      'collections_publication_check',
      sql`(status <> 'PUBLISHED'::"ContentStatus") OR (published_at IS NOT NULL)`,
    ),
    check(
      'collections_slug_check',
      sql`(slug)::text ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text`,
    ),
    check('collections_version_check', sql`version >= 1`),
  ],
)

export const inquiries = pgTable(
  'inquiries',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    submissionId: uuid('submission_id').notNull(),
    type: inquiryType().notNull(),
    status: inquiryStatus().default('NEW').notNull(),
    locale: varchar({length: 15}).notNull(),
    name: varchar({length: 120}).notNull(),
    email: varchar({length: 320}).notNull(),
    phone: varchar({length: 40}),
    source: varchar({length: 80}).notNull(),
    abuseKeyHash: char('abuse_key_hash', {length: 64}).notNull(),
    consentedAt: timestamp('consented_at', {
      precision: 3,
      mode: 'date',
    }).notNull(),
    privacyNoticeVersion: varchar('privacy_notice_version', {
      length: 40,
    }).notNull(),
    subject: varchar({length: 200}),
    message: text(),
    brief: text(),
    preferredTimeline: varchar('preferred_timeline', {length: 300}),
    preferredDates: date('preferred_dates', {mode: 'date'})
      .array()
      .default(sql`ARRAY[]::date[]`)
      .notNull(),
    attendees: integer(),
    relatedArtworkId: uuid('related_artwork_id'),
    relatedArtworkTitle: varchar('related_artwork_title', {length: 200}),
    relatedArtworkSlug: varchar('related_artwork_slug', {length: 160}),
    relatedArtworkYear: integer('related_artwork_year'),
    relatedArtworkLocale: varchar('related_artwork_locale', {length: 15}),
    labels: text()
      .array()
      .default(sql`ARRAY[]::text[]`)
      .notNull(),
    purgeAfter: timestamp('erase_personal_data_after', {
      precision: 3,
      mode: 'date',
    }),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    index('inquiries_abuse_key_hash_created_at_idx').using(
      'btree',
      table.abuseKeyHash,
      table.createdAt,
    ),
    index('inquiries_email_created_at_idx').using(
      'btree',
      table.email,
      table.createdAt,
    ),
    index('inquiries_erase_personal_data_after_idx').using(
      'btree',
      table.purgeAfter,
    ),
    index('inquiries_labels_idx').using('gin', table.labels),
    index('inquiries_related_artwork_id_created_at_idx').using(
      'btree',
      table.relatedArtworkId,
      table.createdAt,
    ),
    index('inquiries_status_created_at_idx').using(
      'btree',
      table.status,
      table.createdAt,
    ),
    uniqueIndex('inquiries_submission_id_key').using(
      'btree',
      table.submissionId,
    ),
    index('inquiries_type_status_created_at_idx').using(
      'btree',
      table.type,
      table.status,
      table.createdAt,
    ),
    foreignKey({
      columns: [table.relatedArtworkId],
      foreignColumns: [artworks.id],
      name: 'inquiries_related_artwork_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    check(
      'inquiries_abuse_key_hash_check',
      sql`abuse_key_hash ~ '^[0-9a-f]{64}$'::text`,
    ),
    check(
      'inquiries_attendees_check',
      sql`(attendees IS NULL) OR ((attendees >= 1) AND (attendees <= 50))`,
    ),
    check('inquiries_labels_check', sql`cardinality(labels) <= 20`),
    check(
      'inquiries_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
    check(
      'inquiries_preferred_dates_check',
      sql`cardinality(preferred_dates) <= 3`,
    ),
    check(
      'inquiries_related_artwork_snapshot_check',
      sql`((related_artwork_title IS NULL) AND (related_artwork_slug IS NULL) AND (related_artwork_year IS NULL) AND (related_artwork_locale IS NULL)) OR ((related_artwork_title IS NOT NULL) AND (related_artwork_slug IS NOT NULL) AND COALESCE(((related_artwork_locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])), false))`,
    ),
    check(
      'inquiries_related_artwork_year_check',
      sql`(related_artwork_year IS NULL) OR ((related_artwork_year >= 1000) AND (related_artwork_year <= 3000))`,
    ),
    check(
      'inquiries_retention_check',
      sql`(erase_personal_data_after IS NULL) OR (erase_personal_data_after > created_at)`,
    ),
    check(
      'inquiries_type_details_check',
      sql`((type = 'AVAILABILITY'::"InquiryType") AND (related_artwork_title IS NOT NULL)) OR ((type = 'COMMISSION'::"InquiryType") AND COALESCE((length(btrim(brief)) > 0), false)) OR ((type = 'PRIVATE_VIEWING'::"InquiryType") AND ((cardinality(preferred_dates) >= 1) AND (cardinality(preferred_dates) <= 3))) OR ((type = ANY (ARRAY['COLLECTOR'::"InquiryType", 'GENERAL'::"InquiryType"])) AND COALESCE((length(btrim((subject)::text)) > 0), false) AND COALESCE((length(btrim(message)) > 0), false))`,
    ),
  ],
)

export const siteLocales = pgTable(
  'site_locales',
  {
    code: varchar({length: 15}).primaryKey().notNull(),
    englishName: varchar('english_name', {length: 80}).notNull(),
    nativeName: varchar('native_name', {length: 80}).notNull(),
    direction: textDirection().default('LTR').notNull(),
    status: siteLocaleStatus().default('DRAFT').notNull(),
    isDefault: boolean('is_default').default(false).notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    createdById: uuid('created_by_id'),
    updatedById: uuid('updated_by_id'),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    index('site_locales_created_by_id_idx').using('btree', table.createdById),
    uniqueIndex('site_locales_one_default_key')
      .using('btree', table.isDefault)
      .where(sql`(is_default = true)`),
    index('site_locales_status_sort_order_idx').using(
      'btree',
      table.status,
      table.sortOrder,
    ),
    index('site_locales_updated_by_id_idx').using('btree', table.updatedById),
    foreignKey({
      columns: [table.createdById],
      foreignColumns: [users.id],
      name: 'site_locales_created_by_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    foreignKey({
      columns: [table.updatedById],
      foreignColumns: [users.id],
      name: 'site_locales_updated_by_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
  ],
)

export const uiTranslationOverrides = pgTable(
  'ui_translation_overrides',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    locale: varchar({length: 15}).notNull(),
    key: varchar({length: 300}).notNull(),
    value: text().notNull(),
    updatedByUserId: uuid('updated_by_user_id'),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    index('ui_translation_overrides_key_idx').using('btree', table.key),
    uniqueIndex('ui_translation_overrides_locale_key_key').using(
      'btree',
      table.locale,
      table.key,
    ),
    index('ui_translation_overrides_updated_by_user_id_idx').using(
      'btree',
      table.updatedByUserId,
    ),
    foreignKey({
      columns: [table.locale],
      foreignColumns: [siteLocales.code],
      name: 'ui_translation_overrides_locale_fkey',
    })
      .onUpdate('cascade')
      .onDelete('restrict'),
    foreignKey({
      columns: [table.updatedByUserId],
      foreignColumns: [users.id],
      name: 'ui_translation_overrides_updated_by_user_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    check(
      'ui_translation_overrides_key_check',
      sql`(char_length((key)::text) >= 1) AND (char_length((key)::text) <= 300)`,
    ),
    check(
      'ui_translation_overrides_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
    check(
      'ui_translation_overrides_value_check',
      sql`(char_length(btrim(value)) >= 1) AND (char_length(btrim(value)) <= 5000)`,
    ),
  ],
)

export const exhibitions = pgTable(
  'exhibitions',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    locale: varchar({length: 15}).notNull(),
    slug: varchar({length: 160}).notNull(),
    title: varchar({length: 200}).notNull(),
    subtitle: varchar({length: 300}),
    body: text().notNull(),
    venue: varchar({length: 240}),
    city: varchar({length: 160}),
    country: varchar({length: 160}),
    startsAt: timestamp('starts_at', {precision: 3, mode: 'date'}).notNull(),
    endsAt: timestamp('ends_at', {precision: 3, mode: 'date'}),
    seoTitle: varchar('seo_title', {length: 70}).notNull(),
    seoDescription: varchar('seo_description', {length: 170}).notNull(),
    seoCanonicalPath: varchar('seo_canonical_path', {length: 2048}).notNull(),
    seoNoIndex: boolean('seo_no_index').default(false).notNull(),
    displayOrder: integer('display_order').default(0).notNull(),
    version: integer().default(1).notNull(),
    status: contentStatus().default('DRAFT').notNull(),
    publishedAt: timestamp('published_at', {precision: 3, mode: 'date'}),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
    translationGroupId: uuid('translation_group_id')
      .defaultRandom()
      .notNull()
      .$defaultFn(randomUUID),
  },
  table => [
    uniqueIndex('exhibitions_locale_slug_key').using(
      'btree',
      table.locale,
      table.slug,
    ),
    index('exhibitions_locale_status_display_order_idx').using(
      'btree',
      table.locale,
      table.status,
      table.displayOrder,
    ),
    index('exhibitions_starts_at_ends_at_idx').using(
      'btree',
      table.startsAt,
      table.endsAt,
    ),
    index('exhibitions_status_published_at_idx').using(
      'btree',
      table.status,
      table.publishedAt,
    ),
    uniqueIndex('exhibitions_translation_group_id_locale_key').using(
      'btree',
      table.translationGroupId,
      table.locale,
    ),
    check(
      'exhibitions_dates_check',
      sql`(ends_at IS NULL) OR (ends_at >= starts_at)`,
    ),
    check('exhibitions_display_order_check', sql`display_order >= 0`),
    check(
      'exhibitions_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
    check(
      'exhibitions_publication_check',
      sql`(status <> 'PUBLISHED'::"ContentStatus") OR (published_at IS NOT NULL)`,
    ),
    check(
      'exhibitions_slug_check',
      sql`(slug)::text ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text`,
    ),
    check('exhibitions_version_check', sql`version >= 1`),
  ],
)

export const artworks = pgTable(
  'artworks',
  {
    id: uuid().primaryKey().notNull().$defaultFn(randomUUID),
    locale: varchar({length: 15}).notNull(),
    slug: varchar({length: 160}).notNull(),
    title: varchar({length: 200}).notNull(),
    description: text().notNull(),
    imageUrl: text('image_url'),
    imageAlt: varchar('image_alt', {length: 300}),
    objectKey: varchar('object_key', {length: 1024}),
    medium: varchar({length: 160}),
    dimensions: varchar({length: 120}),
    year: integer(),
    priceMinor: integer('price_minor'),
    currency: char({length: 3}),
    isAvailable: boolean('is_available').default(true).notNull(),
    displayOrder: integer('display_order').default(0).notNull(),
    status: contentStatus().default('DRAFT').notNull(),
    publishedAt: timestamp('published_at', {precision: 3, mode: 'date'}),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
    availability: availabilityStatus('availability_status')
      .default('ON_REQUEST')
      .notNull(),
    collectionId: uuid('collection_id'),
    seoCanonicalPath: varchar('seo_canonical_path', {length: 2048}),
    seoDescription: varchar('seo_description', {length: 170}),
    seoNoIndex: boolean('seo_no_index').default(false).notNull(),
    seoTitle: varchar('seo_title', {length: 70}),
    version: integer().default(1).notNull(),
    translationGroupId: uuid('translation_group_id')
      .defaultRandom()
      .notNull()
      .$defaultFn(randomUUID),
  },
  table => [
    index('artworks_collection_id_locale_status_display_order_idx').using(
      'btree',
      table.collectionId,
      table.locale,
      table.status,
      table.displayOrder,
    ),
    uniqueIndex('artworks_locale_slug_key').using(
      'btree',
      table.locale,
      table.slug,
    ),
    index('artworks_locale_status_display_order_idx').using(
      'btree',
      table.locale,
      table.status,
      table.displayOrder,
    ),
    index('artworks_status_published_at_idx').using(
      'btree',
      table.status,
      table.publishedAt,
    ),
    uniqueIndex('artworks_translation_group_id_locale_key').using(
      'btree',
      table.translationGroupId,
      table.locale,
    ),
    foreignKey({
      columns: [table.collectionId],
      foreignColumns: [collections.id],
      name: 'artworks_collection_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    check('artworks_display_order_check', sql`display_order >= 0`),
    check(
      'artworks_locale_check',
      sql`(locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])`,
    ),
    check(
      'artworks_price_check',
      sql`((price_minor IS NULL) AND (currency IS NULL)) OR ((price_minor >= 0) AND (currency IS NOT NULL))`,
    ),
    check(
      'artworks_publication_check',
      sql`(status <> 'PUBLISHED'::"ContentStatus") OR (published_at IS NOT NULL)`,
    ),
    check('artworks_v2_version_check', sql`version >= 1`),
    check(
      'artworks_year_check',
      sql`(year IS NULL) OR ((year >= 1000) AND (year <= 3000))`,
    ),
  ],
)

export const mediaFolders = pgTable(
  'media_folders',
  {
    id: uuid().defaultRandom().primaryKey().notNull().$defaultFn(randomUUID),
    parentId: uuid('parent_id'),
    name: varchar({length: 120}).notNull(),
    normalizedName: varchar('normalized_name', {length: 120}).notNull(),
    version: integer().default(1).notNull(),
    createdById: uuid('created_by_id'),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    index('media_folders_created_by_id_idx').using('btree', table.createdById),
    index('media_folders_parent_id_normalized_name_idx').using(
      'btree',
      table.parentId,
      table.normalizedName,
    ),
    uniqueIndex('media_folders_parent_name_key').using(
      'btree',
      table.parentId,
      table.normalizedName,
    ),
    foreignKey({
      columns: [table.createdById],
      foreignColumns: [users.id],
      name: 'media_folders_created_by_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    foreignKey({
      columns: [table.parentId],
      foreignColumns: [table.id],
      name: 'media_folders_parent_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('restrict'),
  ],
)

export const exhibitionArtworks = pgTable(
  'exhibition_artworks',
  {
    exhibitionId: uuid('exhibition_id').notNull(),
    artworkId: uuid('artwork_id').notNull(),
    displayOrder: integer('display_order').default(0).notNull(),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
  },
  table => [
    index('exhibition_artworks_artwork_id_idx').using('btree', table.artworkId),
    index('exhibition_artworks_exhibition_id_display_order_idx').using(
      'btree',
      table.exhibitionId,
      table.displayOrder,
    ),
    foreignKey({
      columns: [table.artworkId],
      foreignColumns: [artworks.id],
      name: 'exhibition_artworks_artwork_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.exhibitionId],
      foreignColumns: [exhibitions.id],
      name: 'exhibition_artworks_exhibition_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    primaryKey({
      columns: [table.exhibitionId, table.artworkId],
      name: 'exhibition_artworks_pkey',
    }),
    check('exhibition_artworks_display_order_check', sql`display_order >= 0`),
  ],
)

export const authRateLimits = pgTable(
  'auth_rate_limits',
  {
    action: varchar({length: 120}).notNull(),
    key: char({length: 64}).notNull(),
    attempts: integer().default(0).notNull(),
    windowStart: timestamp('window_start', {
      precision: 3,
      mode: 'date',
    }).notNull(),
    createdAt: timestamp('created_at', {precision: 3, mode: 'date'})
      .default(sql`CURRENT_TIMESTAMP`)
      .notNull(),
    updatedAt: timestamp('updated_at', {precision: 3, mode: 'date'})
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => [
    index('auth_rate_limits_window_start_idx').using(
      'btree',
      table.windowStart,
    ),
    primaryKey({
      columns: [table.action, table.key],
      name: 'auth_rate_limits_pkey',
    }),
    check('auth_rate_limits_attempts_check', sql`attempts >= 0`),
    check('auth_rate_limits_key_check', sql`key ~ '^[a-f0-9]{64}$'::text`),
  ],
)
