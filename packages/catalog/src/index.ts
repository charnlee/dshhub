import type { PluginDetails } from '@dshhub/contracts'

export const plugins: PluginDetails[] = [
  {
    slug: 'github-toolkit',
    packageName: '@dshhub/github-toolkit',
    displayName: 'GitHub 工具箱',
    summary: '让 Harness 搜索仓库、管理 Issue 并审查 Pull Request。',
    publisher: 'DSH Hub',
    version: '1.4.2',
    icon: 'github',
    categories: ['开发工具', 'GitHub'],
    capabilities: [
      { id: 'tool:github-search', label: '仓库搜索', kind: 'tool' },
      { id: 'tool:github-pr', label: 'Pull Request 审查', kind: 'tool' },
    ],
    trustLevel: 'verified',
    verifiedAt: '2026-08-12T08:00:00.000Z',
    downloads: 12840,
    featured: true,
    description:
      '专注的 GitHub 集成，为 Harness 提供仓库搜索、Issue 分流和 Pull Request 审查工具。',
    repository: 'https://github.com/dshhub/github-toolkit',
    homepage: 'https://dshhub.dev/plugins/github-toolkit',
    license: 'MIT',
    publishedAt: '2026-08-08T08:00:00.000Z',
    permissions: [
      {
        id: 'network:github',
        label: 'GitHub 网络访问',
        detail: '仅连接 api.github.com 和 github.com。',
        risk: 'medium',
      },
      {
        id: 'secret:github-token',
        label: 'GitHub Token',
        detail: '读取目标 Harness Profile 中选定的凭据。',
        risk: 'medium',
      },
    ],
    verification: {
      provenance: 'passed',
      staticAnalysis: 'passed',
      sandboxTest: 'passed',
      compatibility: {
        harness: '>=0.1.0-rc.5 <0.2.0',
        node: '>=22.19.0',
        platforms: ['linux', 'macos', 'windows'],
        status: 'passed',
      },
    },
    installCommand: 'dsh hub install @dshhub/github-toolkit --profile coding',
    readme: [
      '搜索代码与仓库，同时避免把大段响应塞入当前模型上下文。',
      '用明确区分读写的工具处理 Issue，让授权策略能够准确控制。',
      '结合文件级上下文和结构化发现审查 Pull Request。',
    ],
  },
  {
    slug: 'local-memory',
    packageName: '@dshhub/local-memory',
    displayName: '本地记忆',
    summary: '完全保存在本机、可搜索的私有长期记忆。',
    publisher: 'Paper Lantern',
    version: '0.9.1',
    icon: 'database',
    categories: ['记忆', '本地优先'],
    capabilities: [
      { id: 'service:memory', label: '长期记忆', kind: 'service' },
      { id: 'tool:memory-search', label: '语义回忆', kind: 'tool' },
    ],
    trustLevel: 'verified',
    verifiedAt: '2026-08-10T08:00:00.000Z',
    downloads: 8932,
    featured: true,
    description:
      '本地优先的记忆提供者，支持作用域集合和语义检索，不需要云端账户。',
    repository: 'https://github.com/paper-lantern/dsh-local-memory',
    license: 'Apache-2.0',
    publishedAt: '2026-08-02T08:00:00.000Z',
    permissions: [
      {
        id: 'filesystem:data',
        label: 'Profile 数据目录',
        detail: '在选定 Profile 下读写自己的数据库。',
        risk: 'low',
      },
    ],
    verification: {
      provenance: 'passed',
      staticAnalysis: 'passed',
      sandboxTest: 'passed',
      compatibility: {
        harness: '>=0.1.0-rc.5 <0.2.0',
        node: '>=22.19.0',
        platforms: ['linux', 'macos'],
        status: 'passed',
      },
    },
    installCommand: 'dsh hub install @dshhub/local-memory --profile default',
    readme: [
      '把记忆保存在 Profile 作用域内的 SQLite 数据库。',
      '控制哪些 Agent 和对话能够读取每个集合。',
      '使用开放格式导出全部数据。',
    ],
  },
  {
    slug: 'model-router',
    packageName: '@northstar/dsh-model-router',
    displayName: '模型路由器',
    summary: '根据成本、延迟、上下文长度和能力把任务路由到不同模型。',
    publisher: 'Northstar Labs',
    version: '2.1.0-beta.3',
    icon: 'route',
    categories: ['模型', '路由'],
    capabilities: [
      { id: 'provider:model-router', label: '模型路由', kind: 'provider' },
      { id: 'service:usage-policy', label: '用量策略', kind: 'service' },
    ],
    trustLevel: 'experimental',
    verifiedAt: '2026-08-13T08:00:00.000Z',
    downloads: 3460,
    featured: true,
    description:
      '策略驱动的模型提供者，为每个请求选择上游模型，并记录可解释的路由决策。',
    repository: 'https://github.com/northstar-labs/dsh-model-router',
    license: 'MIT',
    publishedAt: '2026-08-11T08:00:00.000Z',
    permissions: [
      {
        id: 'network:model-providers',
        label: '模型提供者网络访问',
        detail: '连接 Profile 所有者配置的模型端点。',
        risk: 'high',
      },
      {
        id: 'secret:provider-keys',
        label: '提供者凭据',
        detail: '转发模型请求时使用已配置的提供者密钥。',
        risk: 'high',
      },
    ],
    verification: {
      provenance: 'passed',
      staticAnalysis: 'warning',
      sandboxTest: 'passed',
      compatibility: {
        harness: '>=0.1.0-rc.7 <0.2.0',
        node: '>=22.19.0',
        platforms: ['linux', 'macos'],
        status: 'warning',
      },
    },
    installCommand:
      'dsh hub install @northstar/dsh-model-router --profile default',
    readme: [
      '把路由策略声明为数据，而不是嵌入提示词。',
      '查看每次路由决策的原因和预估成本。',
      '为交互任务和后台任务应用不同策略。',
    ],
  },
  {
    slug: 'browser-observer',
    packageName: '@mosaic/dsh-browser-observer',
    displayName: '浏览器观察器',
    summary: '在用户明确控制下读取浏览器页面和无障碍树。',
    publisher: 'Mosaic',
    version: '0.6.0',
    icon: 'globe',
    categories: ['浏览器', '研究'],
    capabilities: [
      { id: 'tool:browser-read', label: '页面观察', kind: 'tool' },
    ],
    trustLevel: 'community',
    verifiedAt: '2026-08-09T08:00:00.000Z',
    downloads: 5104,
    description:
      '面向只读场景的浏览器桥接器，向 Harness 提供可见页面内容和无障碍结构。',
    repository: 'https://github.com/mosaic-labs/dsh-browser-observer',
    license: 'MPL-2.0',
    publishedAt: '2026-07-28T08:00:00.000Z',
    permissions: [
      {
        id: 'browser:active-tab',
        label: '活动浏览器标签页',
        detail: '只有在用户授权后才读取当前活动标签页。',
        risk: 'medium',
      },
    ],
    verification: {
      provenance: 'pending',
      staticAnalysis: 'passed',
      sandboxTest: 'passed',
      compatibility: {
        harness: '>=0.1.0-rc.5 <0.2.0',
        node: '>=22.19.0',
        platforms: ['linux', 'macos', 'windows'],
        status: 'passed',
      },
    },
    installCommand:
      'dsh hub install @mosaic/dsh-browser-observer --profile research',
    readme: [
      '把页面读取与浏览器修改工具明确分离。',
      '每次会话前都要求可见的浏览器权限授权。',
      '返回紧凑的无障碍数据，降低模型上下文开销。',
    ],
  },
]

export function findPlugin(slug: string): PluginDetails | undefined {
  return plugins.find((plugin) => plugin.slug === slug)
}
