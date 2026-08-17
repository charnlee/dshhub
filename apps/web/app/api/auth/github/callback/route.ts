import { randomBytes, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

import {
  getAuthStore,
  oauthStateCookieName,
  sessionCookieName,
  sessionCookieOptions,
} from '@/lib/auth'

interface GithubTokenResponse {
  access_token?: string
  error?: string
  error_description?: string
}

interface GithubUser {
  id: number
  login: string
  name?: string | null
  avatar_url?: string
}

export async function GET(request: NextRequest) {
  const cookieStore = await cookies()
  const expectedState = cookieStore.get(oauthStateCookieName)?.value
  const state = request.nextUrl.searchParams.get('state')
  const code = request.nextUrl.searchParams.get('code')
  const stateMatches =
    Boolean(expectedState && state) &&
    Buffer.byteLength(expectedState!) === Buffer.byteLength(state!) &&
    timingSafeEqual(Buffer.from(expectedState!), Buffer.from(state!))
  if (!stateMatches || !code) {
    return NextResponse.json(
      { message: 'GitHub OAuth 状态校验失败。' },
      { status: 400 },
    )
  }

  const clientId = process.env.GITHUB_CLIENT_ID
  const clientSecret = process.env.GITHUB_CLIENT_SECRET
  const store = getAuthStore()
  if (!clientId || !clientSecret || !store) {
    return NextResponse.json(
      { message: '发布者登录服务尚未配置完成。' },
      { status: 503 },
    )
  }

  const tokenResponse = await fetch(
    'https://github.com/login/oauth/access_token',
    {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    },
  )
  const token = (await tokenResponse.json()) as GithubTokenResponse
  if (!tokenResponse.ok || !token.access_token) {
    return NextResponse.json(
      { message: token.error_description ?? '无法获取 GitHub OAuth Token。' },
      { status: 502 },
    )
  }

  const userResponse = await fetch('https://api.github.com/user', {
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${token.access_token}`,
      'x-github-api-version': '2022-11-28',
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  })
  if (!userResponse.ok) {
    return NextResponse.json(
      { message: '无法读取 GitHub 用户信息。' },
      { status: 502 },
    )
  }
  const user = (await userResponse.json()) as GithubUser
  const adminLogins = new Set(
    (process.env.DSHHUB_ADMIN_LOGINS ?? '')
      .split(',')
      .map((login) => login.trim().toLowerCase())
      .filter(Boolean),
  )
  const publisher = await store.upsertGithubPublisher({
    githubId: String(user.id),
    login: user.login,
    displayName: user.name?.trim() || user.login,
    avatarUrl: user.avatar_url,
    role: adminLogins.has(user.login.toLowerCase()) ? 'admin' : undefined,
  })
  const sessionToken = randomBytes(32).toString('base64url')
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  await store.deleteExpiredWebSessions()
  await store.createWebSession(publisher.id, sessionToken, expires)

  const response = NextResponse.redirect(
    new URL(
      '/publish',
      process.env.DSHHUB_PUBLIC_URL ?? request.nextUrl.origin,
    ),
  )
  response.cookies.delete(oauthStateCookieName)
  response.cookies.set(
    sessionCookieName,
    sessionToken,
    sessionCookieOptions(expires),
  )
  return response
}
