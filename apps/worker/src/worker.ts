import {
  createPostgresRegistryStore,
  type PostgresRegistryStore,
} from '@dshhub/database'
import { hostname } from 'node:os'

import { publicationPolicyError } from './policy.js'
import { fetchIndexedPackage } from './sources.js'

const workerId = `${hostname()}:${process.pid}`

export async function runOnce(store: PostgresRegistryStore) {
  const job = await store.claimIndexJob(workerId)
  if (!job) return false

  try {
    const indexed = await fetchIndexedPackage(job.payload, {
      githubToken: process.env.GITHUB_TOKEN,
      npmRegistry: process.env.NPM_REGISTRY_URL,
      publisherLogin: job.requestedBy,
    })
    const policyError = publicationPolicyError(indexed)
    if (policyError) {
      await store.rejectIndexJob(job, policyError)
      return true
    }
    await store.publishIndexedPackage(job, indexed)
  } catch (cause) {
    const error = cause instanceof Error ? cause : new Error(String(cause))
    await store.failIndexJob(job, error)
  }
  return true
}

async function main() {
  const store = createPostgresRegistryStore()
  let stopping = false
  const stop = () => {
    stopping = true
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)

  try {
    while (!stopping) {
      const processed = await runOnce(store)
      if (!processed) await new Promise((resolve) => setTimeout(resolve, 2000))
    }
  } finally {
    await store.close()
  }
}

if (process.env.NODE_ENV !== 'test') {
  await main()
}
