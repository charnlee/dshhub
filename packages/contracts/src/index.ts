export type PluginTrustLevel = 'verified' | 'community' | 'experimental'

export type VerificationState = 'passed' | 'warning' | 'pending' | 'failed'

export interface PluginCapability {
  id: string
  label: string
  kind: 'tool' | 'service' | 'provider' | 'interface'
}

export interface PluginPermission {
  id: string
  label: string
  detail: string
  risk: 'low' | 'medium' | 'high'
}

export interface PluginSummary {
  slug: string
  packageName: string
  displayName: string
  summary: string
  publisher: string
  version: string
  icon: string
  categories: string[]
  capabilities: PluginCapability[]
  trustLevel: PluginTrustLevel
  verifiedAt: string
  downloads: number
  featured?: boolean
}

export interface CompatibilityResult {
  harness: string
  node: string
  platforms: Array<'linux' | 'macos' | 'windows'>
  status: VerificationState
}

export interface VerificationReport {
  provenance: VerificationState
  staticAnalysis: VerificationState
  sandboxTest: VerificationState
  compatibility: CompatibilityResult
}

export interface PluginDetails extends PluginSummary {
  description: string
  repository: string
  homepage?: string
  license: string
  publishedAt: string
  permissions: PluginPermission[]
  verification: VerificationReport
  installCommand: string
  readme: string[]
  artifact?: {
    integrity: string
    tarballUrl?: string
  }
  analysis?: ArtifactAnalysis
}

export interface ArtifactFinding {
  code: string
  severity: 'info' | 'warning' | 'high'
  message: string
  path?: string
}

export interface ArtifactAnalysis {
  integrityVerified: boolean
  bundlePatchFound: boolean
  fileCount: number
  unpackedBytes: number
  findings: ArtifactFinding[]
}

export interface InstallPlan {
  schemaVersion: 1
  plugin: {
    slug: string
    packageName: string
    version: string
    integrity: string
  }
  target: {
    profile: string
  }
  changes: {
    dependencies: string[]
    bundles: string[]
    loaderEntries: string[]
    services: string[]
  }
  warnings: string[]
  requiresApproval: true
}

export interface DshHubManifest {
  schemaVersion: 1
  displayName: string
  summary: string
  categories: string[]
  surfaces: Array<'host' | 'web' | 'cli'>
  capabilities: {
    provides: string[]
    requires?: string[]
  }
  compatibility: {
    dsh: string
    node: string
  }
  permissions?: {
    network?: string[]
    filesystem?: string[]
    shell?: boolean
    installScripts?: boolean
  }
}

export type SubmissionSource = 'npm' | 'github'
export type SubmissionStatus = 'queued' | 'indexing' | 'published' | 'rejected'

export interface CreateSubmissionInput {
  source: SubmissionSource
  packageName?: string
  version?: string
  repository?: string
  ref?: string
}

export interface Submission {
  id: string
  source: SubmissionSource
  packageName?: string
  version?: string
  repository?: string
  ref?: string
  status: SubmissionStatus
  error?: string
  pluginSlug?: string
  createdAt: string
  updatedAt: string
}

export interface PublisherIdentity {
  id: string
  login: string
  displayName: string
  avatarUrl?: string
  role: 'publisher' | 'moderator' | 'admin'
}

export interface SearchPluginsResult {
  items: PluginDetails[]
  total: number
  page: number
  limit: number
}

export interface SearchPluginsInput {
  query?: string
  page?: number
  limit?: number
}

export interface IndexedPackage {
  source: SubmissionSource
  packageName: string
  version: string
  integrity: string
  tarballUrl?: string
  repository: string
  manifest: DshHubManifest
  packageManifest: Record<string, unknown>
  indexedAt: string
  publishedAt?: string
  analysis?: ArtifactAnalysis
}
