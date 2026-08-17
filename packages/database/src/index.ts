import type {
  ArtifactAnalysis,
  CreateSubmissionInput,
  IndexedPackage,
  PluginCapability,
  PluginDetails,
  PluginPermission,
  PublisherIdentity,
  SearchPluginsResult,
  SearchPluginsInput,
  Submission,
  VerificationReport,
} from '@dshhub/contracts'
import { drizzle } from 'drizzle-orm/postgres-js'
import { createHash } from 'node:crypto'
import postgres from 'postgres'
import semver from 'semver'

import * as schema from './schema.ts'

export interface IndexJob {
  id: string
  submissionId: string
  payload: CreateSubmissionInput
  attempts: number
  maxAttempts: number
  requestedBy: string
  reviewApproved: boolean
}

export interface AnalyticsSummary {
  today: { views: number; visitors: number }
  sevenDays: { views: number; visitors: number }
  thirtyDays: { views: number; visitors: number }
  trend: Array<{ date: string; views: number; visitors: number }>
  topPages: Array<{ path: string; views: number; visitors: number }>
  referrers: Array<{ host: string; views: number }>
}

function submissionKey(input: CreateSubmissionInput, requestedBy: string) {
  const normalized = {
    source: input.source,
    packageName: input.packageName?.trim().toLowerCase() ?? null,
    version: input.version?.trim() ?? null,
    repository:
      input.repository
        ?.trim()
        .toLowerCase()
        .replace(/\.git$/, '') ?? null,
    ref: input.ref?.trim() ?? null,
    requestedBy: requestedBy.trim().toLowerCase(),
  }
  return createHash('sha256').update(JSON.stringify(normalized)).digest('hex')
}

function slugFromPackageName(packageName: string) {
  return packageName.replace(/^@/, '').replaceAll('/', '--').toLowerCase()
}

function publisherFromPackageName(packageName: string) {
  return packageName.startsWith('@')
    ? packageName.slice(1).split('/')[0]!
    : 'community'
}

function sessionHash(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

function mapPublisher(row: Record<string, unknown>): PublisherIdentity {
  return {
    id: String(row.id),
    login: String(row.github_login),
    displayName: String(row.display_name),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : undefined,
    role: row.role as PublisherIdentity['role'],
  }
}

function capabilityKind(id: string): PluginCapability['kind'] {
  const prefix = id.split(':', 1)[0]
  return prefix === 'tool' || prefix === 'service' || prefix === 'provider'
    ? prefix
    : 'interface'
}

function capabilitiesFromManifest(provides: string[]): PluginCapability[] {
  return provides.map((id) => ({
    id,
    label: id.split(':').at(-1)!.replaceAll('-', ' ').replaceAll('_', ' '),
    kind: capabilityKind(id),
  }))
}

function permissionsFromManifest(
  permissions: IndexedPackage['manifest']['permissions'],
): PluginPermission[] {
  if (!permissions) return []

  const result: PluginPermission[] = []
  for (const host of permissions.network ?? []) {
    result.push({
      id: `network:${host}`,
      label: `网络访问：${host}`,
      detail: `插件声明会连接 ${host}。`,
      risk: 'medium',
    })
  }
  for (const path of permissions.filesystem ?? []) {
    result.push({
      id: `filesystem:${path}`,
      label: `文件访问：${path}`,
      detail: `插件声明会访问 ${path}。`,
      risk: 'medium',
    })
  }
  if (permissions.shell) {
    result.push({
      id: 'process:shell',
      label: 'Shell 执行',
      detail: '插件声明需要执行外部命令。',
      risk: 'high',
    })
  }
  if (permissions.installScripts) {
    result.push({
      id: 'package:install-scripts',
      label: '安装脚本',
      detail: '软件包声明包含安装阶段脚本。',
      risk: 'high',
    })
  }
  return result
}

const pendingVerification: VerificationReport = {
  provenance: 'pending',
  staticAnalysis: 'pending',
  sandboxTest: 'pending',
  compatibility: {
    harness: '待验证',
    node: '>=22.19.0',
    platforms: [],
    status: 'pending',
  },
}

function verificationFor(indexed: IndexedPackage): VerificationReport {
  if (!indexed.analysis) return pendingVerification
  const hasRisk = indexed.analysis.findings.some(
    (finding) => finding.severity === 'warning' || finding.severity === 'high',
  )
  return {
    provenance:
      indexed.source === 'npm' && indexed.analysis.integrityVerified
        ? 'passed'
        : indexed.source === 'github' && indexed.analysis.archiveSha256
          ? 'warning'
          : 'pending',
    staticAnalysis: hasRisk ? 'warning' : 'passed',
    sandboxTest: 'pending',
    compatibility: {
      harness: indexed.manifest.compatibility.dsh,
      node: indexed.manifest.compatibility.node,
      platforms: [],
      status: 'pending',
    },
  }
}

function mapPlugin(row: Record<string, unknown>): PluginDetails {
  const analysis = row.analysis
  const validAnalysis =
    analysis &&
    typeof analysis === 'object' &&
    'integrityVerified' in analysis &&
    'findings' in analysis
      ? (analysis as ArtifactAnalysis)
      : undefined
  return {
    slug: String(row.slug),
    packageName: String(row.package_name),
    displayName: String(row.display_name),
    summary: String(row.summary),
    description: String(row.description),
    publisher: String(row.publisher_name),
    version: String(row.version),
    icon: String(row.icon),
    categories: (row.categories as string[]) ?? [],
    capabilities: (row.capabilities as PluginCapability[]) ?? [],
    trustLevel: row.trust_level as PluginDetails['trustLevel'],
    verifiedAt: new Date(String(row.indexed_at)).toISOString(),
    downloads: Number(row.downloads),
    githubStars: Number(row.github_stars),
    featured: Boolean(row.featured),
    repository: String(row.repository),
    homepage: row.homepage ? String(row.homepage) : undefined,
    license: String(row.license),
    publishedAt: new Date(String(row.published_at)).toISOString(),
    permissions: (row.permissions as PluginPermission[]) ?? [],
    verification:
      (row.verification as VerificationReport) ?? pendingVerification,
    installCommand: `npx @deepseek-ai/dsh plugin --profile web add ${
      String(row.integrity).startsWith('git:') && row.tarball_url
        ? String(row.tarball_url)
        : `${String(row.package_name)}@${String(row.version)}`
    }`,
    readme: (row.readme as string[]) ?? [],
    artifact: {
      integrity: String(row.integrity),
      tarballUrl: row.tarball_url ? String(row.tarball_url) : undefined,
    },
    analysis: validAnalysis,
  }
}

function mapSubmission(row: Record<string, unknown>): Submission {
  return {
    id: String(row.id),
    source: row.source as Submission['source'],
    packageName: row.package_name ? String(row.package_name) : undefined,
    version: row.version ? String(row.version) : undefined,
    repository: row.repository ? String(row.repository) : undefined,
    ref: row.ref ? String(row.ref) : undefined,
    status: row.status as Submission['status'],
    error: row.error ? String(row.error) : undefined,
    pluginSlug: row.plugin_slug ? String(row.plugin_slug) : undefined,
    reviewedBy: row.reviewed_by ? String(row.reviewed_by) : undefined,
    reviewedAt: row.reviewed_at
      ? new Date(String(row.reviewed_at)).toISOString()
      : undefined,
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
  }
}

export class PostgresRegistryStore {
  readonly storage = 'postgresql' as const
  readonly client: ReturnType<typeof postgres>
  readonly db: ReturnType<typeof drizzle<typeof schema>>

  constructor(databaseUrl: string) {
    this.client = postgres(databaseUrl, { max: 10 })
    this.db = drizzle(this.client, { schema })
  }

  async close() {
    await this.client.end()
  }

  async healthCheck() {
    await this.client`SELECT 1`
  }

  async operationalMetrics() {
    const [jobs] = await this.client<
      {
        queued_jobs: number
        review_required: number
        failed_jobs: number
        oldest_queued_seconds: number
      }[]
    >`
      SELECT
        count(*) FILTER (WHERE status = 'queued')::int AS queued_jobs,
        count(*) FILTER (WHERE status = 'review_required')::int AS review_required,
        count(*) FILTER (WHERE status = 'failed')::int AS failed_jobs,
        COALESCE(
          extract(epoch FROM (now() - min(created_at) FILTER (WHERE status = 'queued'))),
          0
        )::int AS oldest_queued_seconds
      FROM index_jobs
    `
    const [workers] = await this.client<{ active_workers: number }[]>`
      SELECT count(*)::int AS active_workers
      FROM worker_heartbeats
      WHERE last_seen_at > now() - interval '30 seconds'
    `
    return {
      queuedJobs: jobs?.queued_jobs ?? 0,
      reviewRequired: jobs?.review_required ?? 0,
      failedJobs: jobs?.failed_jobs ?? 0,
      oldestQueuedSeconds: jobs?.oldest_queued_seconds ?? 0,
      activeWorkers: workers?.active_workers ?? 0,
    }
  }

  async heartbeatWorker(workerId: string) {
    await this.client`
      INSERT INTO worker_heartbeats (worker_id)
      VALUES (${workerId})
      ON CONFLICT (worker_id) DO UPDATE SET last_seen_at = now()
    `
  }

  async removeWorkerHeartbeat(workerId: string) {
    await this
      .client`DELETE FROM worker_heartbeats WHERE worker_id = ${workerId}`
  }

  async listGithubRepositories() {
    return this.client<{ repository: string }[]>`
      SELECT repository
      FROM plugins
      WHERE repository ~ '^https://github\\.com/[^/]+/[^/]+/?$'
      ORDER BY repository
    `
  }

  async updateGithubStars(repository: string, stars: number) {
    await this.client`
      UPDATE plugins
      SET github_stars = ${Math.max(0, Math.trunc(stars))}, updated_at = now()
      WHERE lower(rtrim(repository, '/')) = lower(rtrim(${repository}, '/'))
    `
  }

  async recordPageView(input: {
    viewKey: string
    visitorHash: string
    path: string
    referrerHost?: string
  }) {
    await this.client`
      INSERT INTO page_views (view_key, visitor_hash, path, referrer_host)
      VALUES (
        ${input.viewKey}, ${input.visitorHash}, ${input.path},
        ${input.referrerHost ?? null}
      )
      ON CONFLICT (view_key) DO NOTHING
    `
  }

  async analyticsSummary(): Promise<AnalyticsSummary> {
    const [totals] = await this.client<
      {
        today_views: number
        today_visitors: number
        seven_views: number
        seven_visitors: number
        thirty_views: number
        thirty_visitors: number
      }[]
    >`
      SELECT
        count(*) FILTER (
          WHERE created_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Shanghai')
            AT TIME ZONE 'Asia/Shanghai'
        )::int AS today_views,
        count(DISTINCT visitor_hash) FILTER (
          WHERE created_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Shanghai')
            AT TIME ZONE 'Asia/Shanghai'
        )::int AS today_visitors,
        count(*) FILTER (WHERE created_at >= now() - interval '7 days')::int
          AS seven_views,
        count(DISTINCT visitor_hash) FILTER (
          WHERE created_at >= now() - interval '7 days'
        )::int AS seven_visitors,
        count(*) FILTER (WHERE created_at >= now() - interval '30 days')::int
          AS thirty_views,
        count(DISTINCT visitor_hash) FILTER (
          WHERE created_at >= now() - interval '30 days'
        )::int AS thirty_visitors
      FROM page_views
    `
    const trend = await this.client<
      { date: string; views: number; visitors: number }[]
    >`
      WITH days AS (
        SELECT generate_series(
          (now() AT TIME ZONE 'Asia/Shanghai')::date - 13,
          (now() AT TIME ZONE 'Asia/Shanghai')::date,
          interval '1 day'
        )::date AS date
      ), daily AS (
        SELECT
          (created_at AT TIME ZONE 'Asia/Shanghai')::date AS date,
          count(*)::int AS views,
          count(DISTINCT visitor_hash)::int AS visitors
        FROM page_views
        WHERE created_at >= now() - interval '14 days'
        GROUP BY 1
      )
      SELECT days.date::text AS date,
             COALESCE(daily.views, 0)::int AS views,
             COALESCE(daily.visitors, 0)::int AS visitors
      FROM days LEFT JOIN daily USING (date)
      ORDER BY days.date
    `
    const topPages = await this.client<
      { path: string; views: number; visitors: number }[]
    >`
      SELECT path, count(*)::int AS views,
             count(DISTINCT visitor_hash)::int AS visitors
      FROM page_views
      WHERE created_at >= now() - interval '30 days'
      GROUP BY path
      ORDER BY views DESC, visitors DESC, path
      LIMIT 10
    `
    const referrers = await this.client<{ host: string; views: number }[]>`
      SELECT referrer_host AS host, count(*)::int AS views
      FROM page_views
      WHERE created_at >= now() - interval '30 days'
        AND referrer_host IS NOT NULL
      GROUP BY referrer_host
      ORDER BY views DESC, referrer_host
      LIMIT 10
    `
    return {
      today: {
        views: totals?.today_views ?? 0,
        visitors: totals?.today_visitors ?? 0,
      },
      sevenDays: {
        views: totals?.seven_views ?? 0,
        visitors: totals?.seven_visitors ?? 0,
      },
      thirtyDays: {
        views: totals?.thirty_views ?? 0,
        visitors: totals?.thirty_visitors ?? 0,
      },
      trend,
      topPages,
      referrers,
    }
  }

  async upsertGithubPublisher(input: {
    githubId: string
    login: string
    displayName: string
    avatarUrl?: string
    role?: PublisherIdentity['role']
  }): Promise<PublisherIdentity> {
    const normalizedLogin = input.login.toLowerCase()
    const rows = await this.client<Record<string, unknown>[]>`
      INSERT INTO publishers (
        slug, display_name, github_id, github_login, avatar_url, role, updated_at
      ) VALUES (
        ${normalizedLogin}, ${input.displayName}, ${input.githubId},
        ${normalizedLogin}, ${input.avatarUrl ?? null}, ${input.role ?? 'publisher'}, now()
      )
      ON CONFLICT (github_id) DO UPDATE SET
        slug = EXCLUDED.slug,
        display_name = EXCLUDED.display_name,
        github_login = EXCLUDED.github_login,
        avatar_url = EXCLUDED.avatar_url,
        role = CASE
          WHEN ${input.role ?? null}::text IS NULL THEN publishers.role
          ELSE EXCLUDED.role
        END,
        updated_at = now()
      RETURNING *
    `
    return mapPublisher(rows[0]!)
  }

  async createWebSession(publisherId: string, token: string, expiresAt: Date) {
    await this.client`
      INSERT INTO web_sessions (publisher_id, token_hash, expires_at)
      VALUES (${publisherId}, ${sessionHash(token)}, ${expiresAt.toISOString()})
    `
  }

  async getPublisherBySession(
    token: string,
  ): Promise<PublisherIdentity | undefined> {
    const tokenHash = sessionHash(token)
    const rows = await this.client<Record<string, unknown>[]>`
      SELECT p.*
      FROM web_sessions sessions
      JOIN publishers p ON p.id = sessions.publisher_id
      WHERE sessions.token_hash = ${tokenHash}
        AND sessions.expires_at > now()
      LIMIT 1
    `
    if (!rows[0]) return undefined
    await this.client`
      UPDATE web_sessions SET last_seen_at = now() WHERE token_hash = ${tokenHash}
    `
    return mapPublisher(rows[0])
  }

  async deleteWebSession(token: string) {
    await this
      .client`DELETE FROM web_sessions WHERE token_hash = ${sessionHash(token)}`
  }

  async deleteExpiredWebSessions() {
    const result = await this.client`
      DELETE FROM web_sessions WHERE expires_at <= now() RETURNING id
    `
    return result.length
  }

  async searchPlugins(
    input: SearchPluginsInput = {},
  ): Promise<SearchPluginsResult> {
    const term = input.query?.trim()
    const page = Math.max(1, input.page ?? 1)
    const limit = Math.min(100, Math.max(1, input.limit ?? 20))
    const offset = (page - 1) * limit
    const pattern = `%${term ?? ''}%`
    const category = input.category?.trim() || null
    const trustLevel = input.trustLevel ?? null
    const sort = input.sort ?? 'relevance'
    const countRows = await this.client<{ total: number }[]>`
      SELECT count(*)::int AS total
      FROM plugins p
      JOIN releases r ON r.id = p.latest_release_id
      WHERE (
        ${term ?? null}::text IS NULL
        OR p.display_name ILIKE ${pattern}
        OR p.package_name ILIKE ${pattern}
        OR p.summary ILIKE ${pattern}
        OR p.categories::text ILIKE ${pattern}
        OR r.capabilities::text ILIKE ${pattern}
      )
        AND (${category}::text IS NULL OR p.categories ? ${category ?? ''})
        AND (${trustLevel}::text IS NULL OR p.trust_level = ${trustLevel ?? ''})
    `
    const rows = await this.client<Record<string, unknown>[]>`
      SELECT p.*, r.version, r.integrity, r.tarball_url, r.capabilities,
             r.permissions, r.verification, r.analysis, r.readme,
             r.published_at, r.indexed_at
      FROM plugins p
      JOIN releases r ON r.id = p.latest_release_id
      WHERE (
        ${term ?? null}::text IS NULL
        OR p.display_name ILIKE ${pattern}
        OR p.package_name ILIKE ${pattern}
        OR p.summary ILIKE ${pattern}
        OR p.categories::text ILIKE ${pattern}
        OR r.capabilities::text ILIKE ${pattern}
      )
        AND (${category}::text IS NULL OR p.categories ? ${category ?? ''})
        AND (${trustLevel}::text IS NULL OR p.trust_level = ${trustLevel ?? ''})
      ORDER BY
        CASE WHEN ${sort} = 'relevance' AND ${term ?? null}::text IS NOT NULL
          THEN GREATEST(
            similarity(p.display_name, ${term ?? ''}),
            similarity(p.package_name, ${term ?? ''}),
            similarity(p.summary, ${term ?? ''})
          )
        END DESC,
        CASE WHEN ${sort} = 'downloads' THEN p.downloads END DESC,
        CASE WHEN ${sort} = 'newest' THEN r.published_at END DESC,
        p.featured DESC, p.downloads DESC, p.updated_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `

    return {
      items: rows.map(mapPlugin),
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    }
  }

  async getPlugin(slug: string): Promise<PluginDetails | undefined> {
    const rows = await this.client<Record<string, unknown>[]>`
      SELECT p.*, r.version, r.integrity, r.tarball_url, r.capabilities,
             r.permissions, r.verification, r.analysis, r.readme,
             r.published_at, r.indexed_at
      FROM plugins p
      JOIN releases r ON r.id = p.latest_release_id
      WHERE p.slug = ${slug}
      LIMIT 1
    `
    return rows[0] ? mapPlugin(rows[0]) : undefined
  }

  async createSubmission(
    input: CreateSubmissionInput,
    requestedBy: string,
  ): Promise<Submission> {
    const dedupeKey = submissionKey(input, requestedBy)
    return this.client.begin(async (transaction) => {
      const [created] = await transaction<Record<string, unknown>[]>`
        INSERT INTO submissions (
          source, package_name, version, repository, ref, requested_by,
          dedupe_key
        ) VALUES (
          ${input.source}, ${input.packageName ?? null}, ${input.version ?? null},
          ${input.repository ?? null}, ${input.ref ?? null}, ${requestedBy},
          ${dedupeKey}
        )
        ON CONFLICT DO NOTHING
        RETURNING *
      `
      if (!created) {
        const [existing] = await transaction<Record<string, unknown>[]>`
          SELECT * FROM submissions
          WHERE dedupe_key = ${dedupeKey}
            AND status IN ('queued', 'indexing', 'review_required')
          ORDER BY created_at DESC
          LIMIT 1
        `
        if (!existing) throw new Error('重复提交检测发生并发冲突，请重试。')
        return mapSubmission(existing)
      }
      await transaction`
        INSERT INTO index_jobs (submission_id, payload)
        VALUES (${String(created.id)}, ${JSON.stringify(input)}::jsonb)
      `
      return mapSubmission(created)
    })
  }

  async listSubmissions(status = 'review_required', limit = 50) {
    const safeLimit = Math.min(100, Math.max(1, limit))
    const rows = await this.client<Record<string, unknown>[]>`
      SELECT * FROM submissions
      WHERE status = ${status}
      ORDER BY created_at ASC
      LIMIT ${safeLimit}
    `
    return rows.map(mapSubmission)
  }

  async getSubmission(
    id: string,
    requestedBy?: string,
  ): Promise<Submission | undefined> {
    const rows = requestedBy
      ? await this.client<Record<string, unknown>[]>`
          SELECT * FROM submissions
          WHERE id = ${id} AND requested_by = ${requestedBy}
          LIMIT 1
        `
      : await this.client<Record<string, unknown>[]>`
          SELECT * FROM submissions WHERE id = ${id} LIMIT 1
        `
    return rows[0] ? mapSubmission(rows[0]) : undefined
  }

  async claimIndexJob(
    workerId: string,
    submissionId?: string,
  ): Promise<IndexJob | undefined> {
    const configuredLease = Number(process.env.INDEX_JOB_LEASE_SECONDS ?? 600)
    const leaseSeconds = Number.isFinite(configuredLease)
      ? Math.min(3600, Math.max(60, configuredLease))
      : 600
    return this.client.begin(async (transaction) => {
      await transaction`
        WITH exhausted AS (
          UPDATE index_jobs
          SET status = 'failed',
              error = 'Worker 租约超时且已耗尽最大尝试次数。',
              locked_at = null, locked_by = null, updated_at = now()
          WHERE status = 'running'
            AND attempts >= max_attempts
            AND locked_at < now() - (${leaseSeconds} * interval '1 second')
          RETURNING submission_id
        )
        UPDATE submissions
        SET status = 'rejected',
            error = 'Worker 租约超时且已耗尽最大尝试次数。',
            updated_at = now()
        WHERE id IN (SELECT submission_id FROM exhausted)
      `
      const rows = await transaction<Record<string, unknown>[]>`
        WITH candidate AS (
          SELECT id
          FROM index_jobs
          WHERE attempts < max_attempts
            AND (
              (status = 'queued' AND run_after <= now())
              OR (
                status = 'running'
                AND locked_at < now() - (${leaseSeconds} * interval '1 second')
              )
            )
            AND (${submissionId ?? null}::uuid IS NULL OR submission_id = ${submissionId ?? null}::uuid)
          ORDER BY created_at
          FOR UPDATE SKIP LOCKED
          LIMIT 1
        )
        UPDATE index_jobs jobs
        SET status = 'running', attempts = attempts + 1, locked_at = now(),
            locked_by = ${workerId}, updated_at = now()
        FROM candidate
        WHERE jobs.id = candidate.id
        RETURNING jobs.*
      `
      const row = rows[0]
      if (!row) return undefined
      await transaction`
        UPDATE submissions SET status = 'indexing', updated_at = now()
        WHERE id = ${String(row.submission_id)}
      `
      const [submission] = await transaction<
        { requested_by: string; reviewed_at: Date | null }[]
      >`
        SELECT requested_by, reviewed_at FROM submissions
        WHERE id = ${String(row.submission_id)}
      `
      return {
        id: String(row.id),
        submissionId: String(row.submission_id),
        payload: row.payload as CreateSubmissionInput,
        attempts: Number(row.attempts),
        maxAttempts: Number(row.max_attempts),
        requestedBy: submission!.requested_by,
        reviewApproved: Boolean(submission!.reviewed_at),
      }
    })
  }

  async holdIndexJob(job: IndexJob, indexed: IndexedPackage, reason: string) {
    const pinnedPayload: CreateSubmissionInput =
      indexed.source === 'github'
        ? {
            source: 'github',
            repository: indexed.repository,
            ref: indexed.integrity.replace(/^git:/, ''),
            version: indexed.version,
          }
        : {
            source: 'npm',
            packageName: indexed.packageName,
            version: indexed.version,
          }
    await this.client.begin(async (transaction) => {
      await transaction`
        UPDATE index_jobs
        SET status = 'review_required', payload = ${JSON.stringify(pinnedPayload)}::jsonb,
            error = ${reason}, locked_at = null, locked_by = null, updated_at = now()
        WHERE id = ${job.id}
      `
      await transaction`
        UPDATE submissions
        SET status = 'review_required', error = ${reason},
            version = ${indexed.version}, ref = ${pinnedPayload.ref ?? null},
            updated_at = now()
        WHERE id = ${job.submissionId}
      `
    })
  }

  async reviewSubmission(input: {
    id: string
    action: 'approve' | 'reject'
    reviewedBy: string
    reason?: string
  }) {
    return this.client.begin(async (transaction) => {
      const [submission] = await transaction<Record<string, unknown>[]>`
        SELECT * FROM submissions
        WHERE id = ${input.id} AND status = 'review_required'
        FOR UPDATE
      `
      if (!submission) return undefined
      if (input.action === 'approve') {
        await transaction`
          UPDATE index_jobs
          SET status = 'queued', run_after = now(), error = null,
              locked_at = null, locked_by = null, updated_at = now()
          WHERE submission_id = ${input.id} AND status = 'review_required'
        `
        const [updated] = await transaction<Record<string, unknown>[]>`
          UPDATE submissions
          SET status = 'queued', error = null, reviewed_by = ${input.reviewedBy},
              reviewed_at = now(), updated_at = now()
          WHERE id = ${input.id}
          RETURNING *
        `
        return mapSubmission(updated!)
      }
      await transaction`
        UPDATE index_jobs
        SET status = 'failed', error = ${input.reason ?? '人工审核拒绝'},
            locked_at = null, locked_by = null, updated_at = now()
        WHERE submission_id = ${input.id}
      `
      const [updated] = await transaction<Record<string, unknown>[]>`
        UPDATE submissions
        SET status = 'rejected', error = ${input.reason ?? '人工审核拒绝'},
            reviewed_by = ${input.reviewedBy}, reviewed_at = now(), updated_at = now()
        WHERE id = ${input.id}
        RETURNING *
      `
      return mapSubmission(updated!)
    })
  }

  async publishIndexedPackage(job: IndexJob, indexed: IndexedPackage) {
    const slug = slugFromPackageName(indexed.packageName)
    const packageManifest = indexed.packageManifest
    const description =
      typeof packageManifest.description === 'string'
        ? packageManifest.description
        : indexed.manifest.summary
    const license =
      typeof packageManifest.license === 'string'
        ? packageManifest.license
        : 'UNLICENSED'
    const homepage =
      typeof packageManifest.homepage === 'string'
        ? packageManifest.homepage
        : null
    const capabilities = capabilitiesFromManifest(
      indexed.manifest.capabilities.provides,
    )
    const permissions = permissionsFromManifest(indexed.manifest.permissions)
    const verification = verificationFor(indexed)

    await this.client.begin(async (transaction) => {
      const [plugin] = await transaction<Record<string, unknown>[]>`
        INSERT INTO plugins (
          slug, package_name, display_name, summary, description, publisher_name,
          categories, repository, homepage, license, updated_at
        ) VALUES (
          ${slug}, ${indexed.packageName}, ${indexed.manifest.displayName},
          ${indexed.manifest.summary}, ${description},
          ${job.requestedBy || publisherFromPackageName(indexed.packageName)},
          ${JSON.stringify(indexed.manifest.categories)}::jsonb, ${indexed.repository},
          ${homepage}, ${license}, now()
        )
        ON CONFLICT (package_name) DO UPDATE SET
          display_name = EXCLUDED.display_name,
          summary = EXCLUDED.summary,
          description = EXCLUDED.description,
          categories = EXCLUDED.categories,
          repository = EXCLUDED.repository,
          homepage = EXCLUDED.homepage,
          license = EXCLUDED.license,
          updated_at = now()
        RETURNING *
      `
      const [release] = await transaction<Record<string, unknown>[]>`
        INSERT INTO releases (
          plugin_id, version, integrity, tarball_url, package_manifest,
          hub_manifest, capabilities, permissions, verification, analysis, readme,
          published_at, indexed_at
        ) VALUES (
          ${String(plugin!.id)}, ${indexed.version}, ${indexed.integrity},
          ${indexed.tarballUrl ?? null}, ${JSON.stringify(packageManifest)}::jsonb,
          ${JSON.stringify(indexed.manifest)}::jsonb,
          ${JSON.stringify(capabilities)}::jsonb,
          ${JSON.stringify(permissions)}::jsonb,
          ${JSON.stringify(verification)}::jsonb,
          ${JSON.stringify(indexed.analysis ?? {})}::jsonb,
          ${JSON.stringify(indexed.readme ?? [])}::jsonb,
          ${indexed.publishedAt ?? indexed.indexedAt},
          ${indexed.indexedAt}
        )
        ON CONFLICT (plugin_id, version) DO UPDATE SET
          integrity = EXCLUDED.integrity,
          tarball_url = EXCLUDED.tarball_url,
          package_manifest = EXCLUDED.package_manifest,
          hub_manifest = EXCLUDED.hub_manifest,
          capabilities = EXCLUDED.capabilities,
          permissions = EXCLUDED.permissions,
          verification = EXCLUDED.verification,
          analysis = EXCLUDED.analysis,
          readme = EXCLUDED.readme,
          published_at = EXCLUDED.published_at,
          indexed_at = EXCLUDED.indexed_at
        RETURNING *
      `
      let promoteRelease = !plugin!.latest_release_id
      if (plugin!.latest_release_id) {
        const [current] = await transaction<
          { version: string; published_at: Date }[]
        >`
          SELECT version, published_at FROM releases
          WHERE id = ${String(plugin!.latest_release_id)}
        `
        if (!current) {
          promoteRelease = true
        } else if (
          semver.valid(indexed.version) &&
          semver.valid(current.version)
        ) {
          promoteRelease = semver.gte(indexed.version, current.version)
        } else {
          promoteRelease =
            new Date(indexed.publishedAt ?? indexed.indexedAt) >=
            new Date(current.published_at)
        }
      }
      if (promoteRelease) {
        await transaction`
          UPDATE plugins
          SET latest_release_id = ${String(release!.id)}, updated_at = now()
          WHERE id = ${String(plugin!.id)}
        `
      }
      await transaction`
        UPDATE submissions
        SET status = 'published', plugin_slug = ${slug}, error = null, updated_at = now()
        WHERE id = ${job.submissionId}
      `
      await transaction`
        UPDATE index_jobs SET status = 'completed', error = null, updated_at = now()
        WHERE id = ${job.id}
      `
    })
  }

  async failIndexJob(job: IndexJob, error: Error) {
    const retry = job.attempts < job.maxAttempts
    const delaySeconds = Math.min(300, 2 ** job.attempts * 5)
    await this.client.begin(async (transaction) => {
      await transaction`
        UPDATE index_jobs
        SET status = ${retry ? 'queued' : 'failed'}, error = ${error.message},
            run_after = now() + (${delaySeconds} * interval '1 second'),
            locked_at = null, locked_by = null, updated_at = now()
        WHERE id = ${job.id}
      `
      await transaction`
        UPDATE submissions
        SET status = ${retry ? 'queued' : 'rejected'}, error = ${error.message},
            updated_at = now()
        WHERE id = ${job.submissionId}
      `
    })
  }

  async rejectIndexJob(job: IndexJob, error: Error) {
    await this.client.begin(async (transaction) => {
      await transaction`
        UPDATE index_jobs
        SET status = 'failed', error = ${error.message}, locked_at = null,
            locked_by = null, updated_at = now()
        WHERE id = ${job.id}
      `
      await transaction`
        UPDATE submissions
        SET status = 'rejected', error = ${error.message}, updated_at = now()
        WHERE id = ${job.submissionId}
      `
    })
  }
}

export function createPostgresRegistryStore(
  databaseUrl = process.env.DATABASE_URL,
) {
  if (!databaseUrl) throw new Error('DATABASE_URL is required')
  return new PostgresRegistryStore(databaseUrl)
}
