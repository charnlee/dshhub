import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  const apiUrl = process.env.DSHHUB_API_URL ?? 'http://127.0.0.1:4100'
  try {
    const response = await fetch(`${apiUrl}/health/ready`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5_000),
    })
    if (!response.ok) throw new Error(`API returned ${response.status}`)
    return NextResponse.json({ status: 'ready' })
  } catch {
    return NextResponse.json({ status: 'unavailable' }, { status: 503 })
  }
}
