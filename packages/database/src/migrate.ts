import { migrate } from 'drizzle-orm/postgres-js/migrator'

import { createPostgresRegistryStore } from './index.js'

const store = createPostgresRegistryStore()

try {
  await migrate(store.db, {
    migrationsFolder: new URL('../migrations', import.meta.url).pathname,
  })
  console.info('数据库迁移完成。')
} finally {
  await store.close()
}
