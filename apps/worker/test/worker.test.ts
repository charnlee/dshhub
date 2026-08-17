import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { IndexedPackage } from '@dshhub/contracts'

import {
  publicationPolicyError,
  publicationReviewReason,
} from '../src/policy.ts'

function indexedPackage(): IndexedPackage {
  return {
    source: 'npm',
    packageName: '@alice/dsh-safe',
    version: '1.0.0',
    integrity: 'sha512-test',
    repository: 'https://github.com/alice/dsh-safe',
    indexedAt: new Date().toISOString(),
    packageManifest: {},
    manifest: {
      schemaVersion: 1,
      displayName: 'Safe plugin',
      summary: 'A safe plugin fixture',
      categories: ['test'],
      surfaces: ['host'],
      capabilities: { provides: ['tool:test'] },
      compatibility: { dsh: '>=0.1.0', node: '>=22.19.0' },
    },
    analysis: {
      integrityVerified: true,
      bundlePatchFound: true,
      fileCount: 2,
      unpackedBytes: 128,
      findings: [],
    },
  }
}

test('publication policy accepts a package without high-risk signals', () => {
  assert.equal(publicationPolicyError(indexedPackage()), undefined)
})

test('publication policy rejects high-risk findings', () => {
  const indexed = indexedPackage()
  indexed.analysis!.findings.push({
    code: 'lifecycle-script',
    severity: 'high',
    message: '检测到安装生命周期脚本',
  })
  assert.match(
    publicationPolicyError(indexed)?.message ?? '',
    /安全策略拒绝发布/,
  )
})

test('publication policy rejects declared shell permission', () => {
  const indexed = indexedPackage()
  indexed.manifest.permissions = { shell: true }
  assert.match(publicationPolicyError(indexed)?.message ?? '', /shell/)
})

test('publication policy sends warning findings to review', () => {
  const indexed = indexedPackage()
  indexed.analysis!.findings.push({
    code: 'filesystem-api',
    severity: 'warning',
    message: '源代码使用文件系统 API',
  })
  assert.match(publicationReviewReason(indexed) ?? '', /人工审核/)
})
