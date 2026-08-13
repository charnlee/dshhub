import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { IndexedPackage } from '@dshhub/contracts'

import { createPostgresRegistryStore } from '../src/index.ts'

const databaseUrl = process.env.DATABASE_URL

test(
  'persists submission, job, release, and search projection',
  { skip: !databaseUrl },
  async () => {
    const store = createPostgresRegistryStore(databaseUrl)
    const suffix = Date.now().toString(36)
    const packageName = `@integration/dsh-${suffix}`
    const expectedSlug = `integration--dsh-${suffix}`

    try {
      const submission = await store.createSubmission(
        { source: 'npm', packageName, version: '1.0.0' },
        'integration-test',
      )
      assert.equal(submission.status, 'queued')

      const job = await store.claimIndexJob('integration-test-worker')
      assert.ok(job)
      assert.equal(job.submissionId, submission.id)

      const indexed: IndexedPackage = {
        source: 'npm',
        packageName,
        version: '1.0.0',
        integrity: `sha512-${suffix}`,
        tarballUrl: `https://registry.example/${suffix}.tgz`,
        repository: `https://github.com/integration/${suffix}`,
        indexedAt: new Date().toISOString(),
        packageManifest: {
          name: packageName,
          version: '1.0.0',
          description: '数据库集成测试插件',
          license: 'MIT',
        },
        manifest: {
          schemaVersion: 1,
          displayName: `集成测试 ${suffix}`,
          summary: '验证 PostgreSQL 搜索和发布投影。',
          categories: ['集成测试'],
          surfaces: ['host'],
          capabilities: { provides: ['tool:integration-test'] },
          compatibility: { dsh: '>=0.1.0-rc.5', node: '>=22.19.0' },
        },
      }
      await store.publishIndexedPackage(job, indexed)

      const completed = await store.getSubmission(submission.id)
      assert.equal(completed?.status, 'published')
      assert.equal(completed?.pluginSlug, expectedSlug)

      const search = await store.searchPlugins({ query: suffix })
      assert.equal(search.total, 1)
      assert.equal(search.items[0]?.artifact?.integrity, `sha512-${suffix}`)
    } finally {
      await store.client`DELETE FROM submissions WHERE requested_by = 'integration-test'`
      await store.client`DELETE FROM plugins WHERE package_name = ${packageName}`
      await store.close()
    }
  },
)
