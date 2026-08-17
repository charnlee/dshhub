import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import type { FastifyInstance } from 'fastify'

import { buildApp } from '../src/app.ts'
import { MemoryRegistryStore } from '../src/store.ts'

let app: FastifyInstance

before(async () => {
  process.env.NODE_ENV = 'test'
  app = await buildApp({
    store: new MemoryRegistryStore(),
    publishToken: 'test-publish-token',
  })
})

after(async () => {
  await app.close()
})

test('reports API health', async () => {
  const response = await app.inject({ method: 'GET', url: '/health' })
  assert.equal(response.statusCode, 200)
  assert.deepEqual(response.json(), { status: 'ok', storage: 'memory' })
})

test('exports operational metrics', async () => {
  const response = await app.inject({ method: 'GET', url: '/metrics' })
  assert.equal(response.statusCode, 200)
  assert.match(response.body, /dshhub_active_workers 0/)
})

test('searches the catalog', async () => {
  const response = await app.inject({
    method: 'GET',
    url: '/v1/plugins?q=dsh-tui',
  })
  assert.equal(response.statusCode, 200)
  assert.equal(response.json().total, 1)
  assert.equal(response.json().page, 1)
  assert.equal(response.json().items[0].slug, 'deepseek-harness-tui--dsh-tui')
})

test('creates an approval-gated install plan', async () => {
  const response = await app.inject({
    method: 'POST',
    url: '/v1/plugins/deepseek-harness-tui--dsh-tui/install-plan',
    payload: { profile: 'coding' },
  })
  const plan = response.json()

  assert.equal(response.statusCode, 200)
  assert.equal(plan.target.profile, 'coding')
  assert.equal(plan.plugin.version, '0.7.3')
  assert.deepEqual(plan.install, {
    operation: 'plugin-add',
    spec: '@deepseek-harness-tui/dsh-tui@0.7.3',
    command:
      'npx @deepseek-ai/dsh plugin --profile coding add @deepseek-harness-tui/dsh-tui@0.7.3',
  })
  assert.deepEqual(plan.rollback, {
    operation: 'plugin-remove',
    packageName: '@deepseek-harness-tui/dsh-tui',
    command:
      'npx @deepseek-ai/dsh plugin --profile coding remove @deepseek-harness-tui/dsh-tui',
  })
  assert.equal(plan.evidence.verification.sandboxTest, 'pending')
  assert.ok(plan.warnings.includes('沙箱测试尚未完成。'))
  assert.equal(plan.requiresApproval, true)
})

test('rejects an unsafe profile name in install plans', async () => {
  const response = await app.inject({
    method: 'POST',
    url: '/v1/plugins/deepseek-harness-tui--dsh-tui/install-plan',
    payload: { profile: '../default' },
  })

  assert.equal(response.statusCode, 400)
})

test('requires publisher authorization for submissions', async () => {
  const denied = await app.inject({
    method: 'POST',
    url: '/v1/submissions',
    payload: { source: 'npm', packageName: '@example/dsh-plugin' },
  })
  assert.equal(denied.statusCode, 401)

  const accepted = await app.inject({
    method: 'POST',
    url: '/v1/submissions',
    headers: { authorization: 'Bearer test-publish-token' },
    payload: { source: 'npm', packageName: '@example/dsh-plugin' },
  })
  assert.equal(accepted.statusCode, 202)
  assert.equal(accepted.json().status, 'queued')

  const duplicate = await app.inject({
    method: 'POST',
    url: '/v1/submissions',
    headers: { authorization: 'Bearer test-publish-token' },
    payload: { source: 'npm', packageName: '@example/dsh-plugin' },
  })
  assert.equal(duplicate.json().id, accepted.json().id)
})

test('requires moderator role for the review queue', async () => {
  const denied = await app.inject({
    method: 'GET',
    url: '/v1/admin/submissions',
    headers: { authorization: 'Bearer test-publish-token' },
  })
  assert.equal(denied.statusCode, 403)

  const accepted = await app.inject({
    method: 'GET',
    url: '/v1/admin/submissions',
    headers: {
      authorization: 'Bearer test-publish-token',
      'x-dshhub-role': 'moderator',
    },
  })
  assert.equal(accepted.statusCode, 200)
  assert.deepEqual(accepted.json(), { items: [] })
})
