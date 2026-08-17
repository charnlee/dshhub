import assert from 'node:assert/strict'
import { test } from 'node:test'

import { syncGithubStars } from '../src/stars.ts'

test('syncs GitHub star counts into the registry', async () => {
  const updates: Array<{ repository: string; stars: number }> = []
  const result = await syncGithubStars(
    {
      async listGithubRepositories() {
        return [{ repository: 'https://github.com/example/dsh-plugin' }]
      },
      async updateGithubStars(repository, stars) {
        updates.push({ repository, stars })
      },
    },
    {
      fetch: async () =>
        new Response(JSON.stringify({ stargazers_count: 42 }), {
          status: 200,
        }),
    },
  )

  assert.deepEqual(result, { updated: 1, failed: 0 })
  assert.deepEqual(updates, [
    { repository: 'https://github.com/example/dsh-plugin', stars: 42 },
  ])
})
