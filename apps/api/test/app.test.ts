import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import type { FastifyInstance } from 'fastify'

import { buildApp } from '../src/app.ts'

let app: FastifyInstance

before(async () => {
  process.env.NODE_ENV = 'test'
  app = await buildApp({ publishToken: 'test-publish-token' })
})

after(async () => {
  await app.close()
})

test('reports API health', async () => {
  const response = await app.inject({ method: 'GET', url: '/health' })
  assert.equal(response.statusCode, 200)
  assert.deepEqual(response.json(), { status: 'ok', storage: 'memory' })
})

test('searches the catalog', async () => {
  const response = await app.inject({
    method: 'GET',
    url: '/v1/plugins?q=github',
  })
  assert.equal(response.statusCode, 200)
  assert.equal(response.json().total, 1)
  assert.equal(response.json().page, 1)
  assert.equal(response.json().items[0].slug, 'github-toolkit')
})

test('creates an approval-gated install plan', async () => {
  const response = await app.inject({
    method: 'POST',
    url: '/v1/plugins/github-toolkit/install-plan',
    payload: { profile: 'coding' },
  })
  const plan = response.json()

  assert.equal(response.statusCode, 200)
  assert.equal(plan.target.profile, 'coding')
  assert.equal(plan.plugin.version, '1.4.2')
  assert.equal(plan.requiresApproval, true)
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
})
