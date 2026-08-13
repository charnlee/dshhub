import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'

import { oauthStateCookieName } from '@/lib/auth'

export async function GET() {
  const clientId = process.env.GITHUB_CLIENT_ID
  const publicUrl = process.env.DSHHUB_PUBLIC_URL
  if (!clientId || !publicUrl) {
    return NextResponse.json(
      { message: '尚未配置 GitHub OAuth。' },
      { status: 503 },
    )
  }

  const state = randomBytes(32).toString('base64url')
  const authorize = new URL('https://github.com/login/oauth/authorize')
  authorize.searchParams.set('client_id', clientId)
  authorize.searchParams.set(
    'redirect_uri',
    `${publicUrl}/api/auth/github/callback`,
  )
  authorize.searchParams.set('scope', 'read:user')
  authorize.searchParams.set('state', state)

  const response = NextResponse.redirect(authorize)
  response.cookies.set(oauthStateCookieName, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 10 * 60,
  })
  return response
}
