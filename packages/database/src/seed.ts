import { plugins } from '@dshhub/catalog'
import type { DshHubManifest, IndexedPackage } from '@dshhub/contracts'

import { createPostgresRegistryStore } from './index.js'

const store = createPostgresRegistryStore()

try {
  await store.client`DELETE FROM submissions WHERE requested_by = 'development-seed'`
  for (const plugin of plugins) {
    const submission = await store.createSubmission(
      {
        source: 'npm',
        packageName: plugin.packageName,
        version: plugin.version,
      },
      'development-seed',
    )
    const job = await store.claimIndexJob('development-seed', submission.id)
    if (!job || job.submissionId !== submission.id) {
      throw new Error('种子任务没有按预期进入队列。')
    }

    const manifest: DshHubManifest = {
      schemaVersion: 1,
      displayName: plugin.displayName,
      summary: plugin.summary,
      categories: plugin.categories,
      surfaces: ['host'],
      capabilities: { provides: plugin.capabilities.map((item) => item.id) },
      compatibility: {
        dsh: plugin.verification.compatibility.harness,
        node: plugin.verification.compatibility.node,
      },
    }
    const indexed: IndexedPackage = {
      source: 'npm',
      packageName: plugin.packageName,
      version: plugin.version,
      integrity: `sha512-development-seed-${plugin.slug}`,
      tarballUrl: `https://registry.npmjs.org/${encodeURIComponent(plugin.packageName)}/-/${plugin.slug}.tgz`,
      repository: plugin.repository,
      manifest,
      packageManifest: {
        name: plugin.packageName,
        version: plugin.version,
        description: plugin.description,
        license: plugin.license,
        homepage: plugin.homepage,
        dsh: { bundle: { patch: './cordis.patch.yml' } },
        dshhub: manifest,
      },
      indexedAt: plugin.verifiedAt,
      publishedAt: plugin.publishedAt,
    }
    await store.publishIndexedPackage(job, indexed)
    await store.client`
      UPDATE plugins
      SET featured = ${Boolean(plugin.featured)},
          trust_level = ${plugin.trustLevel},
          downloads = ${plugin.downloads}
      WHERE package_name = ${plugin.packageName}
    `
  }
  console.info(`已写入 ${plugins.length} 个本地开发插件。`)
} finally {
  await store.close()
}
