import { NextRequest, NextResponse } from 'next/server'

import { currentPublisher } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const apiUrl = process.env.DSHHUB_API_URL?.replace(/\/$/, '')
  const publishToken = process.env.DSHHUB_PUBLISH_TOKEN
  if (!apiUrl || !publishToken) {
    return NextResponse.json(
      {
        message:
          '发布服务尚未配置，请设置 DSHHUB_API_URL 和 DSHHUB_PUBLISH_TOKEN。',
      },
      { status: 503 },
    )
  }
  const publisher = await currentPublisher()
  if (!publisher) {
    return NextResponse.json(
      { message: '请先登录发布者账号。' },
      { status: 401 },
    )
  }
  const publicUrl = process.env.DSHHUB_PUBLIC_URL
  const origin = request.headers.get('origin')
  if (publicUrl && origin && origin !== new URL(publicUrl).origin) {
    return NextResponse.json({ message: '请求来源校验失败。' }, { status: 403 })
  }

  const response = await fetch(`${apiUrl}/v1/submissions`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${publishToken}`,
      'content-type': 'application/json',
      'x-dshhub-publisher': publisher.login,
    },
    body: await request.text(),
    cache: 'no-store',
  })
  return new NextResponse(response.body, {
    status: response.status,
    headers: {
      'content-type':
        response.headers.get('content-type') ?? 'application/json',
    },
  })
}
