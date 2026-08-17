'use client'

import type { Submission } from '@dshhub/contracts'
import { Check, Loader2, X } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

export function ReviewQueue({ initialItems }: { initialItems: Submission[] }) {
  const [items, setItems] = useState(initialItems)
  const [workingId, setWorkingId] = useState<string>()
  const [error, setError] = useState<string>()

  async function review(id: string, action: 'approve' | 'reject') {
    const reason =
      action === 'reject'
        ? window.prompt('请输入拒绝原因：')?.trim()
        : undefined
    if (action === 'reject' && !reason) return
    setWorkingId(id)
    setError(undefined)
    try {
      const response = await fetch(`/api/admin/submissions/${id}/review`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, reason }),
      })
      const result = (await response.json()) as { message?: string }
      if (!response.ok) throw new Error(result.message ?? '审核操作失败。')
      setItems((current) => current.filter((item) => item.id !== id))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setWorkingId(undefined)
    }
  }

  if (items.length === 0)
    return (
      <Card className="p-8 text-center text-sm text-muted-foreground">
        当前没有等待人工审核的插件。
      </Card>
    )

  return (
    <div className="space-y-4">
      {error && <p className="text-sm text-red-700">{error}</p>}
      {items.map((submission) => (
        <Card key={submission.id} className="p-5">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {submission.packageName ?? submission.repository}
              </p>
              <p className="mt-1 break-all font-mono text-xs text-muted-foreground">
                {submission.source} · {submission.version ?? submission.ref}
              </p>
              <p className="mt-3 text-sm leading-6 text-amber-700">
                {submission.error ?? '静态分析需要人工复核。'}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                提交于 {new Date(submission.createdAt).toLocaleString('zh-CN')}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={() => review(submission.id, 'approve')}
                disabled={Boolean(workingId)}
              >
                {workingId === submission.id ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <Check />
                )}
                批准
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => review(submission.id, 'reject')}
                disabled={Boolean(workingId)}
              >
                <X /> 拒绝
              </Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}
