import type { CreateSubmissionInput, InstallPlan } from '@dshhub/contracts'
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

  app.get('/health', { schema: { hide: true } }, async () => ({
    status: 'ok',
    storage: process.env.DATABASE_URL ? 'postgresql' : 'memory',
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

  app.get<{
    Querystring: { q?: string; page?: number; limit?: number }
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
          },
        },
      },
    },
    async (request) =>
      store.searchPlugins({
        query: request.query.q,
        page: request.query.page,
        limit: request.query.limit,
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
            profile: { type: 'string', minLength: 1, maxLength: 120 },
          },
        },
      },
      config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const plugin = await store.getPlugin(request.params.slug)
      if (!plugin) return reply.code(404).send({ error: 'plugin_not_found' })

      const plan: InstallPlan = {
        schemaVersion: 1,
        plugin: {
          slug: plugin.slug,
          packageName: plugin.packageName,
          version: plugin.version,
          integrity: plugin.artifact?.integrity ?? 'unavailable-in-preview',
        },
        target: { profile: request.body?.profile ?? 'default' },
        changes: {
          dependencies: [`${plugin.packageName}@${plugin.version}`],
          bundles: [plugin.packageName],
          loaderEntries: plugin.capabilities.map((capability) => capability.id),
          services: plugin.capabilities
            .filter((capability) => capability.kind === 'service')
            .map((capability) => capability.id),
        },
        warnings: plugin.permissions.map((permission) => permission.detail),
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

  return app
}
