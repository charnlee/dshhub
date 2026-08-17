import { createHash, randomBytes } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'

import { getAuthStore } from '@/lib/auth'

const visitorCookieName = 'dshhub_visitor'
const publicPath = /^\/(?:$|plugins(?:\/|$)|docs(?:\/|$)|publish(?:\/|$))/

function hash(value: string) {
  return createHash('sha256').update(value).digest('hex')
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin')
  const requestHost =
    request.headers.get('x-forwarded-host') ??
    request.headers.get('host') ??
    request.nextUrl.host
  if (origin && new URL(origin).host !== requestHost) {
    return NextResponse.json({ message: '请求来源无效。' }, { status: 403 })
  }

  let body: { path?: unknown; referrer?: unknown }
  try {
    body = (await request.json()) as typeof body
  } catch {
    return NextResponse.json({ message: '请求格式无效。' }, { status: 400 })
  }
  if (
    typeof body.path !== 'string' ||
    body.path.length > 500 ||
    !publicPath.test(body.path)
  ) {
    return NextResponse.json({ message: '页面路径无效。' }, { status: 400 })
  }

  const store = getAuthStore()
  const analyticsSalt = process.env.ANALYTICS_SALT
  if (!store || !analyticsSalt) {
    return new NextResponse(null, { status: 204 })
  }

  const existingVisitor = request.cookies.get(visitorCookieName)?.value
  const visitorId = existingVisitor ?? randomBytes(24).toString('base64url')
  const visitorHash = hash(`${analyticsSalt}:${visitorId}`)
  const minuteBucket = Math.floor(Date.now() / 60_000)
  const viewKey = hash(`${visitorHash}:${body.path}:${minuteBucket}`)
  let referrerHost: string | undefined
  if (typeof body.referrer === 'string' && body.referrer.length <= 2_000) {
    try {
      const referrer = new URL(body.referrer)
      if (referrer.host !== requestHost) referrerHost = referrer.host
    } catch {
      // Invalid and non-URL referrers are intentionally ignored.
    }
  }

  await store.recordPageView({
    viewKey,
    visitorHash,
    path: body.path,
    referrerHost,
  })
  const response = new NextResponse(null, { status: 204 })
  if (!existingVisitor) {
    response.cookies.set(visitorCookieName, visitorId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 365 * 24 * 60 * 60,
    })
  }
  return response
}
