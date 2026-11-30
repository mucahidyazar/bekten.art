-- Baseline of the existing PostgreSQL schema.
CREATE TYPE public."AvailabilityStatus" AS ENUM (
    'AVAILABLE',
    'ON_REQUEST',
    'RESERVED',
    'NOT_AVAILABLE'
);
--> statement-breakpoint
CREATE TYPE public."ContentRevisionOperation" AS ENUM (
    'PUBLISH',
    'RESTORE'
);
--> statement-breakpoint
CREATE TYPE public."ContentStatus" AS ENUM (
    'DRAFT',
    'PUBLISHED',
    'ARCHIVED'
);
--> statement-breakpoint
CREATE TYPE public."EditorialEntityType" AS ENUM (
    'ARTWORK',
    'COLLECTION',
    'EXHIBITION',
    'JOURNAL_ENTRY',
    'PAGE',
    'PRESS_ENTRY'
);
--> statement-breakpoint
CREATE TYPE public."FeedbackStatus" AS ENUM (
    'NEW',
    'IN_REVIEW',
    'RESOLVED',
    'SPAM'
);
--> statement-breakpoint
CREATE TYPE public."InquiryStatus" AS ENUM (
    'NEW',
    'IN_REVIEW',
    'RESPONDED',
    'CLOSED',
    'ARCHIVED'
);
--> statement-breakpoint
CREATE TYPE public."InquiryType" AS ENUM (
    'AVAILABILITY',
    'COMMISSION',
    'PRIVATE_VIEWING',
    'COLLECTOR',
    'GENERAL'
);
--> statement-breakpoint
CREATE TYPE public."MediaPlacementCrop" AS ENUM (
    'ORIGINAL',
    'LANDSCAPE',
    'PORTRAIT',
    'SQUARE'
);
--> statement-breakpoint
CREATE TYPE public."MediaPlacementRole" AS ENUM (
    'HERO',
    'THUMBNAIL',
    'GALLERY',
    'INLINE',
    'SEO'
);
--> statement-breakpoint
CREATE TYPE public."MediaStatus" AS ENUM (
    'UPLOADING',
    'READY',
    'FAILED',
    'QUARANTINED'
);
--> statement-breakpoint
CREATE TYPE public."MediaVisibility" AS ENUM (
    'PRIVATE',
    'PUBLIC'
);
--> statement-breakpoint
CREATE TYPE public."NewsCategory" AS ENUM (
    'NEWS',
    'FEATURE',
    'INTERVIEW',
    'EXHIBITION',
    'BIOGRAPHY'
);
--> statement-breakpoint
CREATE TYPE public."NewsletterStatus" AS ENUM (
    'PENDING',
    'ACTIVE',
    'UNSUBSCRIBED',
    'BOUNCED'
);
--> statement-breakpoint
CREATE TYPE public."OutboxStatus" AS ENUM (
    'PENDING',
    'PROCESSING',
    'COMPLETED',
    'FAILED'
);
--> statement-breakpoint
CREATE TYPE public."PressCategory" AS ENUM (
    'INTERVIEW',
    'REVIEW',
    'FEATURE',
    'NEWS'
);
--> statement-breakpoint
CREATE TYPE public."SiteLocaleStatus" AS ENUM (
    'DRAFT',
    'ACTIVE',
    'DISABLED'
);
--> statement-breakpoint
CREATE TYPE public."StudioAccountStatus" AS ENUM (
    'INVITED',
    'ACTIVE',
    'SUSPENDED'
);
--> statement-breakpoint
CREATE TYPE public."TestimonialCategory" AS ENUM (
    'ARTIST',
    'BUSINESSPERSON',
    'POLITICIAN',
    'COLLECTOR',
    'CRITIC',
    'JOURNALIST',
    'CURATOR'
);
--> statement-breakpoint
CREATE TYPE public."TextDirection" AS ENUM (
    'LTR',
    'RTL'
);
--> statement-breakpoint
CREATE TYPE public."UserRole" AS ENUM (
    'USER',
    'ARTIST',
    'ADMIN',
    'EDITOR',
    'OWNER'
);
--> statement-breakpoint
CREATE FUNCTION public.prevent_content_revision_mutation() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    RAISE EXCEPTION 'content revisions are immutable';
END;
$$;
--> statement-breakpoint
CREATE FUNCTION public.prevent_inquiry_note_update() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    RAISE EXCEPTION 'inquiry internal notes are append-only';
END;
$$;
--> statement-breakpoint
CREATE TABLE public.accounts (
    id text NOT NULL,
    "userId" uuid NOT NULL,
    type text NOT NULL,
    provider text NOT NULL,
    "providerAccountId" text NOT NULL,
    refresh_token text,
    access_token text,
    expires_at integer,
    token_type text,
    scope text,
    id_token text,
    session_state text,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE public.artist_stats (
    id uuid NOT NULL,
    locale character varying(15) NOT NULL,
    value character varying(40) NOT NULL,
    label character varying(100) NOT NULL,
    description character varying(500) NOT NULL,
    display_order integer DEFAULT 0 NOT NULL,
    status public."ContentStatus" DEFAULT 'DRAFT'::public."ContentStatus" NOT NULL,
    published_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    CONSTRAINT artist_stats_display_order_check CHECK ((display_order >= 0)),
    CONSTRAINT artist_stats_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text]))),
    CONSTRAINT artist_stats_publication_check CHECK (((status <> 'PUBLISHED'::public."ContentStatus") OR (published_at IS NOT NULL)))
);
--> statement-breakpoint
CREATE TABLE public.artworks (
    id uuid NOT NULL,
    locale character varying(15) NOT NULL,
    slug character varying(160) NOT NULL,
    title character varying(200) NOT NULL,
    description text NOT NULL,
    image_url text,
    image_alt character varying(300),
    object_key character varying(1024),
    medium character varying(160),
    dimensions character varying(120),
    year integer,
    price_minor integer,
    currency character(3),
    is_available boolean DEFAULT true NOT NULL,
    display_order integer DEFAULT 0 NOT NULL,
    status public."ContentStatus" DEFAULT 'DRAFT'::public."ContentStatus" NOT NULL,
    published_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    availability_status public."AvailabilityStatus" DEFAULT 'ON_REQUEST'::public."AvailabilityStatus" NOT NULL,
    collection_id uuid,
    seo_canonical_path character varying(2048),
    seo_description character varying(170),
    seo_no_index boolean DEFAULT false NOT NULL,
    seo_title character varying(70),
    version integer DEFAULT 1 NOT NULL,
    translation_group_id uuid DEFAULT gen_random_uuid() NOT NULL,
    CONSTRAINT artworks_display_order_check CHECK ((display_order >= 0)),
    CONSTRAINT artworks_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text]))),
    CONSTRAINT artworks_price_check CHECK ((((price_minor IS NULL) AND (currency IS NULL)) OR ((price_minor >= 0) AND (currency IS NOT NULL)))),
    CONSTRAINT artworks_publication_check CHECK (((status <> 'PUBLISHED'::public."ContentStatus") OR (published_at IS NOT NULL))),
    CONSTRAINT artworks_v2_version_check CHECK ((version >= 1)),
    CONSTRAINT artworks_year_check CHECK (((year IS NULL) OR ((year >= 1000) AND (year <= 3000))))
);
--> statement-breakpoint
CREATE TABLE public.audit_events (
    id uuid NOT NULL,
    actor_user_id uuid,
    action character varying(120) NOT NULL,
    entity_type character varying(120) NOT NULL,
    entity_id character varying(160),
    request_id character varying(160),
    ip_hash character varying(128),
    user_agent character varying(1000),
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE public.auth_rate_limits (
    action character varying(120) NOT NULL,
    key character(64) NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    window_start timestamp(3) without time zone NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    CONSTRAINT auth_rate_limits_attempts_check CHECK ((attempts >= 0)),
    CONSTRAINT auth_rate_limits_key_check CHECK ((key ~ '^[a-f0-9]{64}$'::text))
);
--> statement-breakpoint
CREATE TABLE public.collections (
    id uuid NOT NULL,
    locale character varying(15) NOT NULL,
    slug character varying(160) NOT NULL,
    title character varying(200) NOT NULL,
    description text NOT NULL,
    seo_title character varying(70) NOT NULL,
    seo_description character varying(170) NOT NULL,
    seo_canonical_path character varying(2048) NOT NULL,
    seo_no_index boolean DEFAULT false NOT NULL,
    display_order integer DEFAULT 0 NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    status public."ContentStatus" DEFAULT 'DRAFT'::public."ContentStatus" NOT NULL,
    published_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    translation_group_id uuid DEFAULT gen_random_uuid() NOT NULL,
    CONSTRAINT collections_display_order_check CHECK ((display_order >= 0)),
    CONSTRAINT collections_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text]))),
    CONSTRAINT collections_publication_check CHECK (((status <> 'PUBLISHED'::public."ContentStatus") OR (published_at IS NOT NULL))),
    CONSTRAINT collections_slug_check CHECK (((slug)::text ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text)),
    CONSTRAINT collections_version_check CHECK ((version >= 1))
);
--> statement-breakpoint
CREATE TABLE public.contact_info (
    id uuid NOT NULL,
    locale character varying(15) NOT NULL,
    email character varying(320) NOT NULL,
    phone character varying(40) NOT NULL,
    address character varying(500) NOT NULL,
    working_hours character varying(300),
    map_embed_url text,
    instagram_url text,
    is_primary boolean DEFAULT false NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    CONSTRAINT contact_info_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])))
);
--> statement-breakpoint
CREATE TABLE public.content_media_placements (
    id uuid NOT NULL,
    entity_type public."EditorialEntityType" NOT NULL,
    entity_id uuid NOT NULL,
    media_object_id uuid NOT NULL,
    role public."MediaPlacementRole" NOT NULL,
    crop public."MediaPlacementCrop" DEFAULT 'ORIGINAL'::public."MediaPlacementCrop" NOT NULL,
    alt_text character varying(300) NOT NULL,
    caption character varying(1000),
    credit character varying(300),
    focal_point jsonb,
    display_order integer DEFAULT 0 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    CONSTRAINT content_media_placements_alt_text_check CHECK ((length(btrim((alt_text)::text)) >= 5)),
    CONSTRAINT content_media_placements_display_order_check CHECK ((display_order >= 0)),
    CONSTRAINT content_media_placements_focal_point_check CHECK (((focal_point IS NULL) OR (jsonb_typeof(focal_point) = 'object'::text)))
);
--> statement-breakpoint
CREATE TABLE public.content_revisions (
    id uuid NOT NULL,
    entity_type public."EditorialEntityType" NOT NULL,
    entity_id uuid NOT NULL,
    locale character varying(15) NOT NULL,
    version integer NOT NULL,
    operation public."ContentRevisionOperation" NOT NULL,
    snapshot jsonb NOT NULL,
    source_revision_id uuid,
    actor_user_id uuid,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT content_revisions_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text]))),
    CONSTRAINT content_revisions_restore_source_check CHECK (((operation <> 'RESTORE'::public."ContentRevisionOperation") OR (source_revision_id IS NOT NULL))),
    CONSTRAINT content_revisions_version_check CHECK ((version >= 1))
);
--> statement-breakpoint
CREATE TABLE public.email_webhook_events (
    id uuid NOT NULL,
    provider character varying(40) NOT NULL,
    external_id character varying(200) NOT NULL,
    event_type character varying(120) NOT NULL,
    provider_message_id character varying(160) NOT NULL,
    occurred_at timestamp(3) without time zone NOT NULL,
    processed_at timestamp(3) without time zone NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE public.exhibition_artworks (
    exhibition_id uuid NOT NULL,
    artwork_id uuid NOT NULL,
    display_order integer DEFAULT 0 NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT exhibition_artworks_display_order_check CHECK ((display_order >= 0))
);
--> statement-breakpoint
CREATE TABLE public.exhibitions (
    id uuid NOT NULL,
    locale character varying(15) NOT NULL,
    slug character varying(160) NOT NULL,
    title character varying(200) NOT NULL,
    subtitle character varying(300),
    body text NOT NULL,
    venue character varying(240),
    city character varying(160),
    country character varying(160),
    starts_at timestamp(3) without time zone NOT NULL,
    ends_at timestamp(3) without time zone,
    seo_title character varying(70) NOT NULL,
    seo_description character varying(170) NOT NULL,
    seo_canonical_path character varying(2048) NOT NULL,
    seo_no_index boolean DEFAULT false NOT NULL,
    display_order integer DEFAULT 0 NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    status public."ContentStatus" DEFAULT 'DRAFT'::public."ContentStatus" NOT NULL,
    published_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    translation_group_id uuid DEFAULT gen_random_uuid() NOT NULL,
    CONSTRAINT exhibitions_dates_check CHECK (((ends_at IS NULL) OR (ends_at >= starts_at))),
    CONSTRAINT exhibitions_display_order_check CHECK ((display_order >= 0)),
    CONSTRAINT exhibitions_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text]))),
    CONSTRAINT exhibitions_publication_check CHECK (((status <> 'PUBLISHED'::public."ContentStatus") OR (published_at IS NOT NULL))),
    CONSTRAINT exhibitions_slug_check CHECK (((slug)::text ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text)),
    CONSTRAINT exhibitions_version_check CHECK ((version >= 1))
);
--> statement-breakpoint
CREATE TABLE public.feedback (
    id uuid NOT NULL,
    name character varying(120) NOT NULL,
    email character varying(320) NOT NULL,
    subject character varying(200) NOT NULL,
    message text NOT NULL,
    locale character varying(15) NOT NULL,
    rating integer,
    source character varying(80) DEFAULT 'contact-form'::character varying NOT NULL,
    status public."FeedbackStatus" DEFAULT 'NEW'::public."FeedbackStatus" NOT NULL,
    privacy_accepted_at timestamp(3) without time zone NOT NULL,
    purge_after timestamp(3) without time zone,
    resolved_at timestamp(3) without time zone,
    resolved_by_user_id uuid,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    CONSTRAINT feedback_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text]))),
    CONSTRAINT feedback_rating_check CHECK (((rating IS NULL) OR ((rating >= 1) AND (rating <= 5)))),
    CONSTRAINT feedback_resolution_check CHECK ((((status = 'RESOLVED'::public."FeedbackStatus") AND (resolved_at IS NOT NULL)) OR (status <> 'RESOLVED'::public."FeedbackStatus")))
);
--> statement-breakpoint
CREATE TABLE public.inquiries (
    id uuid NOT NULL,
    submission_id uuid NOT NULL,
    type public."InquiryType" NOT NULL,
    status public."InquiryStatus" DEFAULT 'NEW'::public."InquiryStatus" NOT NULL,
    locale character varying(15) NOT NULL,
    name character varying(120) NOT NULL,
    email character varying(320) NOT NULL,
    phone character varying(40),
    source character varying(80) NOT NULL,
    abuse_key_hash character(64) NOT NULL,
    consented_at timestamp(3) without time zone NOT NULL,
    privacy_notice_version character varying(40) NOT NULL,
    subject character varying(200),
    message text,
    brief text,
    preferred_timeline character varying(300),
    preferred_dates date[] DEFAULT ARRAY[]::date[] NOT NULL,
    attendees integer,
    related_artwork_id uuid,
    related_artwork_title character varying(200),
    related_artwork_slug character varying(160),
    related_artwork_year integer,
    related_artwork_locale character varying(15),
    labels text[] DEFAULT ARRAY[]::text[] NOT NULL,
    erase_personal_data_after timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    CONSTRAINT inquiries_abuse_key_hash_check CHECK ((abuse_key_hash ~ '^[0-9a-f]{64}$'::text)),
    CONSTRAINT inquiries_attendees_check CHECK (((attendees IS NULL) OR ((attendees >= 1) AND (attendees <= 50)))),
    CONSTRAINT inquiries_labels_check CHECK ((cardinality(labels) <= 20)),
    CONSTRAINT inquiries_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text]))),
    CONSTRAINT inquiries_preferred_dates_check CHECK ((cardinality(preferred_dates) <= 3)),
    CONSTRAINT inquiries_related_artwork_snapshot_check CHECK ((((related_artwork_title IS NULL) AND (related_artwork_slug IS NULL) AND (related_artwork_year IS NULL) AND (related_artwork_locale IS NULL)) OR ((related_artwork_title IS NOT NULL) AND (related_artwork_slug IS NOT NULL) AND COALESCE(((related_artwork_locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])), false)))),
    CONSTRAINT inquiries_related_artwork_year_check CHECK (((related_artwork_year IS NULL) OR ((related_artwork_year >= 1000) AND (related_artwork_year <= 3000)))),
    CONSTRAINT inquiries_retention_check CHECK (((erase_personal_data_after IS NULL) OR (erase_personal_data_after > created_at))),
    CONSTRAINT inquiries_type_details_check CHECK ((((type = 'AVAILABILITY'::public."InquiryType") AND (related_artwork_title IS NOT NULL)) OR ((type = 'COMMISSION'::public."InquiryType") AND COALESCE((length(btrim(brief)) > 0), false)) OR ((type = 'PRIVATE_VIEWING'::public."InquiryType") AND ((cardinality(preferred_dates) >= 1) AND (cardinality(preferred_dates) <= 3))) OR ((type = ANY (ARRAY['COLLECTOR'::public."InquiryType", 'GENERAL'::public."InquiryType"])) AND COALESCE((length(btrim((subject)::text)) > 0), false) AND COALESCE((length(btrim(message)) > 0), false))))
);
--> statement-breakpoint
CREATE TABLE public.inquiry_internal_notes (
    id uuid NOT NULL,
    inquiry_id uuid NOT NULL,
    body text NOT NULL,
    author_user_id uuid,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT inquiry_internal_notes_body_check CHECK ((length(btrim(body)) > 0))
);
--> statement-breakpoint
CREATE TABLE public.instagram_posts (
    id uuid NOT NULL,
    instagram_media_id text NOT NULL,
    shortcode text NOT NULL,
    username text NOT NULL,
    owner_username text,
    caption text,
    media_type text NOT NULL,
    source_permalink text NOT NULL,
    source_display_url text NOT NULL,
    thumbnail_url text,
    alt_text text,
    posted_at timestamp(3) without time zone,
    display_order integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    is_pinned boolean DEFAULT false NOT NULL,
    raw_payload jsonb NOT NULL,
    synced_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    media_object_id uuid
);
--> statement-breakpoint
CREATE TABLE public.journal_entries (
    id uuid NOT NULL,
    locale character varying(15) NOT NULL,
    slug character varying(160) NOT NULL,
    title character varying(200) NOT NULL,
    excerpt text NOT NULL,
    body text NOT NULL,
    seo_title character varying(70) NOT NULL,
    seo_description character varying(170) NOT NULL,
    seo_canonical_path character varying(2048) NOT NULL,
    seo_no_index boolean DEFAULT false NOT NULL,
    display_order integer DEFAULT 0 NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    status public."ContentStatus" DEFAULT 'DRAFT'::public."ContentStatus" NOT NULL,
    published_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    translation_group_id uuid DEFAULT gen_random_uuid() NOT NULL,
    CONSTRAINT journal_entries_display_order_check CHECK ((display_order >= 0)),
    CONSTRAINT journal_entries_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text]))),
    CONSTRAINT journal_entries_publication_check CHECK (((status <> 'PUBLISHED'::public."ContentStatus") OR (published_at IS NOT NULL))),
    CONSTRAINT journal_entries_slug_check CHECK (((slug)::text ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text)),
    CONSTRAINT journal_entries_version_check CHECK ((version >= 1))
);
--> statement-breakpoint
CREATE TABLE public.media_folders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    parent_id uuid,
    name character varying(120) NOT NULL,
    normalized_name character varying(120) NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    created_by_id uuid,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE public.media_objects (
    id uuid NOT NULL,
    provider character varying(32) DEFAULT 'garage'::character varying NOT NULL,
    object_key character varying(1024) NOT NULL,
    filename character varying(255) NOT NULL,
    original_filename character varying(255) NOT NULL,
    mime_type character varying(127) NOT NULL,
    size_bytes integer NOT NULL,
    checksum_sha256 character(64) NOT NULL,
    width integer,
    height integer,
    visibility public."MediaVisibility" DEFAULT 'PRIVATE'::public."MediaVisibility" NOT NULL,
    status public."MediaStatus" DEFAULT 'UPLOADING'::public."MediaStatus" NOT NULL,
    uploaded_by_user_id uuid,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    folder_id uuid,
    display_name character varying(255) NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    CONSTRAINT media_objects_checksum_check CHECK ((checksum_sha256 ~ '^[a-f0-9]{64}$'::text)),
    CONSTRAINT media_objects_dimensions_check CHECK ((((width IS NULL) OR (width > 0)) AND ((height IS NULL) OR (height > 0)))),
    CONSTRAINT media_objects_provider_check CHECK (((provider)::text = 'garage'::text)),
    CONSTRAINT media_objects_size_check CHECK ((size_bytes >= 0))
);
--> statement-breakpoint
CREATE TABLE public.memories (
    id uuid NOT NULL,
    locale character varying(15) NOT NULL,
    slug character varying(160) NOT NULL,
    title character varying(160) NOT NULL,
    description text NOT NULL,
    image_url text NOT NULL,
    image_alt character varying(300) NOT NULL,
    object_key character varying(1024),
    captured_at date,
    display_order integer DEFAULT 0 NOT NULL,
    status public."ContentStatus" DEFAULT 'DRAFT'::public."ContentStatus" NOT NULL,
    published_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    CONSTRAINT memories_display_order_check CHECK ((display_order >= 0)),
    CONSTRAINT memories_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text]))),
    CONSTRAINT memories_publication_check CHECK (((status <> 'PUBLISHED'::public."ContentStatus") OR (published_at IS NOT NULL)))
);
--> statement-breakpoint
CREATE TABLE public.news_articles (
    id uuid NOT NULL,
    locale character varying(15) NOT NULL,
    slug character varying(160) NOT NULL,
    title character varying(200) NOT NULL,
    subtitle character varying(300),
    excerpt text NOT NULL,
    body text NOT NULL,
    image_url text,
    image_alt character varying(300),
    object_key character varying(1024),
    event_at timestamp(3) without time zone,
    location character varying(200),
    address character varying(300),
    note character varying(500),
    source_url text,
    category public."NewsCategory" DEFAULT 'NEWS'::public."NewsCategory" NOT NULL,
    display_order integer DEFAULT 0 NOT NULL,
    status public."ContentStatus" DEFAULT 'DRAFT'::public."ContentStatus" NOT NULL,
    published_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    CONSTRAINT news_articles_display_order_check CHECK ((display_order >= 0)),
    CONSTRAINT news_articles_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text]))),
    CONSTRAINT news_articles_publication_check CHECK (((status <> 'PUBLISHED'::public."ContentStatus") OR (published_at IS NOT NULL)))
);
--> statement-breakpoint
CREATE TABLE public.newsletter_subscribers (
    id uuid NOT NULL,
    email character varying(320) NOT NULL,
    locale character varying(15) NOT NULL,
    source character varying(80) NOT NULL,
    status public."NewsletterStatus" DEFAULT 'PENDING'::public."NewsletterStatus" NOT NULL,
    consented_at timestamp(3) without time zone NOT NULL,
    confirmed_at timestamp(3) without time zone,
    unsubscribed_at timestamp(3) without time zone,
    confirmation_token_hash character varying(128),
    unsubscribe_token_hash character varying(128),
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    CONSTRAINT newsletter_subscribers_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text])))
);
--> statement-breakpoint
CREATE TABLE public.outbox_jobs (
    id uuid NOT NULL,
    type character varying(120) NOT NULL,
    payload jsonb NOT NULL,
    idempotency_key character varying(200) NOT NULL,
    status public."OutboxStatus" DEFAULT 'PENDING'::public."OutboxStatus" NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    max_attempts integer DEFAULT 10 NOT NULL,
    available_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    locked_at timestamp(3) without time zone,
    locked_by character varying(160),
    last_error text,
    completed_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    CONSTRAINT outbox_jobs_attempts_check CHECK (((attempts >= 0) AND (max_attempts > 0) AND (attempts <= max_attempts)))
);
--> statement-breakpoint
CREATE TABLE public.pages (
    id uuid NOT NULL,
    locale character varying(15) NOT NULL,
    slug character varying(160) NOT NULL,
    title character varying(200) NOT NULL,
    eyebrow character varying(120),
    body text NOT NULL,
    seo_title character varying(70) NOT NULL,
    seo_description character varying(170) NOT NULL,
    seo_canonical_path character varying(2048) NOT NULL,
    seo_no_index boolean DEFAULT false NOT NULL,
    display_order integer DEFAULT 0 NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    status public."ContentStatus" DEFAULT 'DRAFT'::public."ContentStatus" NOT NULL,
    published_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    translation_group_id uuid DEFAULT gen_random_uuid() NOT NULL,
    CONSTRAINT pages_display_order_check CHECK ((display_order >= 0)),
    CONSTRAINT pages_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text]))),
    CONSTRAINT pages_publication_check CHECK (((status <> 'PUBLISHED'::public."ContentStatus") OR (published_at IS NOT NULL))),
    CONSTRAINT pages_slug_check CHECK (((slug)::text ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text)),
    CONSTRAINT pages_version_check CHECK ((version >= 1))
);
--> statement-breakpoint
CREATE TABLE public.press_items (
    id uuid NOT NULL,
    locale character varying(15) NOT NULL,
    title character varying(200) NOT NULL,
    subtitle character varying(300),
    description text NOT NULL,
    content text,
    image_url text,
    image_alt character varying(300),
    object_key character varying(1024),
    outlet character varying(200) NOT NULL,
    source_url text NOT NULL,
    published_on date,
    category public."PressCategory" NOT NULL,
    display_order integer DEFAULT 0 NOT NULL,
    status public."ContentStatus" DEFAULT 'DRAFT'::public."ContentStatus" NOT NULL,
    published_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    seo_canonical_path character varying(2048),
    seo_description character varying(170),
    seo_no_index boolean DEFAULT false NOT NULL,
    seo_title character varying(70),
    slug character varying(160) NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    translation_group_id uuid DEFAULT gen_random_uuid() NOT NULL,
    CONSTRAINT press_items_display_order_check CHECK ((display_order >= 0)),
    CONSTRAINT press_items_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text]))),
    CONSTRAINT press_items_publication_check CHECK (((status <> 'PUBLISHED'::public."ContentStatus") OR (published_at IS NOT NULL))),
    CONSTRAINT press_items_slug_check CHECK (((slug)::text ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::text)),
    CONSTRAINT press_items_version_check CHECK ((version >= 1))
);
--> statement-breakpoint
CREATE TABLE public.sessions (
    id text NOT NULL,
    "sessionToken" text NOT NULL,
    "userId" uuid NOT NULL,
    expires timestamp(3) without time zone NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE public.site_locales (
    code character varying(15) NOT NULL,
    english_name character varying(80) NOT NULL,
    native_name character varying(80) NOT NULL,
    direction public."TextDirection" DEFAULT 'LTR'::public."TextDirection" NOT NULL,
    status public."SiteLocaleStatus" DEFAULT 'DRAFT'::public."SiteLocaleStatus" NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_by_id uuid,
    updated_by_id uuid,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE public.socials (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    platform text NOT NULL,
    url text NOT NULL,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE public.testimonials (
    id uuid NOT NULL,
    locale character varying(15) NOT NULL,
    name character varying(120) NOT NULL,
    title character varying(180) NOT NULL,
    company character varying(150),
    location character varying(150),
    quote text NOT NULL,
    avatar_url text,
    avatar_alt character varying(300),
    object_key character varying(1024),
    category public."TestimonialCategory" NOT NULL,
    source_url text,
    display_order integer DEFAULT 0 NOT NULL,
    status public."ContentStatus" DEFAULT 'DRAFT'::public."ContentStatus" NOT NULL,
    published_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    CONSTRAINT testimonials_display_order_check CHECK ((display_order >= 0)),
    CONSTRAINT testimonials_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text]))),
    CONSTRAINT testimonials_publication_check CHECK (((status <> 'PUBLISHED'::public."ContentStatus") OR (published_at IS NOT NULL)))
);
--> statement-breakpoint
CREATE TABLE public.ui_translation_overrides (
    id uuid NOT NULL,
    locale character varying(15) NOT NULL,
    key character varying(300) NOT NULL,
    value text NOT NULL,
    updated_by_user_id uuid,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    CONSTRAINT ui_translation_overrides_key_check CHECK (((char_length((key)::text) >= 1) AND (char_length((key)::text) <= 300))),
    CONSTRAINT ui_translation_overrides_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text]))),
    CONSTRAINT ui_translation_overrides_value_check CHECK (((char_length(btrim(value)) >= 1) AND (char_length(btrim(value)) <= 5000)))
);
--> statement-breakpoint
CREATE TABLE public.users (
    id uuid NOT NULL,
    name text,
    email text,
    email_verified timestamp(3) without time zone,
    image text,
    role public."UserRole" DEFAULT 'USER'::public."UserRole" NOT NULL,
    phone text,
    address text,
    bio text,
    website text,
    twitter text,
    instagram text,
    linkedin text,
    github text,
    working_hours text,
    map_embed_url text,
    years_experience integer DEFAULT 0 NOT NULL,
    artworks_count integer DEFAULT 0 NOT NULL,
    exhibitions_count integer DEFAULT 0 NOT NULL,
    last_sign_in_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    session_version integer DEFAULT 0 NOT NULL,
    studio_status public."StudioAccountStatus" DEFAULT 'ACTIVE'::public."StudioAccountStatus" NOT NULL,
    invited_at timestamp(3) without time zone,
    accepted_at timestamp(3) without time zone,
    suspended_at timestamp(3) without time zone,
    invited_by_user_id uuid
);
--> statement-breakpoint
CREATE TABLE public.verification_tokens (
    identifier text NOT NULL,
    token text NOT NULL,
    expires timestamp(3) without time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE public.workshop_items (
    id uuid NOT NULL,
    locale character varying(15) NOT NULL,
    slug character varying(160) NOT NULL,
    title character varying(200) NOT NULL,
    description text NOT NULL,
    image_url text,
    image_alt character varying(300),
    object_key character varying(1024),
    starts_at timestamp(3) without time zone,
    ends_at timestamp(3) without time zone,
    location character varying(200),
    registration_url text,
    display_order integer DEFAULT 0 NOT NULL,
    status public."ContentStatus" DEFAULT 'DRAFT'::public."ContentStatus" NOT NULL,
    published_at timestamp(3) without time zone,
    created_at timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp(3) without time zone NOT NULL,
    CONSTRAINT workshop_items_dates_check CHECK (((starts_at IS NULL) OR (ends_at IS NULL) OR (ends_at > starts_at))),
    CONSTRAINT workshop_items_display_order_check CHECK ((display_order >= 0)),
    CONSTRAINT workshop_items_locale_check CHECK (((locale)::text = ANY (ARRAY[('en'::character varying)::text, ('tr'::character varying)::text, ('ru'::character varying)::text, ('ky'::character varying)::text]))),
    CONSTRAINT workshop_items_publication_check CHECK (((status <> 'PUBLISHED'::public."ContentStatus") OR (published_at IS NOT NULL)))
);
--> statement-breakpoint
ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.artist_stats
    ADD CONSTRAINT artist_stats_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.artworks
    ADD CONSTRAINT artworks_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.audit_events
    ADD CONSTRAINT audit_events_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.auth_rate_limits
    ADD CONSTRAINT auth_rate_limits_pkey PRIMARY KEY (action, key);
--> statement-breakpoint
ALTER TABLE ONLY public.collections
    ADD CONSTRAINT collections_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.contact_info
    ADD CONSTRAINT contact_info_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.content_media_placements
    ADD CONSTRAINT content_media_placements_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.content_revisions
    ADD CONSTRAINT content_revisions_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.email_webhook_events
    ADD CONSTRAINT email_webhook_events_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.exhibition_artworks
    ADD CONSTRAINT exhibition_artworks_pkey PRIMARY KEY (exhibition_id, artwork_id);
--> statement-breakpoint
ALTER TABLE ONLY public.exhibitions
    ADD CONSTRAINT exhibitions_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.inquiries
    ADD CONSTRAINT inquiries_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.inquiry_internal_notes
    ADD CONSTRAINT inquiry_internal_notes_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.instagram_posts
    ADD CONSTRAINT instagram_posts_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.journal_entries
    ADD CONSTRAINT journal_entries_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.media_folders
    ADD CONSTRAINT media_folders_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.media_objects
    ADD CONSTRAINT media_objects_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.memories
    ADD CONSTRAINT memories_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.news_articles
    ADD CONSTRAINT news_articles_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.newsletter_subscribers
    ADD CONSTRAINT newsletter_subscribers_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.outbox_jobs
    ADD CONSTRAINT outbox_jobs_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.pages
    ADD CONSTRAINT pages_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.press_items
    ADD CONSTRAINT press_items_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.site_locales
    ADD CONSTRAINT site_locales_pkey PRIMARY KEY (code);
--> statement-breakpoint
ALTER TABLE ONLY public.socials
    ADD CONSTRAINT socials_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.testimonials
    ADD CONSTRAINT testimonials_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.ui_translation_overrides
    ADD CONSTRAINT ui_translation_overrides_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);
--> statement-breakpoint
ALTER TABLE ONLY public.workshop_items
    ADD CONSTRAINT workshop_items_pkey PRIMARY KEY (id);
--> statement-breakpoint
CREATE UNIQUE INDEX "accounts_provider_providerAccountId_key" ON public.accounts USING btree (provider, "providerAccountId");
--> statement-breakpoint
CREATE INDEX "accounts_userId_idx" ON public.accounts USING btree ("userId");
--> statement-breakpoint
CREATE INDEX artist_stats_locale_status_display_order_idx ON public.artist_stats USING btree (locale, status, display_order);
--> statement-breakpoint
CREATE INDEX artist_stats_status_published_at_idx ON public.artist_stats USING btree (status, published_at);
--> statement-breakpoint
CREATE INDEX artworks_collection_id_locale_status_display_order_idx ON public.artworks USING btree (collection_id, locale, status, display_order);
--> statement-breakpoint
CREATE UNIQUE INDEX artworks_locale_slug_key ON public.artworks USING btree (locale, slug);
--> statement-breakpoint
CREATE INDEX artworks_locale_status_display_order_idx ON public.artworks USING btree (locale, status, display_order);
--> statement-breakpoint
CREATE INDEX artworks_status_published_at_idx ON public.artworks USING btree (status, published_at);
--> statement-breakpoint
CREATE UNIQUE INDEX artworks_translation_group_id_locale_key ON public.artworks USING btree (translation_group_id, locale);
--> statement-breakpoint
CREATE INDEX audit_events_action_created_at_idx ON public.audit_events USING btree (action, created_at);
--> statement-breakpoint
CREATE INDEX audit_events_actor_user_id_created_at_idx ON public.audit_events USING btree (actor_user_id, created_at);
--> statement-breakpoint
CREATE INDEX audit_events_entity_type_entity_id_created_at_idx ON public.audit_events USING btree (entity_type, entity_id, created_at);
--> statement-breakpoint
CREATE INDEX auth_rate_limits_window_start_idx ON public.auth_rate_limits USING btree (window_start);
--> statement-breakpoint
CREATE UNIQUE INDEX collections_locale_slug_key ON public.collections USING btree (locale, slug);
--> statement-breakpoint
CREATE INDEX collections_locale_status_display_order_idx ON public.collections USING btree (locale, status, display_order);
--> statement-breakpoint
CREATE INDEX collections_status_published_at_idx ON public.collections USING btree (status, published_at);
--> statement-breakpoint
CREATE UNIQUE INDEX collections_translation_group_id_locale_key ON public.collections USING btree (translation_group_id, locale);
--> statement-breakpoint
CREATE INDEX contact_info_is_primary_idx ON public.contact_info USING btree (is_primary);
--> statement-breakpoint
CREATE UNIQUE INDEX contact_info_locale_key ON public.contact_info USING btree (locale);
--> statement-breakpoint
CREATE UNIQUE INDEX content_media_placements_entity_type_entity_id_display_orde_key ON public.content_media_placements USING btree (entity_type, entity_id, display_order);
--> statement-breakpoint
CREATE INDEX content_media_placements_entity_type_entity_id_role_idx ON public.content_media_placements USING btree (entity_type, entity_id, role);
--> statement-breakpoint
CREATE INDEX content_media_placements_media_object_id_idx ON public.content_media_placements USING btree (media_object_id);
--> statement-breakpoint
CREATE INDEX content_revisions_actor_user_id_created_at_idx ON public.content_revisions USING btree (actor_user_id, created_at);
--> statement-breakpoint
CREATE INDEX content_revisions_entity_type_entity_id_created_at_idx ON public.content_revisions USING btree (entity_type, entity_id, created_at);
--> statement-breakpoint
CREATE UNIQUE INDEX content_revisions_entity_type_entity_id_version_key ON public.content_revisions USING btree (entity_type, entity_id, version);
--> statement-breakpoint
CREATE INDEX content_revisions_source_revision_id_idx ON public.content_revisions USING btree (source_revision_id);
--> statement-breakpoint
CREATE INDEX email_webhook_events_event_type_occurred_at_idx ON public.email_webhook_events USING btree (event_type, occurred_at);
--> statement-breakpoint
CREATE UNIQUE INDEX email_webhook_events_provider_external_id_key ON public.email_webhook_events USING btree (provider, external_id);
--> statement-breakpoint
CREATE INDEX email_webhook_events_provider_message_id_idx ON public.email_webhook_events USING btree (provider_message_id);
--> statement-breakpoint
CREATE INDEX exhibition_artworks_artwork_id_idx ON public.exhibition_artworks USING btree (artwork_id);
--> statement-breakpoint
CREATE INDEX exhibition_artworks_exhibition_id_display_order_idx ON public.exhibition_artworks USING btree (exhibition_id, display_order);
--> statement-breakpoint
CREATE UNIQUE INDEX exhibitions_locale_slug_key ON public.exhibitions USING btree (locale, slug);
--> statement-breakpoint
CREATE INDEX exhibitions_locale_status_display_order_idx ON public.exhibitions USING btree (locale, status, display_order);
--> statement-breakpoint
CREATE INDEX exhibitions_starts_at_ends_at_idx ON public.exhibitions USING btree (starts_at, ends_at);
--> statement-breakpoint
CREATE INDEX exhibitions_status_published_at_idx ON public.exhibitions USING btree (status, published_at);
--> statement-breakpoint
CREATE UNIQUE INDEX exhibitions_translation_group_id_locale_key ON public.exhibitions USING btree (translation_group_id, locale);
--> statement-breakpoint
CREATE INDEX feedback_email_created_at_idx ON public.feedback USING btree (email, created_at);
--> statement-breakpoint
CREATE INDEX feedback_purge_after_idx ON public.feedback USING btree (purge_after);
--> statement-breakpoint
CREATE INDEX feedback_status_created_at_idx ON public.feedback USING btree (status, created_at);
--> statement-breakpoint
CREATE INDEX inquiries_abuse_key_hash_created_at_idx ON public.inquiries USING btree (abuse_key_hash, created_at);
--> statement-breakpoint
CREATE INDEX inquiries_email_created_at_idx ON public.inquiries USING btree (email, created_at);
--> statement-breakpoint
CREATE INDEX inquiries_erase_personal_data_after_idx ON public.inquiries USING btree (erase_personal_data_after);
--> statement-breakpoint
CREATE INDEX inquiries_labels_idx ON public.inquiries USING gin (labels);
--> statement-breakpoint
CREATE INDEX inquiries_related_artwork_id_created_at_idx ON public.inquiries USING btree (related_artwork_id, created_at);
--> statement-breakpoint
CREATE INDEX inquiries_status_created_at_idx ON public.inquiries USING btree (status, created_at);
--> statement-breakpoint
CREATE UNIQUE INDEX inquiries_submission_id_key ON public.inquiries USING btree (submission_id);
--> statement-breakpoint
CREATE INDEX inquiries_type_status_created_at_idx ON public.inquiries USING btree (type, status, created_at);
--> statement-breakpoint
CREATE INDEX inquiry_internal_notes_author_user_id_created_at_idx ON public.inquiry_internal_notes USING btree (author_user_id, created_at);
--> statement-breakpoint
CREATE INDEX inquiry_internal_notes_inquiry_id_created_at_idx ON public.inquiry_internal_notes USING btree (inquiry_id, created_at);
--> statement-breakpoint
CREATE UNIQUE INDEX instagram_posts_instagram_media_id_key ON public.instagram_posts USING btree (instagram_media_id);
--> statement-breakpoint
CREATE INDEX instagram_posts_is_active_display_order_idx ON public.instagram_posts USING btree (is_active, display_order);
--> statement-breakpoint
CREATE UNIQUE INDEX instagram_posts_media_object_id_key ON public.instagram_posts USING btree (media_object_id);
--> statement-breakpoint
CREATE UNIQUE INDEX instagram_posts_shortcode_key ON public.instagram_posts USING btree (shortcode);
--> statement-breakpoint
CREATE INDEX instagram_posts_username_is_active_posted_at_idx ON public.instagram_posts USING btree (username, is_active, posted_at);
--> statement-breakpoint
CREATE UNIQUE INDEX journal_entries_locale_slug_key ON public.journal_entries USING btree (locale, slug);
--> statement-breakpoint
CREATE INDEX journal_entries_locale_status_display_order_idx ON public.journal_entries USING btree (locale, status, display_order);
--> statement-breakpoint
CREATE INDEX journal_entries_status_published_at_idx ON public.journal_entries USING btree (status, published_at);
--> statement-breakpoint
CREATE UNIQUE INDEX journal_entries_translation_group_id_locale_key ON public.journal_entries USING btree (translation_group_id, locale);
--> statement-breakpoint
CREATE INDEX media_folders_created_by_id_idx ON public.media_folders USING btree (created_by_id);
--> statement-breakpoint
CREATE INDEX media_folders_parent_id_normalized_name_idx ON public.media_folders USING btree (parent_id, normalized_name);
--> statement-breakpoint
CREATE UNIQUE INDEX media_folders_parent_name_key ON public.media_folders USING btree (parent_id, normalized_name) NULLS NOT DISTINCT;
--> statement-breakpoint
CREATE INDEX media_objects_checksum_sha256_idx ON public.media_objects USING btree (checksum_sha256);
--> statement-breakpoint
CREATE INDEX media_objects_folder_id_created_at_idx ON public.media_objects USING btree (folder_id, created_at);
--> statement-breakpoint
CREATE UNIQUE INDEX media_objects_object_key_key ON public.media_objects USING btree (object_key);
--> statement-breakpoint
CREATE INDEX media_objects_status_created_at_idx ON public.media_objects USING btree (status, created_at);
--> statement-breakpoint
CREATE INDEX media_objects_visibility_status_idx ON public.media_objects USING btree (visibility, status);
--> statement-breakpoint
CREATE UNIQUE INDEX memories_locale_slug_key ON public.memories USING btree (locale, slug);
--> statement-breakpoint
CREATE INDEX memories_locale_status_display_order_idx ON public.memories USING btree (locale, status, display_order);
--> statement-breakpoint
CREATE INDEX memories_status_published_at_idx ON public.memories USING btree (status, published_at);
--> statement-breakpoint
CREATE INDEX news_articles_event_at_idx ON public.news_articles USING btree (event_at);
--> statement-breakpoint
CREATE UNIQUE INDEX news_articles_locale_slug_key ON public.news_articles USING btree (locale, slug);
--> statement-breakpoint
CREATE INDEX news_articles_locale_status_display_order_idx ON public.news_articles USING btree (locale, status, display_order);
--> statement-breakpoint
CREATE INDEX news_articles_status_published_at_idx ON public.news_articles USING btree (status, published_at);
--> statement-breakpoint
CREATE UNIQUE INDEX newsletter_subscribers_confirmation_token_hash_key ON public.newsletter_subscribers USING btree (confirmation_token_hash);
--> statement-breakpoint
CREATE UNIQUE INDEX newsletter_subscribers_email_key ON public.newsletter_subscribers USING btree (email);
--> statement-breakpoint
CREATE INDEX newsletter_subscribers_status_created_at_idx ON public.newsletter_subscribers USING btree (status, created_at);
--> statement-breakpoint
CREATE UNIQUE INDEX newsletter_subscribers_unsubscribe_token_hash_key ON public.newsletter_subscribers USING btree (unsubscribe_token_hash);
--> statement-breakpoint
CREATE UNIQUE INDEX outbox_jobs_idempotency_key_key ON public.outbox_jobs USING btree (idempotency_key);
--> statement-breakpoint
CREATE INDEX outbox_jobs_locked_at_idx ON public.outbox_jobs USING btree (locked_at);
--> statement-breakpoint
CREATE INDEX outbox_jobs_status_available_at_idx ON public.outbox_jobs USING btree (status, available_at);
--> statement-breakpoint
CREATE UNIQUE INDEX pages_locale_slug_key ON public.pages USING btree (locale, slug);
--> statement-breakpoint
CREATE INDEX pages_locale_status_display_order_idx ON public.pages USING btree (locale, status, display_order);
--> statement-breakpoint
CREATE INDEX pages_status_published_at_idx ON public.pages USING btree (status, published_at);
--> statement-breakpoint
CREATE UNIQUE INDEX pages_translation_group_id_locale_key ON public.pages USING btree (translation_group_id, locale);
--> statement-breakpoint
CREATE UNIQUE INDEX press_items_locale_slug_key ON public.press_items USING btree (locale, slug);
--> statement-breakpoint
CREATE INDEX press_items_locale_status_display_order_idx ON public.press_items USING btree (locale, status, display_order);
--> statement-breakpoint
CREATE INDEX press_items_status_published_at_idx ON public.press_items USING btree (status, published_at);
--> statement-breakpoint
CREATE UNIQUE INDEX press_items_translation_group_id_locale_key ON public.press_items USING btree (translation_group_id, locale);
--> statement-breakpoint
CREATE UNIQUE INDEX "sessions_sessionToken_key" ON public.sessions USING btree ("sessionToken");
--> statement-breakpoint
CREATE INDEX "sessions_userId_idx" ON public.sessions USING btree ("userId");
--> statement-breakpoint
CREATE INDEX site_locales_created_by_id_idx ON public.site_locales USING btree (created_by_id);
--> statement-breakpoint
CREATE UNIQUE INDEX site_locales_one_default_key ON public.site_locales USING btree (is_default) WHERE (is_default = true);
--> statement-breakpoint
CREATE INDEX site_locales_status_sort_order_idx ON public.site_locales USING btree (status, sort_order);
--> statement-breakpoint
CREATE INDEX site_locales_updated_by_id_idx ON public.site_locales USING btree (updated_by_id);
--> statement-breakpoint
CREATE INDEX socials_user_id_idx ON public.socials USING btree (user_id);
--> statement-breakpoint
CREATE INDEX testimonials_locale_status_display_order_idx ON public.testimonials USING btree (locale, status, display_order);
--> statement-breakpoint
CREATE INDEX testimonials_status_published_at_idx ON public.testimonials USING btree (status, published_at);
--> statement-breakpoint
CREATE INDEX ui_translation_overrides_key_idx ON public.ui_translation_overrides USING btree (key);
--> statement-breakpoint
CREATE UNIQUE INDEX ui_translation_overrides_locale_key_key ON public.ui_translation_overrides USING btree (locale, key);
--> statement-breakpoint
CREATE INDEX ui_translation_overrides_updated_by_user_id_idx ON public.ui_translation_overrides USING btree (updated_by_user_id);
--> statement-breakpoint
CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);
--> statement-breakpoint
CREATE INDEX users_invited_by_user_id_idx ON public.users USING btree (invited_by_user_id);
--> statement-breakpoint
CREATE INDEX users_studio_status_role_idx ON public.users USING btree (studio_status, role);
--> statement-breakpoint
CREATE UNIQUE INDEX verification_tokens_identifier_token_key ON public.verification_tokens USING btree (identifier, token);
--> statement-breakpoint
CREATE UNIQUE INDEX verification_tokens_token_key ON public.verification_tokens USING btree (token);
--> statement-breakpoint
CREATE UNIQUE INDEX workshop_items_locale_slug_key ON public.workshop_items USING btree (locale, slug);
--> statement-breakpoint
CREATE INDEX workshop_items_locale_status_display_order_idx ON public.workshop_items USING btree (locale, status, display_order);
--> statement-breakpoint
CREATE INDEX workshop_items_status_published_at_idx ON public.workshop_items USING btree (status, published_at);
--> statement-breakpoint
CREATE TRIGGER content_revisions_immutable BEFORE DELETE OR UPDATE ON public.content_revisions FOR EACH ROW EXECUTE FUNCTION public.prevent_content_revision_mutation();
--> statement-breakpoint
CREATE TRIGGER inquiry_internal_notes_append_only BEFORE UPDATE ON public.inquiry_internal_notes FOR EACH ROW EXECUTE FUNCTION public.prevent_inquiry_note_update();
--> statement-breakpoint
ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT "accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE ONLY public.artworks
    ADD CONSTRAINT artworks_collection_id_fkey FOREIGN KEY (collection_id) REFERENCES public.collections(id) ON UPDATE CASCADE ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE ONLY public.audit_events
    ADD CONSTRAINT audit_events_actor_user_id_fkey FOREIGN KEY (actor_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE ONLY public.content_media_placements
    ADD CONSTRAINT content_media_placements_media_object_id_fkey FOREIGN KEY (media_object_id) REFERENCES public.media_objects(id) ON UPDATE CASCADE ON DELETE RESTRICT;
--> statement-breakpoint
ALTER TABLE ONLY public.content_revisions
    ADD CONSTRAINT content_revisions_actor_user_id_fkey FOREIGN KEY (actor_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE ONLY public.content_revisions
    ADD CONSTRAINT content_revisions_source_revision_id_fkey FOREIGN KEY (source_revision_id) REFERENCES public.content_revisions(id) ON UPDATE CASCADE ON DELETE RESTRICT;
--> statement-breakpoint
ALTER TABLE ONLY public.exhibition_artworks
    ADD CONSTRAINT exhibition_artworks_artwork_id_fkey FOREIGN KEY (artwork_id) REFERENCES public.artworks(id) ON UPDATE CASCADE ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE ONLY public.exhibition_artworks
    ADD CONSTRAINT exhibition_artworks_exhibition_id_fkey FOREIGN KEY (exhibition_id) REFERENCES public.exhibitions(id) ON UPDATE CASCADE ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE ONLY public.feedback
    ADD CONSTRAINT feedback_resolved_by_user_id_fkey FOREIGN KEY (resolved_by_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE ONLY public.inquiries
    ADD CONSTRAINT inquiries_related_artwork_id_fkey FOREIGN KEY (related_artwork_id) REFERENCES public.artworks(id) ON UPDATE CASCADE ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE ONLY public.inquiry_internal_notes
    ADD CONSTRAINT inquiry_internal_notes_author_user_id_fkey FOREIGN KEY (author_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE ONLY public.inquiry_internal_notes
    ADD CONSTRAINT inquiry_internal_notes_inquiry_id_fkey FOREIGN KEY (inquiry_id) REFERENCES public.inquiries(id) ON UPDATE CASCADE ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE ONLY public.instagram_posts
    ADD CONSTRAINT instagram_posts_media_object_id_fkey FOREIGN KEY (media_object_id) REFERENCES public.media_objects(id) ON UPDATE CASCADE ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE ONLY public.media_folders
    ADD CONSTRAINT media_folders_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE ONLY public.media_folders
    ADD CONSTRAINT media_folders_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.media_folders(id) ON UPDATE CASCADE ON DELETE RESTRICT;
--> statement-breakpoint
ALTER TABLE ONLY public.media_objects
    ADD CONSTRAINT media_objects_folder_id_fkey FOREIGN KEY (folder_id) REFERENCES public.media_folders(id) ON UPDATE CASCADE ON DELETE RESTRICT;
--> statement-breakpoint
ALTER TABLE ONLY public.media_objects
    ADD CONSTRAINT media_objects_uploaded_by_user_id_fkey FOREIGN KEY (uploaded_by_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE ONLY public.site_locales
    ADD CONSTRAINT site_locales_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE ONLY public.site_locales
    ADD CONSTRAINT site_locales_updated_by_id_fkey FOREIGN KEY (updated_by_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE ONLY public.socials
    ADD CONSTRAINT socials_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE ONLY public.ui_translation_overrides
    ADD CONSTRAINT ui_translation_overrides_locale_fkey FOREIGN KEY (locale) REFERENCES public.site_locales(code) ON UPDATE CASCADE ON DELETE RESTRICT;
--> statement-breakpoint
ALTER TABLE ONLY public.ui_translation_overrides
    ADD CONSTRAINT ui_translation_overrides_updated_by_user_id_fkey FOREIGN KEY (updated_by_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;
--> statement-breakpoint
ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_invited_by_user_id_fkey FOREIGN KEY (invited_by_user_id) REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE SET NULL;
--> statement-breakpoint
INSERT INTO public."site_locales"
  ("code", "english_name", "native_name", "direction", "status", "is_default", "sort_order", "updated_at")
VALUES
  ('en', 'English', 'English', 'LTR', 'ACTIVE', true, 0, CURRENT_TIMESTAMP),
  ('tr', 'Turkish', 'Türkçe', 'LTR', 'ACTIVE', false, 1, CURRENT_TIMESTAMP),
  ('ru', 'Russian', 'Русский', 'LTR', 'ACTIVE', false, 2, CURRENT_TIMESTAMP),
  ('ky', 'Kyrgyz', 'Кыргызча', 'LTR', 'ACTIVE', false, 3, CURRENT_TIMESTAMP);
