import type {
  CreateSubmissionInput,
  DshHubManifest,
  IndexedPackage,
} from '@dshhub/contracts'

import { analyzeGithubTarball, analyzeNpmTarball } from './analyzer.ts'

export interface SourceOptions {
  fetch?: typeof globalThis.fetch
  githubToken?: string
  npmRegistry?: string
  publisherLogin?: string
  analyzeArtifacts?: boolean
}

export function readmeParagraphs(markdown: unknown) {
  if (typeof markdown !== 'string') return []
  return markdown
    .replace(/```[\s\S]*?```/g, '')
    .replace(/<[^>]+>/g, '')
    .split(/\n\s*\n/)
    .map((paragraph) =>
      paragraph
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/^[-*+]\s+/gm, '')
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/[`*_~]/g, '')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter((paragraph) => paragraph.length >= 10)
    .slice(0, 12)
    .map((paragraph) => paragraph.slice(0, 800))
}

function assertRecord(
  value: unknown,
  label: string,
): asserts value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} 必须是对象。`)
  }
}

export function validatePackageManifest(packageManifest: unknown) {
  assertRecord(packageManifest, 'package.json')
  if (typeof packageManifest.name !== 'string' || !packageManifest.name) {
    throw new Error('package.json 缺少有效的 name。')
  }
  if (typeof packageManifest.version !== 'string' || !packageManifest.version) {
    throw new Error('package.json 缺少有效的 version。')
  }

  const dsh = packageManifest.dsh
  assertRecord(dsh, 'package.json#dsh')
  const bundle = dsh.bundle
  assertRecord(bundle, 'package.json#dsh.bundle')
  if (typeof bundle.patch !== 'string' || !bundle.patch) {
    throw new Error('插件必须声明 dsh.bundle.patch。')
  }

  const hub = packageManifest.dshhub
  assertRecord(hub, 'package.json#dshhub')
  if (hub.schemaVersion !== 1)
    throw new Error('仅支持 dshhub.schemaVersion = 1。')
  if (typeof hub.displayName !== 'string' || typeof hub.summary !== 'string') {
    throw new Error('dshhub 必须声明 displayName 和 summary。')
  }
  if (
    !Array.isArray(hub.categories) ||
    !hub.categories.every((item) => typeof item === 'string')
  ) {
    throw new Error('dshhub.categories 必须是字符串数组。')
  }
  if (!Array.isArray(hub.surfaces))
    throw new Error('dshhub.surfaces 必须是数组。')
  assertRecord(hub.capabilities, 'package.json#dshhub.capabilities')
  if (
    !Array.isArray(hub.capabilities.provides) ||
    !hub.capabilities.provides.every((item) => typeof item === 'string')
  ) {
    throw new Error('dshhub.capabilities.provides 必须是字符串数组。')
  }
  assertRecord(hub.compatibility, 'package.json#dshhub.compatibility')
  if (
    typeof hub.compatibility.dsh !== 'string' ||
    typeof hub.compatibility.node !== 'string'
  ) {
    throw new Error('dshhub.compatibility 必须声明 dsh 和 node。')
  }

  return hub as unknown as DshHubManifest
}

function repositoryUrl(
  packageManifest: Record<string, unknown>,
  fallback: string,
) {
  const repository = packageManifest.repository
  if (typeof repository === 'string')
    return repository.replace(/^git\+/, '').replace(/\.git$/, '')
  if (repository && typeof repository === 'object' && 'url' in repository) {
    const url = (repository as { url?: unknown }).url
    if (typeof url === 'string')
      return url.replace(/^git\+/, '').replace(/\.git$/, '')
  }
  return fallback
}

function assertRepositoryOwnership(
  repository: string,
  publisherLogin?: string,
) {
  if (!publisherLogin || publisherLogin === 'development-seed') return
  const url = new URL(repository)
  if (url.hostname !== 'github.com') {
    throw new Error('当前只接受关联 GitHub 公开源代码的插件。')
  }
  const owner = url.pathname.split('/').filter(Boolean)[0]?.toLowerCase()
  if (owner !== publisherLogin.toLowerCase()) {
    throw new Error(
      `GitHub 仓库所有者 ${owner ?? '未知'} 与发布者 ${publisherLogin} 不匹配。`,
    )
  }
}

export async function fetchNpmPackage(
  input: CreateSubmissionInput,
  options: SourceOptions = {},
): Promise<IndexedPackage> {
  if (!input.packageName) throw new Error('npm 索引任务缺少 packageName。')
  const request = options.fetch ?? globalThis.fetch
  const registry = (
    options.npmRegistry ?? 'https://registry.npmjs.org'
  ).replace(/\/$/, '')
  const response = await request(
    `${registry}/${encodeURIComponent(input.packageName)}`,
    {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(15_000),
    },
  )
  if (!response.ok) throw new Error(`npm registry 返回 ${response.status}。`)
  const metadata = (await response.json()) as Record<string, unknown>
  const versions = metadata.versions as
    Record<string, Record<string, unknown>> | undefined
  const tags = metadata['dist-tags'] as Record<string, string> | undefined
  const version = input.version ?? tags?.latest
  if (!version || !versions?.[version])
    throw new Error('找不到请求的 npm 版本。')
  const packageManifest = versions[version]!
  const hubManifest = validatePackageManifest(packageManifest)
  const dist = packageManifest.dist as Record<string, unknown> | undefined
  const integrity =
    typeof dist?.integrity === 'string' ? dist.integrity : undefined
  if (!integrity)
    throw new Error('npm 版本缺少 dist.integrity，拒绝建立发布记录。')
  const repository = repositoryUrl(packageManifest, input.repository ?? '')
  if (!repository) throw new Error('npm 软件包必须关联公开源代码仓库。')
  assertRepositoryOwnership(repository, options.publisherLogin)
  const publishTimes = metadata.time as Record<string, string> | undefined
  const tarballUrl =
    typeof dist?.tarball === 'string' ? dist.tarball : undefined
  if (!tarballUrl) throw new Error('npm 版本缺少 dist.tarball。')
  const analysis =
    options.analyzeArtifacts === false
      ? undefined
      : await analyzeNpmTarball({
          tarballUrl,
          integrity,
          packageManifest,
          fetch: request,
          allowedHosts: [new URL(registry).hostname],
        })

  return {
    source: 'npm',
    packageName: input.packageName,
    version,
    integrity,
    tarballUrl,
    repository,
    manifest: hubManifest,
    packageManifest,
    indexedAt: new Date().toISOString(),
    publishedAt: publishTimes?.[version],
    analysis,
    readme: readmeParagraphs(metadata.readme),
  }
}

function parseGithubRepository(repository: string) {
  const url = new URL(repository)
  if (url.protocol !== 'https:' || url.hostname !== 'github.com') {
    throw new Error('只支持 github.com HTTPS 仓库。')
  }
  const [owner, rawRepo] = url.pathname.replace(/^\//, '').split('/')
  const repo = rawRepo?.replace(/\.git$/, '')
  if (!owner || !repo) throw new Error('GitHub 仓库地址无效。')
  return { owner, repo }
}

async function fetchGithubReadme(input: {
  owner: string
  repo: string
  commitSha: string
  request: typeof globalThis.fetch
  headers: Record<string, string>
}) {
  try {
    const response = await input.request(
      `https://api.github.com/repos/${input.owner}/${input.repo}/readme?ref=${input.commitSha}`,
      {
        headers: input.headers,
        signal: AbortSignal.timeout(15_000),
      },
    )
    if (!response.ok) return []
    const document = (await response.json()) as Record<string, unknown>
    if (document.encoding !== 'base64' || typeof document.content !== 'string')
      return []
    return readmeParagraphs(
      Buffer.from(document.content.replaceAll('\n', ''), 'base64').toString(
        'utf8',
      ),
    )
  } catch {
    // README is optional metadata; a transient GitHub API failure must not
    // invalidate an otherwise verified immutable release.
    return []
  }
}

export async function fetchGithubPackage(
  input: CreateSubmissionInput,
  options: SourceOptions = {},
): Promise<IndexedPackage> {
  if (!input.repository) throw new Error('GitHub 索引任务缺少 repository。')
  const { owner, repo } = parseGithubRepository(input.repository)
  const request = options.fetch ?? globalThis.fetch
  const headers: Record<string, string> = {
    accept: 'application/vnd.github+json',
    'x-github-api-version': '2022-11-28',
  }
  if (options.githubToken)
    headers.authorization = `Bearer ${options.githubToken}`
  assertRepositoryOwnership(input.repository, options.publisherLogin)
  const commitRef = encodeURIComponent(input.ref ?? 'HEAD')
  const commitResponse = await request(
    `https://api.github.com/repos/${owner}/${repo}/commits/${commitRef}`,
    { headers, signal: AbortSignal.timeout(15_000) },
  )
  if (!commitResponse.ok)
    throw new Error(`GitHub Commit API 返回 ${commitResponse.status}。`)
  const commit = (await commitResponse.json()) as Record<string, unknown>
  const commitSha = typeof commit.sha === 'string' ? commit.sha : undefined
  if (!commitSha) throw new Error('GitHub 响应缺少 Commit SHA。')

  const response = await request(
    `https://api.github.com/repos/${owner}/${repo}/contents/package.json?ref=${commitSha}`,
    { headers, signal: AbortSignal.timeout(15_000) },
  )
  if (!response.ok) throw new Error(`GitHub API 返回 ${response.status}。`)
  const document = (await response.json()) as Record<string, unknown>
  if (document.encoding !== 'base64' || typeof document.content !== 'string') {
    throw new Error('GitHub package.json 响应格式无效。')
  }
  const packageManifest = JSON.parse(
    Buffer.from(document.content.replaceAll('\n', ''), 'base64').toString(
      'utf8',
    ),
  ) as Record<string, unknown>
  const hubManifest = validatePackageManifest(packageManifest)
  if (input.version && input.version !== packageManifest.version) {
    throw new Error('提交版本与 GitHub package.json 版本不一致。')
  }
  const tarballUrl = `https://github.com/${owner}/${repo}/archive/${commitSha}.tar.gz`
  const analysis =
    options.analyzeArtifacts === false
      ? undefined
      : await analyzeGithubTarball({
          tarballUrl,
          packageManifest,
          fetch: request,
        })
  const readme = await fetchGithubReadme({
    owner,
    repo,
    commitSha,
    request,
    headers,
  })

  return {
    source: 'github',
    packageName: String(packageManifest.name),
    version: input.version ?? String(packageManifest.version),
    integrity: `git:${commitSha}`,
    tarballUrl,
    repository: `https://github.com/${owner}/${repo}`,
    manifest: hubManifest,
    packageManifest,
    indexedAt: new Date().toISOString(),
    publishedAt: new Date().toISOString(),
    analysis,
    readme,
  }
}

export function fetchIndexedPackage(
  input: CreateSubmissionInput,
  options?: SourceOptions,
) {
  return input.source === 'npm'
    ? fetchNpmPackage(input, options)
    : fetchGithubPackage(input, options)
}
