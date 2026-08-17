import {
  createPostgresRegistryStore,
  type PostgresRegistryStore,
} from '@dshhub/database'
import { hostname } from 'node:os'

import { publicationPolicyError, publicationReviewReason } from './policy.js'
import { fetchIndexedPackage } from './sources.js'
import { syncGithubStars } from './stars.js'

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
    const reviewReason = publicationReviewReason(indexed)
    if (reviewReason && !job.reviewApproved) {
      await store.holdIndexJob(job, indexed, reviewReason)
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
    let lastHeartbeat = 0
    let lastStarSync = 0
    while (!stopping) {
      if (Date.now() - lastHeartbeat >= 15_000) {
        await store.heartbeatWorker(workerId)
        lastHeartbeat = Date.now()
      }
      if (Date.now() - lastStarSync >= 60 * 60 * 1000) {
        const result = await syncGithubStars(store, {
          token: process.env.GITHUB_TOKEN,
        }).catch((error: unknown) => {
          console.error('GitHub Star 同步失败', error)
          return undefined
        })
        if (result)
          console.info(
            `GitHub Star 同步完成：${result.updated} 成功，${result.failed} 失败。`,
          )
        lastStarSync = Date.now()
      }
      const processed = await runOnce(store)
      if (!processed) await new Promise((resolve) => setTimeout(resolve, 2000))
    }
  } finally {
    await store.removeWorkerHeartbeat(workerId).catch((error: unknown) => {
      console.error('worker heartbeat cleanup failed', error)
    })
    await store.close()
  }
}

if (process.env.NODE_ENV !== 'test') {
  await main()
}
