import type { PublisherIdentity } from '@dshhub/contracts'
import {
  createPostgresRegistryStore,
  type PostgresRegistryStore,
} from '@dshhub/database'
import { cookies } from 'next/headers'

export const sessionCookieName = 'dshhub_session'
export const oauthStateCookieName = 'dshhub_oauth_state'

declare global {
  var __dshhubAuthStore: PostgresRegistryStore | undefined
}

export function getAuthStore() {
  if (!process.env.DATABASE_URL) return undefined
  globalThis.__dshhubAuthStore ??= createPostgresRegistryStore(
    process.env.DATABASE_URL,
  )
  return globalThis.__dshhubAuthStore
}

export async function currentPublisher(): Promise<
  PublisherIdentity | undefined
> {
  const token = (await cookies()).get(sessionCookieName)?.value
  if (!token) return undefined
  return getAuthStore()?.getPublisherBySession(token)
}

export function sessionCookieOptions(expires: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    expires,
  }
}
