import { plugins as previewPlugins } from '@dshhub/catalog'
import type {
  CreateSubmissionInput,
  PluginDetails,
  SearchPluginsInput,
  SearchPluginsResult,
  Submission,
} from '@dshhub/contracts'
import { randomUUID } from 'node:crypto'

export interface RegistryStore {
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
  healthCheck?(): Promise<void>
  close?(): Promise<void>
}

export class MemoryRegistryStore implements RegistryStore {
  private readonly submissions = new Map<string, Submission>()
  private readonly submissionOwners = new Map<string, string>()

  async searchPlugins(
    input: SearchPluginsInput = {},
  ): Promise<SearchPluginsResult> {
    const term = input.query?.trim().toLowerCase()
    const page = Math.max(1, input.page ?? 1)
    const limit = Math.min(100, Math.max(1, input.limit ?? 20))
    const matches = term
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
    return submission
  }

  async getSubmission(id: string, requestedBy?: string) {
    if (requestedBy && this.submissionOwners.get(id) !== requestedBy)
      return undefined
    return this.submissions.get(id)
  }

  async healthCheck() {}
}

export async function createRegistryStore(): Promise<RegistryStore> {
  if (!process.env.DATABASE_URL) return new MemoryRegistryStore()
  const { createPostgresRegistryStore } = await import('@dshhub/database')
  return createPostgresRegistryStore(process.env.DATABASE_URL)
}
