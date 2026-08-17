import { sql } from 'drizzle-orm'
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'

export const publishers = pgTable(
  'publishers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: varchar('slug', { length: 120 }).notNull(),
    displayName: varchar('display_name', { length: 200 }).notNull(),
    githubId: varchar('github_id', { length: 32 }),
    githubLogin: varchar('github_login', { length: 120 }),
    avatarUrl: text('avatar_url'),
    role: varchar('role', { length: 30 }).default('publisher').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('publishers_slug_uidx').on(table.slug),
    uniqueIndex('publishers_github_id_uidx').on(table.githubId),
    uniqueIndex('publishers_github_login_uidx').on(table.githubLogin),
  ],
)

export const webSessions = pgTable(
  'web_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    publisherId: uuid('publisher_id')
      .notNull()
      .references(() => publishers.id, { onDelete: 'cascade' }),
    tokenHash: varchar('token_hash', { length: 64 }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('web_sessions_token_hash_uidx').on(table.tokenHash),
    index('web_sessions_expiry_idx').on(table.expiresAt),
  ],
)

export const plugins = pgTable(
  'plugins',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: varchar('slug', { length: 160 }).notNull(),
    packageName: varchar('package_name', { length: 240 }).notNull(),
    displayName: varchar('display_name', { length: 240 }).notNull(),
    summary: text('summary').notNull(),
    description: text('description').notNull(),
    publisherName: varchar('publisher_name', { length: 200 }).notNull(),
    icon: varchar('icon', { length: 80 }).default('shapes').notNull(),
    categories: jsonb('categories').$type<string[]>().default([]).notNull(),
    trustLevel: varchar('trust_level', { length: 40 })
      .default('community')
      .notNull(),
    featured: boolean('featured').default(false).notNull(),
    repository: text('repository').notNull(),
    homepage: text('homepage'),
    license: varchar('license', { length: 120 })
      .default('UNLICENSED')
      .notNull(),
    downloads: integer('downloads').default(0).notNull(),
    githubStars: integer('github_stars').default(0).notNull(),
    latestReleaseId: uuid('latest_release_id'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('plugins_slug_uidx').on(table.slug),
    uniqueIndex('plugins_package_name_uidx').on(table.packageName),
    index('plugins_updated_at_idx').on(table.updatedAt),
  ],
)

export const releases = pgTable(
  'releases',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    pluginId: uuid('plugin_id')
      .notNull()
      .references(() => plugins.id, { onDelete: 'cascade' }),
    version: varchar('version', { length: 120 }).notNull(),
    integrity: text('integrity').notNull(),
    tarballUrl: text('tarball_url'),
    packageManifest: jsonb('package_manifest')
      .$type<Record<string, unknown>>()
      .notNull(),
    hubManifest: jsonb('hub_manifest')
      .$type<Record<string, unknown>>()
      .notNull(),
    capabilities: jsonb('capabilities')
      .$type<unknown[]>()
      .default([])
      .notNull(),
    permissions: jsonb('permissions').$type<unknown[]>().default([]).notNull(),
    verification: jsonb('verification')
      .$type<Record<string, unknown>>()
      .notNull(),
    analysis: jsonb('analysis')
      .$type<Record<string, unknown>>()
      .default({})
      .notNull(),
    readme: jsonb('readme').$type<string[]>().default([]).notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }).notNull(),
    indexedAt: timestamp('indexed_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('releases_plugin_version_uidx').on(
      table.pluginId,
      table.version,
    ),
    index('releases_plugin_idx').on(table.pluginId),
  ],
)

export const submissions = pgTable(
  'submissions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    source: varchar('source', { length: 20 }).notNull(),
    packageName: varchar('package_name', { length: 240 }),
    version: varchar('version', { length: 120 }),
    repository: text('repository'),
    ref: varchar('ref', { length: 240 }),
    status: varchar('status', { length: 30 }).default('queued').notNull(),
    error: text('error'),
    pluginSlug: varchar('plugin_slug', { length: 160 }),
    dedupeKey: varchar('dedupe_key', { length: 64 }).notNull(),
    reviewedBy: varchar('reviewed_by', { length: 200 }),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    requestedBy: varchar('requested_by', { length: 200 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('submissions_status_idx').on(table.status, table.createdAt),
    uniqueIndex('submissions_active_dedupe_uidx')
      .on(table.dedupeKey)
      .where(sql`${table.status} IN ('queued', 'indexing', 'review_required')`),
  ],
)

export const indexJobs = pgTable(
  'index_jobs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    submissionId: uuid('submission_id')
      .notNull()
      .references(() => submissions.id, { onDelete: 'cascade' }),
    kind: varchar('kind', { length: 40 }).default('index_plugin').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    status: varchar('status', { length: 30 }).default('queued').notNull(),
    attempts: integer('attempts').default(0).notNull(),
    maxAttempts: integer('max_attempts').default(5).notNull(),
    runAfter: timestamp('run_after', { withTimezone: true })
      .defaultNow()
      .notNull(),
    lockedAt: timestamp('locked_at', { withTimezone: true }),
    lockedBy: varchar('locked_by', { length: 200 }),
    error: text('error'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('index_jobs_claim_idx').on(table.status, table.runAfter)],
)

export const workerHeartbeats = pgTable(
  'worker_heartbeats',
  {
    workerId: varchar('worker_id', { length: 200 }).primaryKey(),
    startedAt: timestamp('started_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    lastSeenAt: timestamp('last_seen_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('worker_heartbeats_seen_idx').on(table.lastSeenAt)],
)

export const pageViews = pgTable(
  'page_views',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    viewKey: varchar('view_key', { length: 64 }).notNull(),
    visitorHash: varchar('visitor_hash', { length: 64 }).notNull(),
    path: varchar('path', { length: 500 }).notNull(),
    referrerHost: varchar('referrer_host', { length: 255 }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('page_views_view_key_uidx').on(table.viewKey),
    index('page_views_created_at_idx').on(table.createdAt),
    index('page_views_path_created_at_idx').on(table.path, table.createdAt),
    index('page_views_visitor_created_at_idx').on(
      table.visitorHash,
      table.createdAt,
    ),
  ],
)
