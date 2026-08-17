import type { Submission } from '@dshhub/contracts'
import { ShieldCheck } from 'lucide-react'
import { notFound } from 'next/navigation'

import { ReviewQueue } from '@/components/review-queue'
import { currentPublisher } from '@/lib/auth'

export const metadata = { title: '插件审核' }

export default async function ReviewsPage() {
  const publisher = await currentPublisher()
  if (!publisher || !['moderator', 'admin'].includes(publisher.role)) notFound()

  const apiUrl = process.env.DSHHUB_API_URL?.replace(/\/$/, '')
  const publishToken = process.env.DSHHUB_PUBLISH_TOKEN
  let items: Submission[] = []
  if (apiUrl && publishToken) {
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
    if (response.ok)
      items = ((await response.json()) as { items: Submission[] }).items
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-14 lg:px-8">
      <div className="mb-8">
        <ShieldCheck className="size-7 text-primary" />
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">插件审核</h1>
        <p className="mt-2 text-muted-foreground">
          复核静态分析警告。批准后 Worker 会使用固定版本重新验证再发布。
        </p>
      </div>
      <ReviewQueue initialItems={items} />
    </div>
  )
}
