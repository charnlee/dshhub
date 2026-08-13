import { NextResponse } from 'next/server'

import { currentPublisher } from '@/lib/auth'

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const publisher = await currentPublisher()
  if (!publisher)
    return NextResponse.json({ message: '请先登录。' }, { status: 401 })
  const apiUrl = process.env.DSHHUB_API_URL?.replace(/\/$/, '')
  const publishToken = process.env.DSHHUB_PUBLISH_TOKEN
  if (!apiUrl || !publishToken) {
    return NextResponse.json({ message: '发布服务尚未配置。' }, { status: 503 })
  }
  const { id } = await context.params
  const response = await fetch(
    `${apiUrl}/v1/submissions/${encodeURIComponent(id)}`,
    {
      headers: {
        authorization: `Bearer ${publishToken}`,
        'x-dshhub-publisher': publisher.login,
      },
      cache: 'no-store',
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
