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

import * as schema from './schema.ts'

export interface IndexJob {
  id: string
  submissionId: string
  payload: CreateSubmissionInput
  attempts: number
  maxAttempts: number
  requestedBy: string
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
    platforms: ['linux', 'macos', 'windows'],
    status: 'pending',
  },
}

function verificationFor(indexed: IndexedPackage): VerificationReport {
  if (!indexed.analysis) return pendingVerification
  const hasRisk = indexed.analysis.findings.some(
    (finding) => finding.severity === 'warning' || finding.severity === 'high',
  )
  return {
    provenance: 'pending',
    staticAnalysis: hasRisk ? 'warning' : 'passed',
    sandboxTest: 'pending',
    compatibility: {
      harness: indexed.manifest.compatibility.dsh,
      node: indexed.manifest.compatibility.node,
      platforms: ['linux', 'macos', 'windows'],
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
    featured: Boolean(row.featured),
    repository: String(row.repository),
    homepage: row.homepage ? String(row.homepage) : undefined,
    license: String(row.license),
    publishedAt: new Date(String(row.published_at)).toISOString(),
    permissions: (row.permissions as PluginPermission[]) ?? [],
    verification:
      (row.verification as VerificationReport) ?? pendingVerification,
    installCommand: `dsh hub install ${String(row.package_name)}@${String(row.version)}`,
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
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
  }
}

export class PostgresRegistryStore {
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

  async upsertGithubPublisher(input: {
    githubId: string
    login: string
    displayName: string
    avatarUrl?: string
  }): Promise<PublisherIdentity> {
    const normalizedLogin = input.login.toLowerCase()
    const rows = await this.client<Record<string, unknown>[]>`
      INSERT INTO publishers (
        slug, display_name, github_id, github_login, avatar_url, updated_at
      ) VALUES (
        ${normalizedLogin}, ${input.displayName}, ${input.githubId},
        ${normalizedLogin}, ${input.avatarUrl ?? null}, now()
      )
      ON CONFLICT (github_id) DO UPDATE SET
        slug = EXCLUDED.slug,
        display_name = EXCLUDED.display_name,
        github_login = EXCLUDED.github_login,
        avatar_url = EXCLUDED.avatar_url,
        updated_at = now()
      RETURNING *
    `
    return mapPublisher(rows[0]!)
  }

  async createWebSession(publisherId: string, token: string, expiresAt: Date) {
    await this.client`
      INSERT INTO web_sessions (publisher_id, token_hash, expires_at)
      VALUES (${publisherId}, ${sessionHash(token)}, ${expiresAt})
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
    const countRows = term
      ? await this.client<{ total: number }[]>`
          SELECT count(*)::int AS total
          FROM plugins p
          JOIN releases r ON r.id = p.latest_release_id
          WHERE p.display_name ILIKE ${pattern}
             OR p.package_name ILIKE ${pattern}
             OR p.summary ILIKE ${pattern}
             OR p.categories::text ILIKE ${pattern}
             OR r.capabilities::text ILIKE ${pattern}
        `
      : await this.client<{ total: number }[]>`
          SELECT count(*)::int AS total FROM plugins WHERE latest_release_id IS NOT NULL
        `
    const rows = term
      ? await this.client<Record<string, unknown>[]>`
          SELECT p.*, r.version, r.integrity, r.tarball_url, r.capabilities,
                 r.permissions, r.verification, r.analysis, r.readme,
                 r.published_at, r.indexed_at
          FROM plugins p
          JOIN releases r ON r.id = p.latest_release_id
          WHERE p.display_name ILIKE ${pattern}
             OR p.package_name ILIKE ${pattern}
             OR p.summary ILIKE ${pattern}
             OR p.categories::text ILIKE ${pattern}
             OR r.capabilities::text ILIKE ${pattern}
          ORDER BY
            GREATEST(
              similarity(p.display_name, ${term}),
              similarity(p.package_name, ${term}),
              similarity(p.summary, ${term})
            ) DESC,
            p.downloads DESC
          LIMIT ${limit} OFFSET ${offset}
        `
      : await this.client<Record<string, unknown>[]>`
          SELECT p.*, r.version, r.integrity, r.tarball_url, r.capabilities,
                 r.permissions, r.verification, r.analysis, r.readme,
                 r.published_at, r.indexed_at
          FROM plugins p
          JOIN releases r ON r.id = p.latest_release_id
          ORDER BY p.featured DESC, p.downloads DESC, p.updated_at DESC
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
    return this.client.begin(async (transaction) => {
      const [submission] = await transaction<Record<string, unknown>[]>`
        INSERT INTO submissions (
          source, package_name, version, repository, ref, requested_by
        ) VALUES (
          ${input.source}, ${input.packageName ?? null}, ${input.version ?? null},
          ${input.repository ?? null}, ${input.ref ?? null}, ${requestedBy}
        )
        RETURNING *
      `
      await transaction`
        INSERT INTO index_jobs (submission_id, payload)
        VALUES (${String(submission!.id)}, ${JSON.stringify(input)}::jsonb)
      `
      return mapSubmission(submission!)
    })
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
    return this.client.begin(async (transaction) => {
      const rows = await transaction<Record<string, unknown>[]>`
        WITH candidate AS (
          SELECT id
          FROM index_jobs
          WHERE status = 'queued' AND run_after <= now()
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
      const [submission] = await transaction<{ requested_by: string }[]>`
        SELECT requested_by FROM submissions WHERE id = ${String(row.submission_id)}
      `
      return {
        id: String(row.id),
        submissionId: String(row.submission_id),
        payload: row.payload as CreateSubmissionInput,
        attempts: Number(row.attempts),
        maxAttempts: Number(row.max_attempts),
        requestedBy: submission!.requested_by,
      }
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
          ${publisherFromPackageName(indexed.packageName)},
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
          ${JSON.stringify([])}::jsonb, ${indexed.publishedAt ?? indexed.indexedAt},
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
          published_at = EXCLUDED.published_at,
          indexed_at = EXCLUDED.indexed_at
        RETURNING *
      `
      await transaction`
        UPDATE plugins current_plugin
        SET latest_release_id = ${String(release!.id)}, updated_at = now()
        WHERE current_plugin.id = ${String(plugin!.id)}
          AND (
            current_plugin.latest_release_id IS NULL
            OR (
              SELECT published_at FROM releases
              WHERE id = current_plugin.latest_release_id
            ) <= ${indexed.publishedAt ?? indexed.indexedAt}
          )
      `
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
