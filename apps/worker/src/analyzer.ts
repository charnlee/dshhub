import type { ArtifactAnalysis, ArtifactFinding } from '@dshhub/contracts'
import { createHash, timingSafeEqual } from 'node:crypto'
import { Readable } from 'node:stream'
import { createGunzip } from 'node:zlib'
import tar from 'tar-stream'

const maxCompressedBytes = Number(
  process.env.MAX_ARTIFACT_BYTES ?? 25 * 1024 * 1024,
)
const maxUnpackedBytes = Number(
  process.env.MAX_UNPACKED_BYTES ?? 120 * 1024 * 1024,
)
const maxFiles = Number(process.env.MAX_ARTIFACT_FILES ?? 10_000)
const maxScannedFileBytes = 1024 * 1024

function verifyIntegrity(buffer: Buffer, integrity: string) {
  const separator = integrity.indexOf('-')
  if (separator < 1) throw new Error('制品 integrity 格式无效。')
  const algorithm = integrity.slice(0, separator)
  if (algorithm !== 'sha512' && algorithm !== 'sha256') {
    throw new Error(`不支持 integrity 算法 ${algorithm}。`)
  }
  const expected = Buffer.from(integrity.slice(separator + 1), 'base64')
  const actual = createHash(algorithm).update(buffer).digest()
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    throw new Error('下载制品与 npm integrity 不匹配。')
  }
}

function safeTarPath(path: string) {
  const normalized = path.replaceAll('\\', '/')
  if (normalized.startsWith('/') || normalized.split('/').includes('..')) {
    throw new Error(`制品包含不安全路径：${path}`)
  }
  return normalized
}

export function analyzeManifestScripts(
  packageManifest: Record<string, unknown>,
): ArtifactFinding[] {
  const scripts = packageManifest.scripts
  if (!scripts || typeof scripts !== 'object' || Array.isArray(scripts))
    return []
  const findings: ArtifactFinding[] = []
  for (const name of ['preinstall', 'install', 'postinstall']) {
    if (typeof (scripts as Record<string, unknown>)[name] === 'string') {
      findings.push({
        code: `lifecycle-${name}`,
        severity: 'high',
        message: `软件包包含 ${name} 生命周期脚本，安装时可能执行代码。`,
        path: 'package.json',
      })
    }
  }
  return findings
}

function inspectText(path: string, content: string): ArtifactFinding[] {
  const findings: ArtifactFinding[] = []
  if (/!!js(?:\/|\b)/.test(content)) {
    findings.push({
      code: 'dynamic-yaml-js',
      severity: 'high',
      message: 'Bundle 配置包含动态 JavaScript YAML 标签。',
      path,
    })
  }
  if (
    /node:child_process|from\s+['"]child_process|require\(['"]child_process/.test(
      content,
    )
  ) {
    findings.push({
      code: 'child-process',
      severity: 'high',
      message: '源代码引用了 child_process。',
      path,
    })
  }
  if (/node:fs|from\s+['"]fs['"]|require\(['"]fs['"]/.test(content)) {
    findings.push({
      code: 'filesystem-api',
      severity: 'warning',
      message: '源代码引用了 Node.js 文件系统 API。',
      path,
    })
  }
  return findings
}

async function downloadTarball(input: {
  url: string
  fetch: typeof globalThis.fetch
  allowedHosts: string[]
  sourceLabel: string
}) {
  const allowedHosts = new Set(input.allowedHosts)
  let currentUrl = new URL(input.url)
  let response: Response | undefined
  for (let redirects = 0; redirects <= 3; redirects += 1) {
    if (
      currentUrl.protocol !== 'https:' ||
      !allowedHosts.has(currentUrl.hostname)
    ) {
      throw new Error(`拒绝从未授权制品主机下载：${currentUrl.hostname}`)
    }
    response = await input.fetch(currentUrl, {
      headers: { accept: 'application/octet-stream' },
      redirect: 'manual',
      signal: AbortSignal.timeout(30_000),
    })
    if (![301, 302, 303, 307, 308].includes(response.status)) break
    const location = response.headers.get('location')
    if (!location || redirects === 3)
      throw new Error(`${input.sourceLabel} 制品重定向无效或次数过多。`)
    currentUrl = new URL(location, currentUrl)
  }
  if (!response) throw new Error(`无法下载 ${input.sourceLabel} 制品。`)
  if (!response.ok)
    throw new Error(
      `无法下载 ${input.sourceLabel} 制品：HTTP ${response.status}。`,
    )
  const declaredLength = Number(response.headers.get('content-length') ?? 0)
  if (declaredLength > maxCompressedBytes)
    throw new Error(`${input.sourceLabel} 制品压缩包超过大小限制。`)
  const compressed = Buffer.from(await response.arrayBuffer())
  if (compressed.byteLength > maxCompressedBytes)
    throw new Error(`${input.sourceLabel} 制品压缩包超过大小限制。`)
  return compressed
}

async function analyzeTarball(input: {
  compressed: Buffer
  packageManifest: Record<string, unknown>
  stripRootDirectory: boolean
  integrityVerified: boolean
}): Promise<ArtifactAnalysis> {
  const dsh = input.packageManifest.dsh as
    { bundle?: { patch?: unknown } } | undefined
  const patch = dsh?.bundle?.patch
  if (typeof patch !== 'string') throw new Error('无法确定 Bundle Patch 路径。')
  const expectedPatch = patch.replace(/^\.\//, '')
  const isExpectedPatch = (path: string) => {
    if (!input.stripRootDirectory) return path === `package/${expectedPatch}`
    const separator = path.indexOf('/')
    return separator > 0 && path.slice(separator + 1) === expectedPatch
  }
  const findings = analyzeManifestScripts(input.packageManifest)
  let fileCount = 0
  let unpackedBytes = 0
  let bundlePatchFound = false

  await new Promise<void>((resolve, reject) => {
    const extract = tar.extract()
    let settled = false
    const fail = (error: Error) => {
      if (settled) return
      settled = true
      reject(error)
    }
    extract.on('entry', (header, stream, next) => {
      try {
        const path = safeTarPath(header.name)
        fileCount += 1
        unpackedBytes += header.size ?? 0
        if (fileCount > maxFiles) throw new Error('npm 制品文件数量超过限制。')
        if (unpackedBytes > maxUnpackedBytes)
          throw new Error('npm 制品解压大小超过限制。')
        if (header.type === 'symlink' || header.type === 'link') {
          findings.push({
            code: 'archive-link',
            severity: 'warning',
            message: '制品包含符号链接或硬链接。',
            path,
          })
        }
        if (path.endsWith('.node')) {
          findings.push({
            code: 'native-addon',
            severity: 'high',
            message: '制品包含 Node.js 原生扩展。',
            path,
          })
        }
        if (isExpectedPatch(path)) bundlePatchFound = true

        const shouldScan =
          (isExpectedPatch(path) || /\.(?:[cm]?[jt]s|ya?ml)$/.test(path)) &&
          (header.size ?? 0) <= maxScannedFileBytes
        const chunks: Buffer[] = []
        if (shouldScan) stream.on('data', (chunk: Buffer) => chunks.push(chunk))
        stream.on('error', fail)
        stream.on('end', () => {
          if (shouldScan)
            findings.push(
              ...inspectText(path, Buffer.concat(chunks).toString('utf8')),
            )
          next()
        })
        stream.resume()
      } catch (cause) {
        stream.destroy()
        fail(cause instanceof Error ? cause : new Error(String(cause)))
      }
    })
    extract.on('finish', () => {
      if (settled) return
      settled = true
      if (!bundlePatchFound)
        return reject(new Error(`制品中不存在 Bundle Patch：${expectedPatch}`))
      resolve()
    })
    extract.on('error', fail)
    Readable.from(input.compressed)
      .pipe(createGunzip())
      .on('error', fail)
      .pipe(extract)
  })

  return {
    integrityVerified: input.integrityVerified,
    archiveSha256: createHash('sha256').update(input.compressed).digest('hex'),
    bundlePatchFound,
    fileCount,
    unpackedBytes,
    findings,
  }
}

export async function analyzeNpmTarball(input: {
  tarballUrl: string
  integrity: string
  packageManifest: Record<string, unknown>
  fetch?: typeof globalThis.fetch
  allowedHosts?: string[]
}): Promise<ArtifactAnalysis> {
  const compressed = await downloadTarball({
    url: input.tarballUrl,
    fetch: input.fetch ?? globalThis.fetch,
    allowedHosts: input.allowedHosts ?? ['registry.npmjs.org'],
    sourceLabel: 'npm',
  })
  verifyIntegrity(compressed, input.integrity)
  return analyzeTarball({
    compressed,
    packageManifest: input.packageManifest,
    stripRootDirectory: false,
    integrityVerified: true,
  })
}

export async function analyzeGithubTarball(input: {
  tarballUrl: string
  packageManifest: Record<string, unknown>
  fetch?: typeof globalThis.fetch
}): Promise<ArtifactAnalysis> {
  const compressed = await downloadTarball({
    url: input.tarballUrl,
    fetch: input.fetch ?? globalThis.fetch,
    allowedHosts: ['github.com', 'codeload.github.com'],
    sourceLabel: 'GitHub',
  })
  return analyzeTarball({
    compressed,
    packageManifest: input.packageManifest,
    stripRootDirectory: true,
    integrityVerified: true,
  })
}
