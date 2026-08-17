import { buildApp } from './app.js'

if (process.env.NODE_ENV === 'production') {
  for (const name of [
    'DATABASE_URL',
    'DSHHUB_PUBLISH_TOKEN',
    'METRICS_TOKEN',
  ] as const) {
    if (!process.env[name]) throw new Error(`生产环境缺少 ${name}。`)
  }
  for (const name of ['DSHHUB_PUBLISH_TOKEN', 'METRICS_TOKEN'] as const) {
    if (process.env[name]!.length < 32)
      throw new Error(`生产环境 ${name} 至少需要 32 个字符。`)
  }
}

const app = await buildApp()
const port = Number(process.env.PORT ?? 4100)

await app.listen({ port, host: process.env.HOST ?? '127.0.0.1' })
