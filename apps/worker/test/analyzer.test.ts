import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import tar from 'tar-stream'

import { analyzeGithubTarball, analyzeNpmTarball } from '../src/analyzer.ts'

async function createArchive(files: Record<string, string>) {
  const pack = tar.pack()
  const chunks: Buffer[] = []
  pack.on('data', (chunk: Buffer) => chunks.push(chunk))
  const complete = new Promise<Buffer>((resolve, reject) => {
    pack.on('end', () => resolve(gzipSync(Buffer.concat(chunks))))
    pack.on('error', reject)
  })
  for (const [name, content] of Object.entries(files)) {
    await new Promise<void>((resolve, reject) => {
      pack.entry({ name }, content, (error) =>
        error ? reject(error) : resolve(),
      )
    })
  }
  pack.finalize()
  return complete
}

test('verifies npm integrity and inspects the bundle patch', async () => {
  const archive = await createArchive({
    'package/package.json': '{}',
    'package/cordis.patch.yml': 'plugins:\n  demo: ./dist/index.js\n',
    'package/dist/index.js': "import fs from 'node:fs'\n",
  })
  const integrity = `sha512-${createHash('sha512').update(archive).digest('base64')}`
  const analysis = await analyzeNpmTarball({
    tarballUrl: 'https://registry.example/plugin.tgz',
    integrity,
    packageManifest: { dsh: { bundle: { patch: './cordis.patch.yml' } } },
    fetch: async () => new Response(new Uint8Array(archive), { status: 200 }),
    allowedHosts: ['registry.example'],
  })

  assert.equal(analysis.integrityVerified, true)
  assert.equal(analysis.bundlePatchFound, true)
  assert.ok(
    analysis.findings.some((finding) => finding.code === 'filesystem-api'),
  )
})

test('rejects a tarball whose bytes do not match integrity', async () => {
  const archive = await createArchive({
    'package/cordis.patch.yml': 'plugins: {}',
  })
  await assert.rejects(
    analyzeNpmTarball({
      tarballUrl: 'https://registry.example/plugin.tgz',
      integrity: `sha512-${Buffer.alloc(64).toString('base64')}`,
      packageManifest: { dsh: { bundle: { patch: './cordis.patch.yml' } } },
      fetch: async () => new Response(new Uint8Array(archive), { status: 200 }),
      allowedHosts: ['registry.example'],
    }),
    /integrity/,
  )
})

test('downloads and scans a GitHub commit archive', async () => {
  const archive = await createArchive({
    'dsh-demo-0123456/cordis.patch.yml': 'plugins: {}',
    'dsh-demo-0123456/src/index.ts':
      "import { exec } from 'node:child_process'",
  })
  const analysis = await analyzeGithubTarball({
    tarballUrl:
      'https://github.com/example/dsh-demo/archive/0123456789abcdef.tar.gz',
    packageManifest: { dsh: { bundle: { patch: './cordis.patch.yml' } } },
    fetch: async () => new Response(new Uint8Array(archive), { status: 200 }),
  })
  assert.equal(analysis.bundlePatchFound, true)
  assert.match(analysis.archiveSha256 ?? '', /^[a-f0-9]{64}$/)
  assert.ok(
    analysis.findings.some((finding) => finding.code === 'child-process'),
  )
})
