import { plugins as previewPlugins } from '@dshhub/catalog'
import type {
  CreateSubmissionInput,
  PluginDetails,
  SearchPluginsInput,
  SearchPluginsResult,
  Submission,
  SubmissionStatus,
} from '@dshhub/contracts'
import { randomUUID } from 'node:crypto'

export interface RegistryStore {
  readonly storage: 'memory' | 'postgresql'
  searchPlugins(input?: SearchPluginsInput): Promise<SearchPluginsResult>
  getPlugin(slug: string): Promise<PluginDetails | undefined>
  createSubmission(
    input: CreateSubmissionInput,
    requestedBy: string,
  ): Promise<Submission>
  getSubmission(
    id: string,
    requestedBy?: string,
  ): Promise<Submission | undefined>
  listSubmissions?(
    status?: SubmissionStatus,
    limit?: number,
  ): Promise<Submission[]>
  reviewSubmission?(input: {
    id: string
    action: 'approve' | 'reject'
    reviewedBy: string
    reason?: string
  }): Promise<Submission | undefined>
  healthCheck?(): Promise<void>
  operationalMetrics?(): Promise<{
    queuedJobs: number
    reviewRequired: number
    failedJobs: number
    oldestQueuedSeconds: number
    activeWorkers: number
  }>
  close?(): Promise<void>
}

export class MemoryRegistryStore implements RegistryStore {
  readonly storage = 'memory' as const
  private readonly submissions = new Map<string, Submission>()
  private readonly submissionOwners = new Map<string, string>()
  private readonly submissionKeys = new Map<string, string>()

  async searchPlugins(
    input: SearchPluginsInput = {},
  ): Promise<SearchPluginsResult> {
    const term = input.query?.trim().toLowerCase()
    const page = Math.max(1, input.page ?? 1)
    const limit = Math.min(100, Math.max(1, input.limit ?? 20))
    let matches = term
      ? previewPlugins.filter((plugin) =>
          [
            plugin.displayName,
            plugin.packageName,
            plugin.summary,
            ...plugin.categories,
            ...plugin.capabilities.flatMap((capability) => [
              capability.id,
              capability.label,
            ]),
          ].some((value) => value.toLowerCase().includes(term)),
        )
      : previewPlugins
    if (input.category)
      matches = matches.filter((plugin) =>
        plugin.categories.includes(input.category!),
      )
    if (input.trustLevel)
      matches = matches.filter(
        (plugin) => plugin.trustLevel === input.trustLevel,
      )
    if (input.sort === 'downloads')
      matches = [...matches].sort((a, b) => b.downloads - a.downloads)
    if (input.sort === 'newest')
      matches = [...matches].sort(
        (a, b) => Date.parse(b.verifiedAt) - Date.parse(a.verifiedAt),
      )
    const offset = (page - 1) * limit
    return {
      items: matches.slice(offset, offset + limit),
      total: matches.length,
      page,
      limit,
    }
  }

  async getPlugin(slug: string) {
    return previewPlugins.find((plugin) => plugin.slug === slug)
  }

  async createSubmission(
    input: CreateSubmissionInput,
    requestedBy = 'token-publisher',
  ): Promise<Submission> {
    const key = JSON.stringify({ input, requestedBy })
    const existingId = this.submissionKeys.get(key)
    const existing = existingId ? this.submissions.get(existingId) : undefined
    if (
      existing &&
      ['queued', 'indexing', 'review_required'].includes(existing.status)
    )
      return existing
    const now = new Date().toISOString()
    const submission: Submission = {
      id: randomUUID(),
      ...input,
      status: 'queued',
      createdAt: now,
      updatedAt: now,
    }
    this.submissions.set(submission.id, submission)
    this.submissionOwners.set(submission.id, requestedBy)
    this.submissionKeys.set(key, submission.id)
    return submission
  }

  async getSubmission(id: string, requestedBy?: string) {
    if (requestedBy && this.submissionOwners.get(id) !== requestedBy)
      return undefined
    return this.submissions.get(id)
  }

  async healthCheck() {}

  async operationalMetrics() {
    return {
      queuedJobs: 0,
      reviewRequired: 0,
      failedJobs: 0,
      oldestQueuedSeconds: 0,
      activeWorkers: 0,
    }
  }

  async listSubmissions(status: SubmissionStatus = 'review_required') {
    return [...this.submissions.values()].filter(
      (submission) => submission.status === status,
    )
  }

  async reviewSubmission(input: {
    id: string
    action: 'approve' | 'reject'
    reviewedBy: string
    reason?: string
  }) {
    const submission = this.submissions.get(input.id)
    if (!submission || submission.status !== 'review_required') return undefined
    const updated: Submission = {
      ...submission,
      status: input.action === 'approve' ? 'queued' : 'rejected',
      error: input.action === 'reject' ? input.reason : undefined,
      reviewedBy: input.reviewedBy,
      reviewedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    this.submissions.set(input.id, updated)
    return updated
  }
}

export async function createRegistryStore(): Promise<RegistryStore> {
  if (!process.env.DATABASE_URL) return new MemoryRegistryStore()
  const { createPostgresRegistryStore } = await import('@dshhub/database')
  return createPostgresRegistryStore(process.env.DATABASE_URL)
}
