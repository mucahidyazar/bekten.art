/* eslint-disable sort-exports/sort-exports -- Keep dependent schema declarations grouped. */

import {relations} from 'drizzle-orm/relations'

import {
  users,
  accounts,
  sessions,
  socials,
  mediaObjects,
  instagramPosts,
  auditEvents,
  mediaFolders,
  feedback,
  contentRevisions,
  inquiryInternalNotes,
  inquiries,
  contentMediaPlacements,
  artworks,
  siteLocales,
  uiTranslationOverrides,
  collections,
  exhibitionArtworks,
  exhibitions,
} from './index.ts'

export const accountsRelations = relations(accounts, ({one}) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}))

export const usersRelations = relations(users, ({one, many}) => ({
  accounts: many(accounts),
  sessions: many(sessions),
  socials: many(socials),
  user: one(users, {
    fields: [users.invitedByUserId],
    references: [users.id],
    relationName: 'users_invitedByUserId_users_id',
  }),
  users: many(users, {
    relationName: 'users_invitedByUserId_users_id',
  }),
  auditEvents: many(auditEvents),
  mediaObjects: many(mediaObjects),
  feedbacks: many(feedback),
  contentRevisions: many(contentRevisions),
  inquiryInternalNotes: many(inquiryInternalNotes),
  siteLocales_createdById: many(siteLocales, {
    relationName: 'siteLocales_createdById_users_id',
  }),
  siteLocales_updatedById: many(siteLocales, {
    relationName: 'siteLocales_updatedById_users_id',
  }),
  uiTranslationOverrides: many(uiTranslationOverrides),
  mediaFolders: many(mediaFolders),
}))

export const sessionsRelations = relations(sessions, ({one}) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}))

export const socialsRelations = relations(socials, ({one}) => ({
  user: one(users, {
    fields: [socials.user_id],
    references: [users.id],
  }),
}))

export const instagramPostsRelations = relations(instagramPosts, ({one}) => ({
  mediaObject: one(mediaObjects, {
    fields: [instagramPosts.media_object_id],
    references: [mediaObjects.id],
  }),
}))

export const mediaObjectsRelations = relations(mediaObjects, ({one, many}) => ({
  instagramPosts: many(instagramPosts),
  mediaFolder: one(mediaFolders, {
    fields: [mediaObjects.folderId],
    references: [mediaFolders.id],
  }),
  user: one(users, {
    fields: [mediaObjects.uploadedByUserId],
    references: [users.id],
  }),
  contentMediaPlacements: many(contentMediaPlacements),
}))

export const auditEventsRelations = relations(auditEvents, ({one}) => ({
  user: one(users, {
    fields: [auditEvents.actorUserId],
    references: [users.id],
  }),
}))

export const mediaFoldersRelations = relations(mediaFolders, ({one, many}) => ({
  mediaObjects: many(mediaObjects),
  user: one(users, {
    fields: [mediaFolders.createdById],
    references: [users.id],
  }),
  mediaFolder: one(mediaFolders, {
    fields: [mediaFolders.parentId],
    references: [mediaFolders.id],
    relationName: 'mediaFolders_parentId_mediaFolders_id',
  }),
  mediaFolders: many(mediaFolders, {
    relationName: 'mediaFolders_parentId_mediaFolders_id',
  }),
}))

export const feedbackRelations = relations(feedback, ({one}) => ({
  user: one(users, {
    fields: [feedback.resolvedByUserId],
    references: [users.id],
  }),
}))

export const contentRevisionsRelations = relations(
  contentRevisions,
  ({one, many}) => ({
    user: one(users, {
      fields: [contentRevisions.actorUserId],
      references: [users.id],
    }),
    contentRevision: one(contentRevisions, {
      fields: [contentRevisions.sourceRevisionId],
      references: [contentRevisions.id],
      relationName: 'contentRevisions_sourceRevisionId_contentRevisions_id',
    }),
    contentRevisions: many(contentRevisions, {
      relationName: 'contentRevisions_sourceRevisionId_contentRevisions_id',
    }),
  }),
)

export const inquiryInternalNotesRelations = relations(
  inquiryInternalNotes,
  ({one}) => ({
    user: one(users, {
      fields: [inquiryInternalNotes.authorUserId],
      references: [users.id],
    }),
    inquiry: one(inquiries, {
      fields: [inquiryInternalNotes.inquiryId],
      references: [inquiries.id],
    }),
  }),
)

export const inquiriesRelations = relations(inquiries, ({one, many}) => ({
  inquiryInternalNotes: many(inquiryInternalNotes),
  artwork: one(artworks, {
    fields: [inquiries.relatedArtworkId],
    references: [artworks.id],
  }),
}))

export const contentMediaPlacementsRelations = relations(
  contentMediaPlacements,
  ({one}) => ({
    mediaObject: one(mediaObjects, {
      fields: [contentMediaPlacements.mediaObjectId],
      references: [mediaObjects.id],
    }),
  }),
)

export const artworksRelations = relations(artworks, ({one, many}) => ({
  inquiries: many(inquiries),
  collection: one(collections, {
    fields: [artworks.collectionId],
    references: [collections.id],
  }),
  exhibitionArtworks: many(exhibitionArtworks),
}))

export const siteLocalesRelations = relations(siteLocales, ({one, many}) => ({
  user_createdById: one(users, {
    fields: [siteLocales.createdById],
    references: [users.id],
    relationName: 'siteLocales_createdById_users_id',
  }),
  user_updatedById: one(users, {
    fields: [siteLocales.updatedById],
    references: [users.id],
    relationName: 'siteLocales_updatedById_users_id',
  }),
  uiTranslationOverrides: many(uiTranslationOverrides),
}))

export const uiTranslationOverridesRelations = relations(
  uiTranslationOverrides,
  ({one}) => ({
    siteLocale: one(siteLocales, {
      fields: [uiTranslationOverrides.locale],
      references: [siteLocales.code],
    }),
    user: one(users, {
      fields: [uiTranslationOverrides.updatedByUserId],
      references: [users.id],
    }),
  }),
)

export const collectionsRelations = relations(collections, ({many}) => ({
  artworks: many(artworks),
}))

export const exhibitionArtworksRelations = relations(
  exhibitionArtworks,
  ({one}) => ({
    artwork: one(artworks, {
      fields: [exhibitionArtworks.artworkId],
      references: [artworks.id],
    }),
    exhibition: one(exhibitions, {
      fields: [exhibitionArtworks.exhibitionId],
      references: [exhibitions.id],
    }),
  }),
)

export const exhibitionsRelations = relations(exhibitions, ({many}) => ({
  exhibitionArtworks: many(exhibitionArtworks),
}))
