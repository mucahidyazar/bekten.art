import {readFileSync} from 'node:fs'

import {getTableConfig} from 'drizzle-orm/pg-core'
import {describe, expect, it} from 'vitest'

import {
  artworks,
  availabilityStatus,
  collections,
  contentMediaPlacements,
  contentRevisions,
  editorialEntityType,
  exhibitionArtworks,
  exhibitions,
  inquiries,
  inquiryInternalNotes,
  inquiryType,
  journalEntries,
  mediaFolders,
  mediaObjects,
  pages,
  pressItems,
  siteLocales,
  siteLocaleStatus,
  studioAccountStatus,
  uiTranslationOverrides,
  userRole,
  users,
} from './index'

const baseline = readFileSync('drizzle/0000_bekten_baseline.sql', 'utf8')
const variants = [
  artworks,
  collections,
  exhibitions,
  journalEntries,
  pages,
  pressItems,
]

describe('Bekten PostgreSQL schema', () => {
  it.each(variants)(
    'preserves lifecycle fields, locale variants and unique slugs',
    table => {
      expect(table.locale.getSQLType()).toBe('varchar(15)')
      expect(table.slug.getSQLType()).toBe('varchar(160)')
      expect(table.translationGroupId.defaultFn).toBeTypeOf('function')
      expect(table.status.default).toBe('DRAFT')
      expect(table.version.default).toBe(1)
      expect(table.displayOrder.default).toBe(0)
      expect(table.seoNoIndex.default).toBe(false)
      expect(table.seoCanonicalPath.name).toBe('seo_canonical_path')
      expect(table.publishedAt.notNull).toBe(false)
      expect(
        getTableConfig(table).indexes.some(
          ({config}) =>
            config.unique &&
            config.columns
              .map(column => ('name' in column ? column.name : ''))
              .join(',') === 'locale,slug',
        ),
      ).toBe(true)
    },
  )

  it('models multilingual locale settings and Studio account state', () => {
    expect(siteLocaleStatus.enumValues).toEqual(['DRAFT', 'ACTIVE', 'DISABLED'])
    expect(siteLocales.code.primary).toBe(true)
    expect(
      getTableConfig(uiTranslationOverrides).foreignKeys.some(
        key => key.reference().foreignTable === siteLocales,
      ),
    ).toBe(true)
    expect(userRole.enumValues).toEqual([
      'USER',
      'ARTIST',
      'ADMIN',
      'EDITOR',
      'OWNER',
    ])
    expect(studioAccountStatus.enumValues).toEqual([
      'INVITED',
      'ACTIVE',
      'SUSPENDED',
    ])
    expect(users.invitedAt.notNull).toBe(false)
    expect(users.invitedByUserId.notNull).toBe(false)
    expect(
      getTableConfig(users).columns.map(column => column.name),
    ).not.toContain('password_hash')
    expect(baseline).not.toMatch(/password_reset_tokens|password_hash/u)
  })

  it('preserves Garage media membership, unique storage keys and immutable revisions', () => {
    expect(availabilityStatus.enumValues).toContain('ON_REQUEST')
    expect(artworks.imageUrl.notNull).toBe(false)
    expect(artworks.imageAlt.notNull).toBe(false)
    expect(artworks.collectionId.notNull).toBe(false)
    expect(mediaFolders.parentId.notNull).toBe(false)
    expect(mediaObjects.folderId.notNull).toBe(false)
    expect(mediaObjects.version.default).toBe(1)
    expect(exhibitionArtworks.artworkId.notNull).toBe(true)
    expect(
      getTableConfig(exhibitionArtworks).primaryKeys[0]?.columns.map(
        column => column.name,
      ),
    ).toEqual(['exhibition_id', 'artwork_id'])
    expect(contentMediaPlacements.crop.default).toBe('ORIGINAL')
    expect(contentRevisions.snapshot.notNull).toBe(true)
    expect(editorialEntityType.enumValues).toEqual([
      'ARTWORK',
      'COLLECTION',
      'EXHIBITION',
      'JOURNAL_ENTRY',
      'PAGE',
      'PRESS_ENTRY',
    ])
    expect(baseline).toContain(
      'CREATE UNIQUE INDEX media_objects_object_key_key',
    )
    expect(baseline).toContain(
      'CREATE UNIQUE INDEX content_revisions_entity_type_entity_id_version_key',
    )
    expect(baseline).toContain(
      'CREATE UNIQUE INDEX media_folders_parent_name_key',
    )
    expect(baseline).toContain('NULLS NOT DISTINCT')
    expect(baseline.match(/^CREATE TRIGGER /gmu)).toHaveLength(2)
  })

  it('keeps inquiry identity, scheduling dates, privacy retention and notes', () => {
    expect(inquiryType.enumValues).toEqual([
      'AVAILABILITY',
      'COMMISSION',
      'PRIVATE_VIEWING',
      'COLLECTOR',
      'GENERAL',
    ])
    expect(inquiries.preferredDates.notNull).toBe(true)
    expect(inquiries.privacyNoticeVersion.notNull).toBe(true)
    expect(inquiries.purgeAfter.name).toBe('erase_personal_data_after')
    expect(inquiryInternalNotes.inquiryId.notNull).toBe(true)
    expect(baseline).toContain(
      'CREATE UNIQUE INDEX inquiries_submission_id_key',
    )
  })
})
