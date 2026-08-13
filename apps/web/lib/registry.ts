import { findPlugin, plugins } from '@dshhub/catalog'
import type { PluginDetails, SearchPluginsResult } from '@dshhub/contracts'

const apiUrl = process.env.DSHHUB_API_URL?.replace(/\/$/, '')

function searchPreview(
  query?: string,
  page = 1,
  limit = 20,
): SearchPluginsResult {
  const term = query?.trim().toLowerCase()
  const items = term
    ? plugins.filter((plugin) =>
        [
          plugin.displayName,
          plugin.packageName,
          plugin.summary,
          plugin.publisher,
          ...plugin.categories,
          ...plugin.capabilities.flatMap((capability) => [
            capability.id,
            capability.label,
          ]),
        ].some((value) => value.toLowerCase().includes(term)),
      )
    : plugins
  const normalizedPage = Math.max(1, page)
  const normalizedLimit = Math.min(100, Math.max(1, limit))
  const offset = (normalizedPage - 1) * normalizedLimit
  return {
    items: items.slice(offset, offset + normalizedLimit),
    total: items.length,
    page: normalizedPage,
    limit: normalizedLimit,
  }
}

export async function searchPlugins(
  query?: string,
  page = 1,
  limit = 20,
): Promise<SearchPluginsResult> {
  if (!apiUrl) return searchPreview(query, page, limit)
  const url = new URL('/v1/plugins', apiUrl)
  if (query) url.searchParams.set('q', query)
  url.searchParams.set('page', String(page))
  url.searchParams.set('limit', String(limit))
  const response = await fetch(url, { next: { revalidate: 60 } })
  if (!response.ok) throw new Error(`插件搜索失败：HTTP ${response.status}`)
  return response.json() as Promise<SearchPluginsResult>
}

export async function getPlugin(
  slug: string,
): Promise<PluginDetails | undefined> {
  if (!apiUrl) return findPlugin(slug)
  const response = await fetch(
    `${apiUrl}/v1/plugins/${encodeURIComponent(slug)}`,
    {
      next: { revalidate: 60 },
    },
  )
  if (response.status === 404) return undefined
  if (!response.ok) throw new Error(`插件读取失败：HTTP ${response.status}`)
  return response.json() as Promise<PluginDetails>
}
