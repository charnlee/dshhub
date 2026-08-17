import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'

import {
  getAuthStore,
  sessionCookieName,
  sessionCookieOptions,
} from '@/lib/auth'

export async function POST(request: Request) {
  if (process.env.NODE_ENV === 'production' || !process.env.DEV_AUTH_LOGIN) {
    return NextResponse.json({ message: '开发登录未启用。' }, { status: 404 })
  }
  const store = getAuthStore()
  if (!store)
    return NextResponse.json({ message: '数据库未配置。' }, { status: 503 })

  const login = process.env.DEV_AUTH_LOGIN.toLowerCase()
  const publisher = await store.upsertGithubPublisher({
    githubId: `dev-${login}`,
    login,
    displayName: `${login}（本地开发）`,
    role: process.env.DEV_AUTH_ROLE === 'admin' ? 'admin' : undefined,
  })
  const token = randomBytes(32).toString('base64url')
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  await store.createWebSession(publisher.id, token, expires)
  const response = NextResponse.redirect(new URL('/publish', request.url), 303)
  response.cookies.set(sessionCookieName, token, sessionCookieOptions(expires))
  return response
}
