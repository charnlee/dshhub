import { NextRequest, NextResponse } from 'next/server'

import { currentPublisher } from '@/lib/auth'

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const publisher = await currentPublisher()
  if (!publisher || !['moderator', 'admin'].includes(publisher.role)) {
    return NextResponse.json({ message: '需要审核员权限。' }, { status: 403 })
  }
  const publicUrl = process.env.DSHHUB_PUBLIC_URL
  const origin = request.headers.get('origin')
  if (publicUrl && origin && origin !== new URL(publicUrl).origin) {
    return NextResponse.json({ message: '请求来源校验失败。' }, { status: 403 })
  }
  const apiUrl = process.env.DSHHUB_API_URL?.replace(/\/$/, '')
  const publishToken = process.env.DSHHUB_PUBLISH_TOKEN
  if (!apiUrl || !publishToken)
    return NextResponse.json({ message: '审核服务尚未配置。' }, { status: 503 })

  const { id } = await context.params
  const response = await fetch(
    `${apiUrl}/v1/admin/submissions/${encodeURIComponent(id)}/review`,
    {
      method: 'POST',
      headers: {
        authorization: `Bearer ${publishToken}`,
        'content-type': 'application/json',
        'x-dshhub-publisher': publisher.login,
        'x-dshhub-role': publisher.role,
      },
      body: await request.text(),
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
