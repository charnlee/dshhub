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
      const publisher = await store.upsertGithubPublisher({
        githubId: `integration-${suffix}`,
        login: `integration-${suffix}`,
        displayName: `Integration ${suffix}`,
      })
      const sessionToken = `integration-session-${suffix}`
      const sessionExpiresAt = new Date(Date.now() + 60_000)
      await store.createWebSession(publisher.id, sessionToken, sessionExpiresAt)
      assert.equal(
        (await store.getPublisherBySession(sessionToken))?.id,
        publisher.id,
      )

      const submission = await store.createSubmission(
        { source: 'npm', packageName, version: '1.0.0' },
        'integration-test',
      )
      assert.equal(submission.status, 'queued')
      const duplicate = await store.createSubmission(
        { source: 'npm', packageName, version: '1.0.0' },
        'integration-test',
      )
      assert.equal(duplicate.id, submission.id)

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
        analysis: {
          integrityVerified: true,
          bundlePatchFound: true,
          fileCount: 3,
          unpackedBytes: 256,
          findings: [],
        },
        readme: ['数据库集成测试 README。'],
      }
      await store.publishIndexedPackage(job, indexed)

      const completed = await store.getSubmission(submission.id)
      assert.equal(completed?.status, 'published')
      assert.equal(completed?.pluginSlug, expectedSlug)

      const search = await store.searchPlugins({ query: suffix })
      assert.equal(search.total, 1)
      assert.equal(search.items[0]?.artifact?.integrity, `sha512-${suffix}`)
      assert.deepEqual(search.items[0]?.readme, ['数据库集成测试 README。'])
      await store.updateGithubStars(indexed.repository, 42)
      assert.equal((await store.getPlugin(expectedSlug))?.githubStars, 42)
      const filtered = await store.searchPlugins({
        category: '集成测试',
        trustLevel: 'community',
      })
      assert.ok(filtered.items.some((plugin) => plugin.slug === expectedSlug))

      const olderSubmission = await store.createSubmission(
        { source: 'npm', packageName, version: '0.9.0' },
        'integration-test',
      )
      const olderJob = await store.claimIndexJob(
        'integration-test-worker',
        olderSubmission.id,
      )
      assert.ok(olderJob)
      await store.publishIndexedPackage(olderJob, {
        ...indexed,
        version: '0.9.0',
        indexedAt: new Date(Date.now() + 60_000).toISOString(),
        publishedAt: new Date(Date.now() + 60_000).toISOString(),
      })
      assert.equal((await store.getPlugin(expectedSlug))?.version, '1.0.0')

      const reviewPackage = `@integration/dsh-review-${suffix}`
      const reviewSubmission = await store.createSubmission(
        { source: 'npm', packageName: reviewPackage, version: '1.0.0' },
        'integration-test',
      )
      const reviewJob = await store.claimIndexJob(
        'integration-test-worker',
        reviewSubmission.id,
      )
      assert.ok(reviewJob)
      await store.holdIndexJob(
        reviewJob,
        { ...indexed, packageName: reviewPackage },
        '需要人工审核：文件系统访问',
      )
      const queue = await store.listSubmissions('review_required')
      assert.ok(queue.some((item) => item.id === reviewSubmission.id))
      const approved = await store.reviewSubmission({
        id: reviewSubmission.id,
        action: 'approve',
        reviewedBy: 'integration-moderator',
      })
      assert.equal(approved?.status, 'queued')
      const approvedJob = await store.claimIndexJob(
        'integration-test-worker',
        reviewSubmission.id,
      )
      assert.equal(approvedJob?.reviewApproved, true)
      await store.rejectIndexJob(approvedJob!, new Error('测试清理'))

      const leasePackage = `@integration/dsh-lease-${suffix}`
      const leaseSubmission = await store.createSubmission(
        { source: 'npm', packageName: leasePackage },
        'integration-test',
      )
      await store.client`
        UPDATE index_jobs
        SET status = 'running', locked_at = now() - interval '20 minutes',
            locked_by = 'dead-worker'
        WHERE submission_id = ${leaseSubmission.id}
      `
      const recovered = await store.claimIndexJob(
        'replacement-worker',
        leaseSubmission.id,
      )
      assert.equal(recovered?.submissionId, leaseSubmission.id)
      await store.rejectIndexJob(recovered!, new Error('测试清理'))

      const exhaustedPackage = `@integration/dsh-exhausted-${suffix}`
      const exhaustedSubmission = await store.createSubmission(
        { source: 'npm', packageName: exhaustedPackage },
        'integration-test',
      )
      await store.client`
        UPDATE index_jobs
        SET status = 'running', attempts = max_attempts,
            locked_at = now() - interval '20 minutes', locked_by = 'dead-worker'
        WHERE submission_id = ${exhaustedSubmission.id}
      `
      const exhaustedClaim = await store.claimIndexJob(
        'replacement-worker',
        exhaustedSubmission.id,
      )
      assert.equal(exhaustedClaim, undefined)
      const exhaustedResult = await store.getSubmission(exhaustedSubmission.id)
      assert.equal(exhaustedResult?.status, 'rejected')
      assert.match(exhaustedResult?.error ?? '', /耗尽最大尝试次数/)

      const visitorHash = `integration-visitor-${suffix}`
      await store.recordPageView({
        viewKey: `integration-view-${suffix}-1`,
        visitorHash,
        path: `/plugins/${expectedSlug}`,
        referrerHost: 'github.com',
      })
      await store.recordPageView({
        viewKey: `integration-view-${suffix}-2`,
        visitorHash,
        path: `/plugins/${expectedSlug}`,
        referrerHost: 'github.com',
      })
      const analytics = await store.analyticsSummary()
      assert.ok(analytics.today.views >= 2)
      assert.ok(
        analytics.topPages.some((item) => item.path.includes(expectedSlug)),
      )
    } finally {
      await store.client`
        DELETE FROM page_views
        WHERE visitor_hash = ${`integration-visitor-${suffix}`}
      `
      await store.client`DELETE FROM submissions WHERE requested_by = 'integration-test'`
      await store.client`DELETE FROM plugins WHERE package_name = ${packageName}`
      await store.client`DELETE FROM publishers WHERE github_id = ${`integration-${suffix}`}`
      await store.close()
    }
  },
)
