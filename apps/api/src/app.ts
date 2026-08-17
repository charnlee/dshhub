import type {
  CreateSubmissionInput,
  InstallPlan,
  SubmissionStatus,
} from '@dshhub/contracts'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'
import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify'

import { createRegistryStore, type RegistryStore } from './store.ts'

export interface BuildAppOptions {
  store?: RegistryStore
  publishToken?: string
  allowedOrigins?: string[]
  disableRateLimit?: boolean
}

const pluginParamsSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['slug'],
  properties: { slug: { type: 'string', minLength: 1, maxLength: 160 } },
} as const

const submissionSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['source'],
  properties: {
    source: { type: 'string', enum: ['npm', 'github'] },
    packageName: { type: 'string', minLength: 1, maxLength: 240 },
    version: { type: 'string', minLength: 1, maxLength: 120 },
    repository: { type: 'string', minLength: 1, maxLength: 2048 },
    ref: { type: 'string', minLength: 1, maxLength: 240 },
  },
} as const

function validationError(reply: FastifyReply, message: string) {
  return reply.code(400).send({ error: 'invalid_submission', message })
}

function validateSubmission(input: CreateSubmissionInput, reply: FastifyReply) {
  if (input.source === 'npm' && !input.packageName) {
    return validationError(reply, 'npm 提交必须提供 packageName。')
  }
  if (input.source === 'github' && !input.repository) {
    return validationError(reply, 'GitHub 提交必须提供 repository。')
  }
  if (
    input.packageName &&
    !/^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/i.test(
      input.packageName,
    )
  ) {
    return validationError(reply, 'packageName 不是有效的 npm 包名。')
  }
  if (input.repository) {
    try {
      const url = new URL(input.repository)
      if (url.protocol !== 'https:' || url.hostname !== 'github.com')
        throw new Error()
    } catch {
      return validationError(
        reply,
        'repository 必须是 https://github.com 下的仓库地址。',
      )
    }
  }
}

function resolveOrigins(options: BuildAppOptions) {
  if (options.allowedOrigins) return options.allowedOrigins
  return (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
}

export async function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({
    logger: process.env.NODE_ENV !== 'test',
    trustProxy: process.env.TRUST_PROXY === 'true',
    bodyLimit: 64 * 1024,
    requestTimeout: 15_000,
  })
  const store = options.store ?? (await createRegistryStore())
  const publishToken = options.publishToken ?? process.env.DSHHUB_PUBLISH_TOKEN
  const origins = resolveOrigins(options)

  await app.register(helmet, {
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'same-site' },
  })
  await app.register(cors, {
    origin(origin, callback) {
      if (!origin || origins.includes(origin)) return callback(null, true)
      if (
        process.env.NODE_ENV !== 'production' &&
        /^https?:\/\/localhost:\d+$/.test(origin)
      ) {
        return callback(null, true)
      }
      callback(null, false)
    },
    methods: ['GET', 'POST', 'OPTIONS'],
  })
  await app.register(rateLimit, {
    global: !options.disableRateLimit && process.env.NODE_ENV !== 'test',
    max: Number(process.env.API_RATE_LIMIT ?? 120),
    timeWindow: '1 minute',
  })
  await app.register(swagger, {
    openapi: {
      info: {
        title: 'DSH Hub Registry API',
        description: 'DeepSeek Harness 插件搜索、检查和发布 API。',
        version: '1.0.0-preview.1',
      },
    },
  })
  await app.register(swaggerUi, {
    routePrefix: '/documentation',
    uiConfig: { docExpansion: 'list', deepLinking: false },
  })

  if (store.close) app.addHook('onClose', () => store.close!())

  app.setErrorHandler((error, request, reply) => {
    const apiError = error as Error & {
      statusCode?: number
      validation?: unknown
    }
    if (apiError.validation) {
      return reply.code(400).send({
        error: 'invalid_request',
        message: '请求参数不符合 API Schema。',
        details: apiError.validation,
      })
    }
    request.log.error({ err: apiError }, 'request failed')
    return reply
      .code(
        apiError.statusCode && apiError.statusCode < 500
          ? apiError.statusCode
          : 500,
      )
      .send({
        error:
          apiError.statusCode === 429
            ? 'rate_limit_exceeded'
            : 'internal_error',
        message:
          apiError.statusCode === 429
            ? '请求过于频繁，请稍后再试。'
            : '服务暂时不可用。',
      })
  })

  async function requirePublisher(
    request: FastifyRequest,
    reply: FastifyReply,
  ) {
    if (!publishToken) {
      return reply.code(503).send({
        error: 'publishing_not_configured',
        message: '服务端尚未配置发布凭据。',
      })
    }
    if (request.headers.authorization !== `Bearer ${publishToken}`) {
      return reply
        .code(401)
        .send({ error: 'unauthorized', message: '发布凭据无效。' })
    }
  }

  async function requireModerator(
    request: FastifyRequest,
    reply: FastifyReply,
  ) {
    await requirePublisher(request, reply)
    if (reply.sent) return
    const role = request.headers['x-dshhub-role']
    if (role !== 'moderator' && role !== 'admin') {
      return reply.code(403).send({
        error: 'moderator_required',
        message: '此操作需要审核员权限。',
      })
    }
  }

  app.get('/health', { schema: { hide: true } }, async () => ({
    status: 'ok',
    storage: store.storage,
  }))
  app.get('/health/live', { schema: { hide: true } }, async () => ({
    status: 'ok',
  }))
  app.get(
    '/health/ready',
    { schema: { hide: true } },
    async (_request, reply) => {
      try {
        await store.healthCheck?.()
        return { status: 'ready' }
      } catch {
        return reply.code(503).send({ status: 'unavailable' })
      }
    },
  )

  app.get('/metrics', { schema: { hide: true } }, async (request, reply) => {
    const metricsToken = process.env.METRICS_TOKEN
    if (
      process.env.NODE_ENV === 'production' &&
      (!metricsToken ||
        request.headers.authorization !== `Bearer ${metricsToken}`)
    ) {
      return reply.code(401).send({ error: 'unauthorized' })
    }
    const metrics = (await store.operationalMetrics?.()) ?? {
      queuedJobs: 0,
      reviewRequired: 0,
      failedJobs: 0,
      oldestQueuedSeconds: 0,
      activeWorkers: 0,
    }
    const lines = [
      '# TYPE dshhub_index_jobs gauge',
      `dshhub_index_jobs{status="queued"} ${metrics.queuedJobs}`,
      `dshhub_index_jobs{status="review_required"} ${metrics.reviewRequired}`,
      `dshhub_index_jobs{status="failed"} ${metrics.failedJobs}`,
      '# TYPE dshhub_oldest_queued_job_seconds gauge',
      `dshhub_oldest_queued_job_seconds ${metrics.oldestQueuedSeconds}`,
      '# TYPE dshhub_active_workers gauge',
      `dshhub_active_workers ${metrics.activeWorkers}`,
      '# TYPE dshhub_process_uptime_seconds gauge',
      `dshhub_process_uptime_seconds ${Math.floor(process.uptime())}`,
    ]
    return reply
      .type('text/plain; version=0.0.4; charset=utf-8')
      .send(`${lines.join('\n')}\n`)
  })

  app.get<{
    Querystring: {
      q?: string
      page?: number
      limit?: number
      category?: string
      trust?: 'verified' | 'community' | 'experimental'
      sort?: 'relevance' | 'downloads' | 'newest'
    }
  }>(
    '/v1/plugins',
    {
      schema: {
        summary: '搜索插件',
        querystring: {
          type: 'object',
          additionalProperties: false,
          properties: {
            q: { type: 'string', maxLength: 200 },
            page: { type: 'integer', minimum: 1, default: 1 },
            limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
            category: { type: 'string', minLength: 1, maxLength: 80 },
            trust: {
              type: 'string',
              enum: ['verified', 'community', 'experimental'],
            },
            sort: {
              type: 'string',
              enum: ['relevance', 'downloads', 'newest'],
              default: 'relevance',
            },
          },
        },
      },
    },
    async (request) =>
      store.searchPlugins({
        query: request.query.q,
        page: request.query.page,
        limit: request.query.limit,
        category: request.query.category,
        trustLevel: request.query.trust,
        sort: request.query.sort,
      }),
  )

  app.get<{ Params: { slug: string } }>(
    '/v1/plugins/:slug',
    { schema: { summary: '读取插件详情', params: pluginParamsSchema } },
    async (request, reply) => {
      const plugin = await store.getPlugin(request.params.slug)
      if (!plugin) return reply.code(404).send({ error: 'plugin_not_found' })
      return plugin
    },
  )

  app.post<{ Params: { slug: string }; Body: { profile?: string } }>(
    '/v1/plugins/:slug/install-plan',
    {
      schema: {
        summary: '生成安装计划',
        params: pluginParamsSchema,
        body: {
          type: 'object',
          additionalProperties: false,
          properties: {
            profile: {
              type: 'string',
              minLength: 1,
              maxLength: 120,
              pattern: '^[A-Za-z0-9._-]+$',
            },
          },
        },
      },
      config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const plugin = await store.getPlugin(request.params.slug)
      if (!plugin) return reply.code(404).send({ error: 'plugin_not_found' })

      const profile = request.body?.profile ?? 'web'
      const spec =
        plugin.artifact?.integrity.startsWith('git:') &&
        plugin.artifact.tarballUrl
          ? plugin.artifact.tarballUrl
          : `${plugin.packageName}@${plugin.version}`
      const warnings = plugin.permissions.map(
        (permission) => `${permission.label}：${permission.detail}`,
      )
      const verificationWarnings = [
        ['构建来源证明', plugin.verification.provenance],
        ['静态分析', plugin.verification.staticAnalysis],
        ['沙箱测试', plugin.verification.sandboxTest],
        ['兼容性验证', plugin.verification.compatibility.status],
      ] as const
      for (const [label, state] of verificationWarnings) {
        if (state === 'pending') warnings.push(`${label}尚未完成。`)
        if (state === 'warning')
          warnings.push(`${label}存在警告，请查看验证证据。`)
        if (state === 'failed') warnings.push(`${label}失败，不建议安装。`)
      }

      const plan: InstallPlan = {
        schemaVersion: 1,
        plugin: {
          slug: plugin.slug,
          packageName: plugin.packageName,
          version: plugin.version,
          integrity: plugin.artifact?.integrity ?? 'unavailable-in-preview',
        },
        target: { profile },
        install: {
          operation: 'plugin-add',
          spec,
          command: `npx @deepseek-ai/dsh plugin --profile ${profile} add ${spec}`,
        },
        rollback: {
          operation: 'plugin-remove',
          packageName: plugin.packageName,
          command: `npx @deepseek-ai/dsh plugin --profile ${profile} remove ${plugin.packageName}`,
        },
        changes: {
          dependencies: [spec],
          bundles: [plugin.packageName],
          loaderEntries: [],
          capabilities: plugin.capabilities.map((capability) => capability.id),
          services: plugin.capabilities
            .filter((capability) => capability.kind === 'service')
            .map((capability) => capability.id),
        },
        evidence: {
          verification: plugin.verification,
          permissions: plugin.permissions,
          analysis: plugin.analysis,
        },
        warnings,
        requiresApproval: true,
      }
      return plan
    },
  )

  app.post<{ Body: CreateSubmissionInput }>(
    '/v1/submissions',
    {
      preHandler: requirePublisher,
      schema: { summary: '提交插件发布', body: submissionSchema },
      config: { rateLimit: { max: 10, timeWindow: '1 hour' } },
    },
    async (request, reply) => {
      const invalid = validateSubmission(request.body, reply)
      if (invalid) return invalid
      const submission = await store.createSubmission(
        request.body,
        request.headers['x-dshhub-publisher']?.toString() ?? 'token-publisher',
      )
      return reply.code(202).send(submission)
    },
  )

  app.get<{ Params: { id: string } }>(
    '/v1/submissions/:id',
    {
      preHandler: requirePublisher,
      schema: {
        summary: '读取发布状态',
        params: {
          type: 'object',
          additionalProperties: false,
          required: ['id'],
          properties: { id: { type: 'string', format: 'uuid' } },
        },
      },
    },
    async (request, reply) => {
      const submission = await store.getSubmission(
        request.params.id,
        request.headers['x-dshhub-publisher']?.toString(),
      )
      if (!submission)
        return reply.code(404).send({ error: 'submission_not_found' })
      return submission
    },
  )

  app.get<{
    Querystring: { status?: SubmissionStatus; limit?: number }
  }>(
    '/v1/admin/submissions',
    {
      preHandler: requireModerator,
      schema: {
        summary: '审核队列',
        querystring: {
          type: 'object',
          additionalProperties: false,
          properties: {
            status: {
              type: 'string',
              enum: [
                'queued',
                'indexing',
                'review_required',
                'published',
                'rejected',
              ],
              default: 'review_required',
            },
            limit: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
          },
        },
      },
    },
    async (request, reply) => {
      if (!store.listSubmissions)
        return reply.code(503).send({ error: 'moderation_unavailable' })
      return {
        items: await store.listSubmissions(
          request.query.status,
          request.query.limit,
        ),
      }
    },
  )

  app.post<{
    Params: { id: string }
    Body: { action: 'approve' | 'reject'; reason?: string }
  }>(
    '/v1/admin/submissions/:id/review',
    {
      preHandler: requireModerator,
      schema: {
        summary: '审核插件提交',
        params: {
          type: 'object',
          additionalProperties: false,
          required: ['id'],
          properties: { id: { type: 'string', format: 'uuid' } },
        },
        body: {
          type: 'object',
          additionalProperties: false,
          required: ['action'],
          properties: {
            action: { type: 'string', enum: ['approve', 'reject'] },
            reason: { type: 'string', maxLength: 2000 },
          },
        },
      },
      config: { rateLimit: { max: 60, timeWindow: '1 hour' } },
    },
    async (request, reply) => {
      if (!store.reviewSubmission)
        return reply.code(503).send({ error: 'moderation_unavailable' })
      const submission = await store.reviewSubmission({
        id: request.params.id,
        action: request.body.action,
        reason: request.body.reason,
        reviewedBy:
          request.headers['x-dshhub-publisher']?.toString() ?? 'moderator',
      })
      if (!submission)
        return reply.code(404).send({ error: 'review_submission_not_found' })
      return submission
    },
  )

  return app
}
