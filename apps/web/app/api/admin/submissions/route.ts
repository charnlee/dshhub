import { NextResponse } from 'next/server'

import { currentPublisher } from '@/lib/auth'

export async function GET() {
  const publisher = await currentPublisher()
  if (!publisher || !['moderator', 'admin'].includes(publisher.role)) {
    return NextResponse.json({ message: '需要审核员权限。' }, { status: 403 })
  }
  const apiUrl = process.env.DSHHUB_API_URL?.replace(/\/$/, '')
  const publishToken = process.env.DSHHUB_PUBLISH_TOKEN
  if (!apiUrl || !publishToken)
    return NextResponse.json({ message: '审核服务尚未配置。' }, { status: 503 })

  const response = await fetch(
    `${apiUrl}/v1/admin/submissions?status=review_required&limit=100`,
    {
      headers: {
        authorization: `Bearer ${publishToken}`,
        'x-dshhub-publisher': publisher.login,
        'x-dshhub-role': publisher.role,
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
