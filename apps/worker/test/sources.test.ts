import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  fetchGithubPackage,
  fetchNpmPackage,
  validatePackageManifest,
} from '../src/sources.ts'

const packageManifest = {
  name: '@example/dsh-demo',
  version: '1.2.3',
  description: 'Demo plugin',
  license: 'MIT',
  repository: 'https://github.com/example/dsh-demo',
  dsh: { bundle: { patch: './cordis.patch.yml' } },
  dshhub: {
    schemaVersion: 1,
    displayName: '演示插件',
    summary: '用于测试索引流程。',
    categories: ['开发工具'],
    surfaces: ['host'],
    capabilities: { provides: ['tool:demo'] },
    compatibility: { dsh: '>=0.1.0-rc.5', node: '>=22.19.0' },
  },
}

test('validates the DSH Hub package contract', () => {
  assert.equal(validatePackageManifest(packageManifest).displayName, '演示插件')
  assert.throws(
    () => validatePackageManifest({ ...packageManifest, dshhub: undefined }),
    /dshhub/,
  )
})

test('indexes an immutable npm release', async () => {
  const fetch = async () =>
    new Response(
      JSON.stringify({
        'dist-tags': { latest: '1.2.3' },
        time: { '1.2.3': '2026-08-01T00:00:00.000Z' },
        versions: {
          '1.2.3': {
            ...packageManifest,
            dist: {
              integrity: 'sha512-demo',
              tarball: 'https://registry.example/demo.tgz',
            },
          },
        },
      }),
      { status: 200 },
    )
  const indexed = await fetchNpmPackage(
    { source: 'npm', packageName: '@example/dsh-demo' },
    { fetch, analyzeArtifacts: false },
  )
  assert.equal(indexed.version, '1.2.3')
  assert.equal(indexed.integrity, 'sha512-demo')
  assert.equal(indexed.publishedAt, '2026-08-01T00:00:00.000Z')
})

test('pins a GitHub submission to the resolved commit SHA', async () => {
  const fetch = async (input: string | URL | Request) => {
    const url = String(input)
    if (url.includes('/commits/')) {
      return new Response(
        JSON.stringify({
          sha: '0123456789abcdef',
          commit: { tree: { sha: 'tree-0123456789abcdef' } },
        }),
        { status: 200 },
      )
    }
    return new Response(
      JSON.stringify({
        encoding: 'base64',
        content: Buffer.from(JSON.stringify(packageManifest)).toString(
          'base64',
        ),
        sha: 'package-json-blob-sha',
      }),
      { status: 200 },
    )
  }
  const indexed = await fetchGithubPackage(
    { source: 'github', repository: 'https://github.com/example/dsh-demo' },
    { fetch, analyzeArtifacts: false },
  )
  assert.equal(indexed.integrity, 'git:0123456789abcdef')
  assert.match(indexed.tarballUrl!, /0123456789abcdef/)
})
