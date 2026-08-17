export interface GithubStarStore {
  listGithubRepositories(): Promise<Array<{ repository: string }>>
  updateGithubStars(repository: string, stars: number): Promise<void>
}

function githubApiUrl(repository: string) {
  const url = new URL(repository)
  if (url.protocol !== 'https:' || url.hostname !== 'github.com') return
  const [owner, rawRepo] = url.pathname.split('/').filter(Boolean)
  const repo = rawRepo?.replace(/\.git$/, '')
  if (!owner || !repo) return
  return `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
}

export async function syncGithubStars(
  store: GithubStarStore,
  options: { fetch?: typeof globalThis.fetch; token?: string } = {},
) {
  const request = options.fetch ?? globalThis.fetch
  const repositories = await store.listGithubRepositories()
  let updated = 0
  let failed = 0

  const syncRepository = async ({ repository }: { repository: string }) => {
    const apiUrl = githubApiUrl(repository)
    if (!apiUrl) return
    try {
      const headers: Record<string, string> = {
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
      }
      if (options.token) headers.authorization = `Bearer ${options.token}`
      const response = await request(apiUrl, {
        headers,
        signal: AbortSignal.timeout(15_000),
      })
      if (!response.ok) throw new Error(`GitHub API ${response.status}`)
      const metadata = (await response.json()) as {
        stargazers_count?: unknown
      }
      if (
        typeof metadata.stargazers_count !== 'number' ||
        !Number.isFinite(metadata.stargazers_count)
      ) {
        throw new Error('GitHub API 缺少 stargazers_count')
      }
      await store.updateGithubStars(repository, metadata.stargazers_count)
      updated += 1
    } catch (error) {
      failed += 1
      console.error(`同步 ${repository} Star 失败`, error)
    }
  }
  for (let index = 0; index < repositories.length; index += 2) {
    await Promise.all(repositories.slice(index, index + 2).map(syncRepository))
  }
  return { updated, failed }
}
