import { NextRequest, NextResponse } from 'next/server'

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const apiUrl = process.env.DSHHUB_API_URL?.replace(/\/$/, '')
  if (!apiUrl) {
    return NextResponse.json(
      { message: '安装计划服务尚未配置。' },
      { status: 503 },
    )
  }
  const { slug } = await context.params
  const response = await fetch(
    `${apiUrl}/v1/plugins/${encodeURIComponent(slug)}/install-plan`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: await request.text(),
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    },
  )
  return new NextResponse(response.body, {
    status: response.status,
    headers: {
      'content-type':
        response.headers.get('content-type') ?? 'application/json',
    },
  })
}
