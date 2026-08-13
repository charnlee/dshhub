import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { getAuthStore, sessionCookieName } from '@/lib/auth'

export async function POST(request: Request) {
  const cookieStore = await cookies()
  const token = cookieStore.get(sessionCookieName)?.value
  if (token) await getAuthStore()?.deleteWebSession(token)
  const response = NextResponse.redirect(new URL('/', request.url), 303)
  response.cookies.delete(sessionCookieName)
  return response
}
