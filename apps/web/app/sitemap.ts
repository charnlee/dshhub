import type { MetadataRoute } from 'next'

import { searchPlugins } from '@/lib/registry'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.DSHHUB_PUBLIC_URL ?? 'http://localhost:3000'
  const { items } = await searchPlugins(undefined, 1, 100)
  return [
    { url: base, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/plugins`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/docs`, changeFrequency: 'weekly', priority: 0.6 },
    ...items.map((plugin) => ({
      url: `${base}/plugins/${plugin.slug}`,
      lastModified: new Date(plugin.verifiedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ]
}
