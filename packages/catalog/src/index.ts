import type { PluginDetails, VerificationReport } from '@dshhub/contracts'

const auditedAt = '2026-08-17T02:00:00.000Z'
const harnessCompatibility = '>=0.1.0-rc.6 <0.2.0'

function pendingVerification(
  node = '>=22.19.0',
  platforms: VerificationReport['compatibility']['platforms'] = [
    'linux',
    'macos',
    'windows',
  ],
): VerificationReport {
  return {
    provenance: 'pending',
    staticAnalysis: 'pending',
    sandboxTest: 'pending',
    compatibility: {
      harness: harnessCompatibility,
      node,
      platforms,
      status: 'pending',
    },
  }
}

export const plugins: PluginDetails[] = [
  {
    slug: 'deepseek-harness-tui--dsh-tui',
    packageName: '@deepseek-harness-tui/dsh-tui',
    displayName: 'DSH TUI',
    summary: '为 DeepSeek Harness 提供 Claude Code 风格的完整终端交互界面。',
    publisher: 'ccch1mneyyy',
    version: '0.7.3',
    icon: 'terminal',
    categories: ['终端界面', '开发工具'],
    capabilities: [
      { id: 'interface:tui', label: '终端界面', kind: 'interface' },
      { id: 'service:turn-rewind', label: '对话回滚', kind: 'service' },
    ],
    trustLevel: 'community',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 1533,
    featured: true,
    description:
      '带鲸鱼状态栏、流式思考、上下文进度、TPS 显示和双击 Esc 回滚能力的 DSH 终端入口。',
    repository: 'https://github.com/ccch1mneyyy/dsh-TUI',
    homepage: 'https://github.com/ccch1mneyyy/dsh-TUI#readme',
    license: 'MIT',
    publishedAt: '2026-08-16T18:09:01.971Z',
    permissions: [],
    verification: pendingVerification('^22.19 || >=24'),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile default add @deepseek-harness-tui/dsh-tui@0.7.3',
    readme: [
      '使用完整屏幕终端界面运行 DeepSeek Harness Agent。',
      '显示实时状态、上下文占用、流式思考和每秒 Token 数。',
      '支持通过双击 Esc 回滚对话轮次。',
    ],
    artifact: {
      integrity:
        'sha512-n0YYjdPryJVKCpx13fOYjdeFv4CfXfLx/rMGh3lElGN2iUZbzewSZQu9Q7x878UIeR3PqaHV9OlDGWcWes2/cg==',
      tarballUrl:
        'https://registry.npmjs.org/@deepseek-harness-tui/dsh-tui/-/dsh-tui-0.7.3.tgz',
    },
  },
  {
    slug: 'anionex--dsh-vision-toolkit',
    packageName: '@anionex/dsh-vision-toolkit',
    displayName: 'DSH Vision Toolkit',
    summary: '为纯文本 Agent 增加图片问答、OCR、定位和 UI 还原能力。',
    publisher: 'Anionex',
    version: '0.1.13',
    icon: 'eye',
    categories: ['视觉', 'Agent 工具'],
    capabilities: [
      { id: 'tool:vision-qa', label: '图片问答', kind: 'tool' },
      { id: 'tool:ocr', label: 'OCR', kind: 'tool' },
    ],
    trustLevel: 'community',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 518,
    featured: true,
    description:
      'DeepSeek Harness 原生视觉工具包，覆盖长截图 OCR、视觉定位、UI 还原、像素对比和 Artifacts。',
    repository: 'https://github.com/Anionex/dsh-vision-toolkit',
    homepage: 'https://agent-vision.anionex.me',
    license: 'MIT',
    publishedAt: '2026-08-16T15:44:30.063Z',
    permissions: [],
    verification: pendingVerification('^22.19.0 || >=24.0.0'),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile default add @anionex/dsh-vision-toolkit@0.1.13',
    readme: [
      '根据任务意图完成图片问答和视觉理解。',
      '处理长截图 OCR、元素定位和像素级差异分析。',
      '支持从截图还原 Web UI，并在 DSH Web 界面展示结果。',
    ],
    artifact: {
      integrity:
        'sha512-RVh9991+K3XMMozJoW3wNn4O1EwstylxKzIyzcgNog38rlZM1ltfsyp8pa4e+QUlxS3IMRRcEW7Xr3f4vH+A5Q==',
      tarballUrl:
        'https://registry.npmjs.org/@anionex/dsh-vision-toolkit/-/dsh-vision-toolkit-0.1.13.tgz',
    },
  },
  {
    slug: 'dsh-vision-router',
    packageName: 'dsh-vision-router',
    displayName: 'DSH Vision Router',
    summary: '为文本模型路由免费的视觉链和像素级图像工具。',
    publisher: 'ysr666',
    version: '1.4.3',
    icon: 'scan',
    categories: ['视觉', '模型与路由'],
    capabilities: [
      { id: 'provider:vision-router', label: '视觉路由', kind: 'provider' },
      { id: 'tool:image-analysis', label: '图像分析', kind: 'tool' },
    ],
    trustLevel: 'community',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 420,
    featured: true,
    description:
      '面向 DeepSeek Harness 文本 Agent 的视觉路由插件，提供图片问答、定位、裁剪、OCR、颜色分析和截图等能力。',
    repository: 'https://github.com/ysr666/dsh-vision-router',
    homepage: 'https://github.com/ysr666/dsh-vision-router',
    license: 'MIT',
    publishedAt: '2026-08-16T18:44:44.107Z',
    permissions: [
      {
        id: 'network:vision-providers',
        label: '视觉提供者网络访问',
        detail: '根据配置连接视觉模型或路由服务。',
        risk: 'medium',
      },
    ],
    verification: pendingVerification('>=22'),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile default add dsh-vision-router@1.4.3',
    readme: [
      '把包含图片的对话轮次路由到可用的视觉链。',
      '提供 OCR、定位、裁剪、像素差异、颜色和 SVG Trace 等工具。',
      '无需 Python，并包含面向插件行为的自动化测试。',
    ],
    artifact: {
      integrity:
        'sha512-FTqJW1cO1wiwtXDqcLNfOWWZcmN6A89ovWEvWGe3PujtSj2xq0wozaDf8Gh6jOD4XpJ0MWXBTO18Tt02d3LNUQ==',
      tarballUrl:
        'https://registry.npmjs.org/dsh-vision-router/-/dsh-vision-router-1.4.3.tgz',
    },
  },
  {
    slug: 'dsh-at-file',
    packageName: 'dsh-at-file',
    displayName: 'DSH @File',
    summary: '在 DSH Web 输入框中搜索并引用工作区文件路径。',
    publisher: 'omdsh-dev',
    version: '0.6.1',
    icon: 'file-search',
    categories: ['开发工具', 'Web UI'],
    capabilities: [
      { id: 'interface:file-mention', label: '@文件引用', kind: 'interface' },
      { id: 'tool:workspace-search', label: '工作区搜索', kind: 'tool' },
    ],
    trustLevel: 'community',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 264,
    featured: true,
    description:
      '为 DeepSeek Harness Web GUI 增加类似 Codex 的 @path 引用，在编辑器中搜索路径而不自动注入文件内容。',
    repository: 'https://github.com/omdsh-dev/dsh-at-file',
    license: 'MIT',
    publishedAt: '2026-08-16T14:48:48.000Z',
    permissions: [
      {
        id: 'filesystem:workspace-paths',
        label: '工作区路径读取',
        detail: '搜索工作区文件路径以生成引用候选。',
        risk: 'low',
      },
    ],
    verification: pendingVerification(),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile web add https://github.com/omdsh-dev/dsh-at-file/archive/e0db46f643ceceed5a9001e1a643b08855672b0d.tar.gz',
    readme: [
      '在输入框键入 @ 即可搜索当前工作区路径。',
      '把选中的路径附加到提示词，而不是直接注入整个文件。',
      '提供 DSH Web 客户端输入触发器和本地化界面。',
    ],
    artifact: {
      integrity: 'git:e0db46f643ceceed5a9001e1a643b08855672b0d',
      tarballUrl:
        'https://github.com/omdsh-dev/dsh-at-file/archive/e0db46f643ceceed5a9001e1a643b08855672b0d.tar.gz',
    },
  },
  {
    slug: 'dsh-external--dsh-visualize',
    packageName: '@dsh-external/dsh-visualize',
    displayName: 'DSH Visualize',
    summary: '在 DSH 对话中生成并展示沙箱化的交互式可视化卡片。',
    publisher: 'Nagi-ovo',
    version: '0.1.2',
    icon: 'chart',
    categories: ['可视化', 'Web UI'],
    capabilities: [
      { id: 'tool:visualize', label: '生成可视化', kind: 'tool' },
      { id: 'interface:inline-card', label: '对话内卡片', kind: 'interface' },
    ],
    trustLevel: 'community',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 160,
    featured: true,
    description:
      '通过 visualize 工具和配套 Skill，让模型在 DSH 对话中渲染沙箱化的交互 HTML 片段。',
    repository: 'https://github.com/Nagi-ovo/dsh-visualize',
    license: 'BSD-3-Clause',
    publishedAt: '2026-08-15T15:58:20.000Z',
    permissions: [],
    verification: pendingVerification(),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile web add https://github.com/Nagi-ovo/dsh-visualize/archive/dd41b388db67f146c928772c6242c0acdb5bbeae.tar.gz',
    readme: [
      '允许模型调用 visualize 工具生成交互式 HTML 片段。',
      '在对话中以隔离卡片的形式展示可视化结果。',
      '同时打包引导模型正确使用可视化能力的 Skill。',
    ],
    artifact: {
      integrity: 'git:dd41b388db67f146c928772c6242c0acdb5bbeae',
      tarballUrl:
        'https://github.com/Nagi-ovo/dsh-visualize/archive/dd41b388db67f146c928772c6242c0acdb5bbeae.tar.gz',
    },
  },
  {
    slug: 'omdsh-dev--dsh-genui',
    packageName: '@omdsh-dev/dsh-genui',
    displayName: 'DSH GenUI',
    summary: '在助手回复中渲染图表、表单、Mermaid 和 3D 等交互组件。',
    publisher: 'omdsh-dev',
    version: '0.8.6',
    icon: 'layout',
    categories: ['生成式 UI', 'Web UI'],
    capabilities: [
      { id: 'interface:generative-ui', label: '生成式 UI', kind: 'interface' },
      { id: 'service:ui-action-loop', label: 'UI 事件回传', kind: 'service' },
    ],
    trustLevel: 'community',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 139,
    featured: true,
    description:
      '通过 dsh-ui Fence 在助手回复中渲染布局、图表、表单、测验、Mermaid 和 3D 场景，并把交互事件送回模型。',
    repository: 'https://github.com/omdsh-dev/dsh-genui',
    homepage: 'https://github.com/omdsh-dev/dsh-genui',
    license: 'MIT',
    publishedAt: '2026-08-16T17:02:46.000Z',
    permissions: [],
    verification: pendingVerification('^22.19.0 || >=24.0.0'),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile web add https://github.com/omdsh-dev/dsh-genui/archive/2187fa48dfb05126850d3a1516be910718afdc79.tar.gz',
    readme: [
      '支持布局、图表、Plot、表单、测验、Mermaid 和 3D 场景。',
      '把用户对生成界面的操作作为事件返回给模型。',
      '同时提供宿主插件、浏览器渲染器和 GenUI Skill。',
    ],
    artifact: {
      integrity: 'git:2187fa48dfb05126850d3a1516be910718afdc79',
      tarballUrl:
        'https://github.com/omdsh-dev/dsh-genui/archive/2187fa48dfb05126850d3a1516be910718afdc79.tar.gz',
    },
  },
  {
    slug: 'zseven-w--dsh-noema',
    packageName: '@zseven-w/dsh-noema',
    displayName: 'DSH Noema',
    summary: '可持久化、可检查并带召回工具的长期记忆插件。',
    publisher: 'ZSeven-W',
    version: '0.1.0-rc.1',
    icon: 'database',
    categories: ['记忆', 'Agent 工具'],
    capabilities: [
      { id: 'service:long-term-memory', label: '长期记忆', kind: 'service' },
      { id: 'tool:memory-recall', label: '记忆召回', kind: 'tool' },
    ],
    trustLevel: 'experimental',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 88,
    description:
      '为 DSH 提供持久、可检查的 Agent 长期记忆，包含召回工具和 Web 设置页面。',
    repository: 'https://github.com/ZSeven-W/dsh-noema',
    license: 'MIT',
    publishedAt: '2026-08-14T14:29:02.675Z',
    permissions: [
      {
        id: 'filesystem:memory-storage',
        label: '记忆数据存储',
        detail: '在本地保存长期记忆数据。',
        risk: 'medium',
      },
    ],
    verification: pendingVerification('>=24.11.0'),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile default add @zseven-w/dsh-noema@0.1.0-rc.1',
    readme: [
      '将 Agent 记忆持久化并支持后续对话召回。',
      '通过工具检查、搜索和使用已保存的记忆。',
      '提供 Web 设置页面管理相关配置。',
    ],
    artifact: {
      integrity:
        'sha512-gitg1ard75X22c3eamZGRtX4649VZwyBD7ILZl1cYR8UhU4X6GS1/WZERXY13sm4bUw46S3b5AKgXvdiiyTrXw==',
      tarballUrl:
        'https://registry.npmjs.org/@zseven-w/dsh-noema/-/dsh-noema-0.1.0-rc.1.tgz',
    },
  },
  {
    slug: 'anionex--dsh-turn-rewind',
    packageName: '@anionex/dsh-turn-rewind',
    displayName: 'DSH Turn Rewind',
    summary: '按对话轮次回退会话与工作区状态，并保留持久变更账本。',
    publisher: 'Anionex',
    version: '0.1.1',
    icon: 'history',
    categories: ['开发工具', '会话管理'],
    capabilities: [
      { id: 'service:change-ledger', label: '变更账本', kind: 'service' },
      { id: 'tool:turn-rewind', label: '轮次回退', kind: 'tool' },
    ],
    trustLevel: 'community',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 64,
    description:
      '基于持久 Change Ledger 回退 DeepSeek Harness 的对话轮次和对应工作区变更。',
    repository: 'https://github.com/Anionex/dsh-turn-rewind',
    license: 'BSD-3-Clause',
    publishedAt: '2026-08-16T17:17:07.051Z',
    permissions: [
      {
        id: 'filesystem:workspace-history',
        label: '工作区历史',
        detail: '记录和恢复插件管理范围内的工作区变更。',
        risk: 'medium',
      },
    ],
    verification: pendingVerification('^22.19.0 || >=24.0.0'),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile default add @anionex/dsh-turn-rewind@0.1.1',
    readme: [
      '把每轮对话导致的工作区变化记录在持久账本中。',
      '按对话轮次同时恢复会话和代码状态。',
      '适合需要频繁试错并希望安全撤销修改的开发任务。',
    ],
    artifact: {
      integrity:
        'sha512-pgFXZmvQDynLDDbpSltCTxWEgPOFuvZojuPgWDZ3Em/OlFicoRoHQQbhHRuitvXgVF/t4tvCApaDtAhs0+ZvOg==',
      tarballUrl:
        'https://registry.npmjs.org/@anionex/dsh-turn-rewind/-/dsh-turn-rewind-0.1.1.tgz',
    },
  },
  {
    slug: 'anysearch--anysearch-dsh',
    packageName: '@anysearch/anysearch-dsh',
    displayName: 'AnySearch for DSH',
    summary: '为 DeepSeek Harness 提供网页搜索 Provider 和高级搜索工具。',
    publisher: 'anysearch-team',
    version: '0.1.1',
    icon: 'globe',
    categories: ['搜索', 'Agent 工具'],
    capabilities: [
      { id: 'provider:web-search', label: '网页搜索', kind: 'provider' },
      { id: 'tool:advanced-search', label: '高级搜索', kind: 'tool' },
    ],
    trustLevel: 'community',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 60,
    description:
      'AnySearch 面向 DeepSeek Harness 的网页搜索 Provider，并提供可供 Agent 调用的高级搜索工具。',
    repository: 'https://github.com/anysearch-team/anysearch-dsh',
    homepage: 'https://github.com/anysearch-team/anysearch-dsh#readme',
    license: 'MIT',
    publishedAt: '2026-08-14T11:41:28.606Z',
    permissions: [
      {
        id: 'network:anysearch',
        label: 'AnySearch 网络访问',
        detail: '连接 AnySearch 服务执行网页搜索。',
        risk: 'medium',
      },
    ],
    verification: pendingVerification('^22.19.0 || >=24.0.0'),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile research add @anysearch/anysearch-dsh@0.1.1',
    readme: [
      '把 AnySearch 注册为 DSH 的网页搜索 Provider。',
      '提供适合 Agent 调用的结构化高级搜索工具。',
      '使用 DSH Credentials 管理搜索服务所需凭据。',
    ],
    artifact: {
      integrity:
        'sha512-ff/VeB8t/cQDBh189MmRZQFU/daBMfTUIhDQFUobOkCaGgjyxMTCu3tbBG4HJeqygUxUP3IAWneIZtABQRDeoQ==',
      tarballUrl:
        'https://registry.npmjs.org/@anysearch/anysearch-dsh/-/anysearch-dsh-0.1.1.tgz',
    },
  },
  {
    slug: 'dsh-cost-meter',
    packageName: 'dsh-cost-meter',
    displayName: 'DSH Cost Meter',
    summary: '统计当前会话、当日和历史模型费用并同步官方价格。',
    publisher: 'Han-1413141',
    version: '1.3.1',
    icon: 'gauge',
    categories: ['用量统计', 'Web UI'],
    capabilities: [
      { id: 'interface:cost-meter', label: '费用面板', kind: 'interface' },
      { id: 'service:usage-history', label: '用量历史', kind: 'service' },
    ],
    trustLevel: 'community',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 51,
    description:
      '中英双语的 DSH 会话费用统计插件，显示本会话成本、当日费用、预算和历史记录，并同步官方模型价格。',
    repository: 'https://github.com/Han-1413141/dsh-cost-meter',
    homepage: 'https://github.com/Han-1413141/dsh-cost-meter#readme',
    license: 'MIT',
    publishedAt: '2026-08-16T04:58:19.000Z',
    permissions: [
      {
        id: 'network:pricing-source',
        label: '价格数据网络访问',
        detail: '同步模型官方价格信息。',
        risk: 'medium',
      },
    ],
    verification: pendingVerification(),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile web add https://github.com/Han-1413141/dsh-cost-meter/archive/889303bc0f2faa7a31fe7aed43da5c316952a39b.tar.gz',
    readme: [
      '显示当前会话成本、当日累计费用和预算使用情况。',
      '提供类似 Token 热力图的历史统计界面。',
      '支持中英双语并同步官方模型价格。',
    ],
    artifact: {
      integrity: 'git:889303bc0f2faa7a31fe7aed43da5c316952a39b',
      tarballUrl:
        'https://github.com/Han-1413141/dsh-cost-meter/archive/889303bc0f2faa7a31fe7aed43da5c316952a39b.tar.gz',
    },
  },
  {
    slug: 'dshmarket',
    packageName: 'dshmarket',
    displayName: 'DSH Market',
    summary: '直接在 DeepSeek Harness 中浏览、搜索和安装社区插件。',
    publisher: 'dsh-market',
    version: '1.10.1',
    icon: 'store',
    categories: ['插件管理', 'Web UI'],
    capabilities: [
      { id: 'interface:plugin-market', label: '插件市场', kind: 'interface' },
      { id: 'service:plugin-install', label: '插件安装', kind: 'service' },
    ],
    trustLevel: 'experimental',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 552,
    featured: true,
    description:
      '运行在 DSH Web 设置页中的可视化插件市场，支持浏览社区目录、搜索插件并发起一键安装。',
    repository: 'https://github.com/dsh-market/dsh-market',
    homepage: 'https://dshmarket.com',
    license: 'MIT',
    publishedAt: '2026-08-16T15:12:37.983Z',
    permissions: [
      {
        id: 'network:plugin-registries',
        label: '插件仓库网络访问',
        detail: '连接插件目录、npm 和 GitHub 获取插件信息与制品。',
        risk: 'medium',
      },
      {
        id: 'process:plugin-install',
        label: '安装插件',
        detail: '根据用户确认执行插件安装与配置变更。',
        risk: 'high',
      },
    ],
    verification: pendingVerification(),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile web add dshmarket@1.10.1',
    readme: [
      '在 DSH Web 设置页直接浏览社区插件目录。',
      '支持搜索、查看插件信息和发起一键安装。',
      '插件安装会修改当前 Profile，执行前应检查来源和权限。',
    ],
    artifact: {
      integrity:
        'sha512-8AWM8RT2tttJsozTBm6mAfI+cNpCIbeBdP9IoydJdHlH/+x72aNqmv3AWdbNfKDDwkkqM2Ce/XRDhha9HG0Q5Q==',
      tarballUrl: 'https://registry.npmjs.org/dshmarket/-/dshmarket-1.10.1.tgz',
    },
  },
  {
    slug: 'dsh-external--dsh-agent-rp',
    packageName: '@dsh-external/dsh-agent-rp',
    displayName: 'DSH Agent RP',
    summary: '面向角色扮演与长期角色状态的 DSH Web 对话体验。',
    publisher: 'hewzhew',
    version: '0.0.0-rc.143',
    icon: 'masks',
    categories: ['角色扮演', 'Web UI'],
    capabilities: [
      { id: 'interface:agent-roleplay', label: '角色对话', kind: 'interface' },
      { id: 'service:character-state', label: '角色状态', kind: 'service' },
    ],
    trustLevel: 'experimental',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 140,
    description:
      '从 SillyTavern 工作流迁移而来的下一代 Agent RP 插件，提供角色对话、附件、角色状态和 Web 设置界面。',
    repository: 'https://github.com/hewzhew/dsh-agent-rp',
    license: 'MIT',
    publishedAt: '2026-08-15T12:30:21.000Z',
    permissions: [
      {
        id: 'filesystem:roleplay-data',
        label: '角色数据存储',
        detail: '保存角色配置、会话状态和相关附件。',
        risk: 'medium',
      },
    ],
    verification: pendingVerification(),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile web add https://github.com/hewzhew/dsh-agent-rp/archive/409ba7fe5ba0cc371d02395f17515c7f6d8fe156.tar.gz',
    readme: [
      '为 DSH 提供面向角色扮演的专用对话界面。',
      '支持角色配置、附件、持久状态和会话投影。',
      '当前仍是 RC 版本，建议先在独立 Profile 中试用。',
    ],
    artifact: {
      integrity: 'git:409ba7fe5ba0cc371d02395f17515c7f6d8fe156',
      tarballUrl:
        'https://github.com/hewzhew/dsh-agent-rp/archive/409ba7fe5ba0cc371d02395f17515c7f6d8fe156.tar.gz',
    },
  },
  {
    slug: 'icelily--dsh-gitbash-preset',
    packageName: '@icelily/dsh-gitbash-preset',
    displayName: 'DSH Git Bash Preset',
    summary: '让 Windows 极简 Agent Preset 使用 Git for Windows Bash。',
    publisher: 'liceses',
    version: '0.1.2',
    icon: 'terminal',
    categories: ['Windows', 'Agent Preset'],
    capabilities: [
      {
        id: 'service:gitbash-preset',
        label: 'Git Bash Preset',
        kind: 'service',
      },
    ],
    trustLevel: 'community',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 121,
    description:
      '安装 minimal-gitbash Agent Preset，自动发现 Git for Windows Bash，并在沙箱策略允许时作为 Bash 工具运行。',
    repository: 'https://github.com/liceses/dsh-gitbash-preset',
    license: 'MIT',
    publishedAt: '2026-08-16T18:12:34.969Z',
    permissions: [
      {
        id: 'process:git-bash',
        label: 'Git Bash 执行',
        detail: '在 Windows 上通过 Git for Windows 执行 Bash 命令。',
        risk: 'high',
      },
    ],
    verification: pendingVerification('>=20', ['windows']),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile coding add @icelily/dsh-gitbash-preset@0.1.2',
    readme: [
      '为 Windows 用户增加 minimal-gitbash Agent Preset。',
      '自动寻找 Git for Windows 提供的 Bash 环境。',
      '遵循 DSH 沙箱与授权策略，不应绕过用户确认。',
    ],
    artifact: {
      integrity:
        'sha512-GOlfDPOM4Vz8PJZqpl+ayD1Wd3h3fpxY4ycwjLLD7ICVYhJRX2H38LwzXkfdz6J6FKEBUCbiooBDL5g4yNN+1Q==',
      tarballUrl:
        'https://registry.npmjs.org/@icelily/dsh-gitbash-preset/-/dsh-gitbash-preset-0.1.2.tgz',
    },
  },
  {
    slug: 'dsh-context',
    packageName: 'dsh-context',
    displayName: 'DSH Context',
    summary: '查看模型上下文窗口由什么组成，以及它如何随对话演变。',
    publisher: 'bowenliang123',
    version: '0.10.1',
    icon: 'layers',
    categories: ['上下文', 'Web UI'],
    capabilities: [
      {
        id: 'interface:context-dashboard',
        label: '上下文面板',
        kind: 'interface',
      },
      { id: 'tool:context-inspect', label: '上下文检查', kind: 'tool' },
    ],
    trustLevel: 'community',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 107,
    featured: true,
    description:
      '通过上下文 Dashboard 和命令展示系统提示词、消息、工具结果等内容的占用情况与变化趋势。',
    repository: 'https://github.com/bowenliang123/dsh-context',
    homepage: 'https://github.com/bowenliang123/dsh-context#readme',
    license: 'Apache-2.0',
    publishedAt: '2026-08-16T16:26:59.860Z',
    permissions: [],
    verification: pendingVerification(),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile web add dsh-context@0.10.1',
    readme: [
      '分析当前模型上下文窗口的构成。',
      '观察消息、系统提示词和工具输出随对话产生的变化。',
      '同时提供 Web Dashboard 和上下文检查命令。',
    ],
    artifact: {
      integrity:
        'sha512-nDgNDXuzHtT6tY3HjLFSDwxtOIWNV6pgjKa/fkKizw+Egwzn7mxhZhlUjir/mNvTpFul81/fPqrnJhaMGDs8mA==',
      tarballUrl:
        'https://registry.npmjs.org/dsh-context/-/dsh-context-0.10.1.tgz',
    },
  },
  {
    slug: 'nanmicoder--dsh-auto-mode',
    packageName: '@nanmicoder/dsh-auto-mode',
    displayName: 'DSH Auto Mode',
    summary: '采用失败关闭策略，为低风险工具请求提供自动权限判断。',
    publisher: 'NanmiCoder',
    version: '0.1.3',
    icon: 'shield',
    categories: ['权限', '自动化'],
    capabilities: [
      { id: 'service:auto-permission', label: '自动权限策略', kind: 'service' },
    ],
    trustLevel: 'experimental',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 71,
    description:
      '面向 DSH 工具调用的自动权限策略，以失败关闭为默认行为，仅对符合规则的请求自动放行。',
    repository: 'https://github.com/NanmiCoder/dsh-auto-mode',
    homepage: 'https://github.com/NanmiCoder/dsh-auto-mode#readme',
    license: 'MIT',
    publishedAt: '2026-08-16T16:22:35.933Z',
    permissions: [
      {
        id: 'policy:tool-approval',
        label: '工具授权决策',
        detail: '参与工具调用的自动批准或拒绝决策。',
        risk: 'high',
      },
    ],
    verification: pendingVerification('^22.19.0 || >=24.0.0'),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile coding add @nanmicoder/dsh-auto-mode@0.1.3',
    readme: [
      '对工具权限请求应用明确的自动化策略。',
      '无法安全判断时默认拒绝，而不是自动放行。',
      '自动授权属于高影响能力，建议先在隔离 Profile 中验证规则。',
    ],
    artifact: {
      integrity:
        'sha512-SarsLc7GQrKTRVTS4tMxlpF86VHVqRb/PlIz949l/oqCh/rewRlpvXjY+xgMDT8npdqH804Cjl0I2ViD2ES2FQ==',
      tarballUrl:
        'https://registry.npmjs.org/@nanmicoder/dsh-auto-mode/-/dsh-auto-mode-0.1.3.tgz',
    },
  },
  {
    slug: 'tencent-connect--dsh-qqbot',
    packageName: '@tencent-connect/dsh-qqbot',
    displayName: 'DSH QQ Bot',
    summary: '腾讯 Connect 提供的 QQ Bot 消息通道插件。',
    publisher: 'tencent-connect',
    version: '0.4.0',
    icon: 'message',
    categories: ['消息平台', 'Agent 工具'],
    capabilities: [
      { id: 'service:qqbot-channel', label: 'QQ Bot 通道', kind: 'service' },
      { id: 'interface:remote-chat', label: '远程对话', kind: 'interface' },
    ],
    trustLevel: 'community',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 50,
    featured: true,
    description:
      '把 QQ Bot 接入 DeepSeek Harness，让用户通过 QQ 消息与 DSH Agent 会话。',
    repository: 'https://github.com/tencent-connect/dsh-qqbot',
    license: 'MIT',
    publishedAt: '2026-08-16T02:05:01.732Z',
    permissions: [
      {
        id: 'network:qqbot',
        label: 'QQ Bot 网络访问',
        detail: '连接 QQ Bot 平台收发消息。',
        risk: 'medium',
      },
      {
        id: 'secret:qqbot-credentials',
        label: 'QQ Bot 凭据',
        detail: '使用用户配置的 QQ Bot App 凭据。',
        risk: 'medium',
      },
    ],
    verification: pendingVerification(),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile default add @tencent-connect/dsh-qqbot@0.4.0',
    readme: [
      '将 QQ Bot 注册为 DSH 的即时消息通道。',
      '把 QQ 消息映射为可持续的 Agent 会话。',
      '需要在 QQ 开放平台创建并配置 Bot 应用。',
    ],
    artifact: {
      integrity:
        'sha512-rFoxUsIJ/St7Hw7Iy01Jn9cpZMe+rPahzrLoNygp1bP1Hd365ONNzaKdKnMloLkCHSdCJm1mVGDnzfLJaZ618Q==',
      tarballUrl:
        'https://registry.npmjs.org/@tencent-connect/dsh-qqbot/-/dsh-qqbot-0.4.0.tgz',
    },
  },
  {
    slug: 'dsh-usage-stats',
    packageName: 'dsh-usage-stats',
    displayName: 'DSH Usage Stats',
    summary: '提供 Token 热力图、模型用量拆分、余额和订阅额度。',
    publisher: 'Ychris12138',
    version: '0.2.0',
    icon: 'chart',
    categories: ['用量统计', 'Web UI'],
    capabilities: [
      { id: 'interface:usage-dashboard', label: '用量面板', kind: 'interface' },
      { id: 'service:provider-quota', label: '余额与额度', kind: 'service' },
    ],
    trustLevel: 'community',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 49,
    description:
      '为 DSH Web 提供 Token 使用热力图、按模型拆分、DeepSeek 账户余额和订阅额度展示。',
    repository: 'https://github.com/Ychris12138/dsh-usage-stats',
    homepage: 'https://github.com/Ychris12138/dsh-usage-stats#readme',
    license: 'MIT',
    publishedAt: '2026-08-16T16:12:58.000Z',
    permissions: [
      {
        id: 'network:provider-balance',
        label: '模型提供者账户访问',
        detail: '查询用户配置的模型账户余额和订阅额度。',
        risk: 'medium',
      },
    ],
    verification: pendingVerification(),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile web add https://github.com/Ychris12138/dsh-usage-stats/archive/c63b8c322413be6d8bf17d5f9768ecab51a48d6d.tar.gz',
    readme: [
      '用日历热力图展示 Token 使用情况。',
      '按模型和时间范围拆分用量统计。',
      '可选读取 DeepSeek 等提供者的账户余额或订阅额度。',
    ],
    artifact: {
      integrity: 'git:c63b8c322413be6d8bf17d5f9768ecab51a48d6d',
      tarballUrl:
        'https://github.com/Ychris12138/dsh-usage-stats/archive/c63b8c322413be6d8bf17d5f9768ecab51a48d6d.tar.gz',
    },
  },
  {
    slug: 'dsh-chat-import',
    packageName: 'dsh-chat-import',
    displayName: 'DSH Chat Import',
    summary: '把 14 种外部 Agent 聊天记录导入为可继续的 DSH 会话。',
    publisher: 'Nwflower',
    version: '0.5.1',
    icon: 'import',
    categories: ['会话管理', '迁移'],
    capabilities: [
      { id: 'tool:chat-import', label: '聊天导入', kind: 'tool' },
      { id: 'tool:chat-export', label: '反向导出', kind: 'tool' },
    ],
    trustLevel: 'community',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 46,
    featured: true,
    description:
      '将 Claude Code、Codex、ChatGPT、Cursor、Gemini、OpenCode、Kimi CLI 等聊天历史导入 DSH，并支持继续对话、同步和备份。',
    repository: 'https://github.com/Nwflower/dsh-chat-import',
    homepage: 'https://github.com/Nwflower/dsh-chat-import',
    license: 'MIT',
    publishedAt: '2026-08-16T12:37:39.244Z',
    permissions: [
      {
        id: 'filesystem:external-chat-history',
        label: '外部聊天记录读取',
        detail: '读取用户选择的其他 Agent 聊天历史文件。',
        risk: 'medium',
      },
    ],
    verification: pendingVerification('>=22.13'),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile default add dsh-chat-import@0.5.1',
    readme: [
      '支持导入 Claude Code、Codex、ChatGPT、Cursor 等 14 种聊天格式。',
      '导入后生成可以在 DSH 中继续的会话。',
      '支持反向导出、同步和 Bundle 备份。',
    ],
    artifact: {
      integrity:
        'sha512-v/pPlbbC00WlIwsB1pZmttiBzsBgQkMnI7XupUbe0BuXKh72U9mty7tCWYHKwD4DBFct7c1aqQaJ2GR0Go0lvA==',
      tarballUrl:
        'https://registry.npmjs.org/dsh-chat-import/-/dsh-chat-import-0.5.1.tgz',
    },
  },
  {
    slug: 'dsh-open-in-vscode',
    packageName: 'dsh-open-in-vscode',
    displayName: 'Open in VS Code',
    summary: '从 DSH Web 工作区菜单直接在 VS Code 中打开目录。',
    publisher: 'omdsh-dev',
    version: '0.1.6',
    icon: 'code',
    categories: ['开发工具', 'Web UI'],
    capabilities: [
      {
        id: 'interface:open-in-vscode',
        label: '在 VS Code 打开',
        kind: 'interface',
      },
    ],
    trustLevel: 'community',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 46,
    description:
      '在每个 DSH Web 工作区的更多菜单中增加 Open in VS Code 操作，调用本机编辑器打开对应目录。',
    repository: 'https://github.com/omdsh-dev/dsh-open-in-vscode',
    license: 'MIT',
    publishedAt: '2026-08-16T05:24:58.000Z',
    permissions: [
      {
        id: 'process:vscode',
        label: '启动 VS Code',
        detail: '调用本机 VS Code 打开用户选择的工作区目录。',
        risk: 'medium',
      },
    ],
    verification: pendingVerification('^22.19 || >=24'),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile web add https://github.com/omdsh-dev/dsh-open-in-vscode/archive/8aed144abdc158a332aa73bce42fc217d962f751.tar.gz',
    readme: [
      '在 DSH Web 工作区的更多菜单中增加 VS Code 入口。',
      '将工作区目录传递给本机 VS Code。',
      '适合在 Web 会话和桌面编辑器之间快速切换。',
    ],
    artifact: {
      integrity: 'git:8aed144abdc158a332aa73bce42fc217d962f751',
      tarballUrl:
        'https://github.com/omdsh-dev/dsh-open-in-vscode/archive/8aed144abdc158a332aa73bce42fc217d962f751.tar.gz',
    },
  },
  {
    slug: 'dsh-external--dsh-automation',
    packageName: '@dsh-external/dsh-automation',
    displayName: 'DSH Automation',
    summary: '按计划在全新的 Agent Session 中运行 Coding 任务。',
    publisher: 'titanwings',
    version: '0.1.5',
    icon: 'calendar',
    categories: ['自动化', 'Agent 工具'],
    capabilities: [
      { id: 'service:scheduled-agent', label: '定时 Agent', kind: 'service' },
      { id: 'tool:automation-manage', label: '自动化管理', kind: 'tool' },
    ],
    trustLevel: 'experimental',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 45,
    description:
      '通过 DSH Web 或 Agent 创建持久定时任务，并在到期时使用全新 Agent Session 运行 Coding 工作。',
    repository: 'https://github.com/titanwings/dsh-automation',
    homepage: 'https://github.com/titanwings/dsh-automation#readme',
    license: 'MIT',
    publishedAt: '2026-08-14T06:43:27.000Z',
    permissions: [
      {
        id: 'process:scheduled-agent',
        label: '后台启动 Agent',
        detail: '按照用户配置的计划在后台创建并运行 Agent Session。',
        risk: 'high',
      },
      {
        id: 'filesystem:automation-state',
        label: '自动化状态存储',
        detail: '持久化任务计划、执行状态和结果。',
        risk: 'medium',
      },
    ],
    verification: pendingVerification('^22.19.0 || >=24.0.0'),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile coding add https://github.com/titanwings/dsh-automation/archive/a622b1b1758c6dc6bd476dc66d74a20a4b6762a3.tar.gz',
    readme: [
      '让 Coding 任务按照计划自动运行。',
      '每次执行使用新的 Agent Session，减少上下文污染。',
      '可以从 Web 界面或 Agent 工具创建和管理计划。',
    ],
    artifact: {
      integrity: 'git:a622b1b1758c6dc6bd476dc66d74a20a4b6762a3',
      tarballUrl:
        'https://github.com/titanwings/dsh-automation/archive/a622b1b1758c6dc6bd476dc66d74a20a4b6762a3.tar.gz',
    },
  },
  {
    slug: 'dsh-notifier',
    packageName: 'dsh-notifier',
    displayName: 'DSH Notifier',
    summary: '通过 Telegram、钉钉、飞书、微信、Bark 等渠道推送通知。',
    publisher: 'THEWOLFWALKER',
    version: '0.6.5',
    icon: 'bell',
    categories: ['通知', 'Agent 工具'],
    capabilities: [
      { id: 'tool:notify', label: '发送通知', kind: 'tool' },
      { id: 'service:notification-router', label: '通知路由', kind: 'service' },
    ],
    trustLevel: 'community',
    verifiedAt: auditedAt,
    downloads: 0,
    githubStars: 29,
    featured: true,
    description:
      '提供统一 notify API，将 DSH 会话事件和 Agent 通知路由到 Telegram、钉钉、飞书、QQ、微信、Bark 或 Webhook。',
    repository: 'https://github.com/THEWOLFWALKER/dsh-notifier',
    license: 'MIT',
    publishedAt: '2026-08-16T12:21:13.956Z',
    permissions: [
      {
        id: 'network:notification-channels',
        label: '通知渠道网络访问',
        detail: '连接用户启用的消息平台和 Webhook。',
        risk: 'medium',
      },
      {
        id: 'secret:notification-credentials',
        label: '通知渠道凭据',
        detail: '使用用户配置的 Bot Token、Webhook 或平台授权。',
        risk: 'medium',
      },
    ],
    verification: pendingVerification('>=22'),
    installCommand:
      'npx @deepseek-ai/dsh plugin --profile default add dsh-notifier@0.6.5',
    readme: [
      '使用统一 notify API 向多个通知平台发送消息。',
      '支持会话事件自动通知和 Agent 主动调用。',
      '可以配置长任务心跳、卡住提醒和远程审批回传。',
    ],
    artifact: {
      integrity:
        'sha512-2xsA9lghRLj6toDByQ9RXE5QfMw4mj8ep9Yvu3cXRlc8xCjBrPVWbxhvGEYVWPP5lH7MXGFzujvhfyTnI89pCg==',
      tarballUrl:
        'https://registry.npmjs.org/dsh-notifier/-/dsh-notifier-0.6.5.tgz',
    },
  },
]

export function findPlugin(slug: string): PluginDetails | undefined {
  return plugins.find((plugin) => plugin.slug === slug)
}
