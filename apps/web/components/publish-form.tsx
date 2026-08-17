'use client'

import type { Submission, SubmissionSource } from '@dshhub/contracts'
import { CheckCircle2, Loader2, Send } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function PublishForm() {
  const [source, setSource] = useState<SubmissionSource>('npm')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string>()
  const [submission, setSubmission] = useState<Submission>()

  useEffect(() => {
    if (
      !submission ||
      !['queued', 'indexing', 'review_required'].includes(submission.status)
    )
      return
    const timer = window.setInterval(
      async () => {
        const response = await fetch(`/api/submissions/${submission.id}`, {
          cache: 'no-store',
        })
        if (response.ok) setSubmission((await response.json()) as Submission)
      },
      submission.status === 'review_required' ? 10_000 : 2_000,
    )
    return () => window.clearInterval(timer)
  }, [submission])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError(undefined)
    setSubmission(undefined)
    const form = new FormData(event.currentTarget)
    const body =
      source === 'npm'
        ? {
            source,
            packageName: form.get('packageName'),
            version: form.get('version') || undefined,
          }
        : {
            source,
            repository: form.get('repository'),
            ref: form.get('ref') || undefined,
          }

    try {
      const response = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
      const result = (await response.json()) as Submission & {
        message?: string
      }
      if (!response.ok)
        throw new Error(result.message ?? '提交失败，请稍后重试。')
      setSubmission(result)
      event.currentTarget.reset()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setPending(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border bg-card p-6 shadow-sm"
    >
      <fieldset disabled={pending}>
        <legend className="font-semibold">提交插件来源</legend>
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">
          {(['npm', 'github'] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setSource(value)}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                source === value
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground'
              }`}
            >
              {value === 'npm' ? 'npm 软件包' : 'GitHub 仓库'}
            </button>
          ))}
        </div>

        {source === 'npm' ? (
          <div className="mt-5 space-y-4">
            <label className="block text-sm font-medium">
              包名
              <Input
                name="packageName"
                required
                placeholder="@scope/dsh-plugin"
                className="mt-2"
              />
            </label>
            <label className="block text-sm font-medium">
              版本
              <Input
                name="version"
                placeholder="留空使用 latest"
                className="mt-2"
              />
            </label>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <label className="block text-sm font-medium">
              GitHub 仓库
              <Input
                name="repository"
                required
                type="url"
                placeholder="https://github.com/owner/repository"
                className="mt-2"
              />
            </label>
            <label className="block text-sm font-medium">
              分支、标签或提交 SHA
              <Input
                name="ref"
                placeholder="留空使用默认分支"
                className="mt-2"
              />
            </label>
          </div>
        )}

        <Button type="submit" className="mt-6 w-full">
          {pending ? <Loader2 className="animate-spin" /> : <Send />}
          {pending ? '正在提交…' : '提交审核'}
        </Button>
      </fieldset>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {submission && (
        <div className="mt-4 rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-800">
          <p className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="size-4" />
            {submission.status === 'queued' && '已进入索引队列'}
            {submission.status === 'indexing' && '正在检查和索引'}
            {submission.status === 'review_required' && '等待人工审核'}
            {submission.status === 'published' && '插件已经发布'}
            {submission.status === 'rejected' && '发布未通过'}
          </p>
          <p className="mt-1 break-all font-mono text-xs">
            提交编号：{submission.id}
          </p>
          {submission.error && (
            <p className="mt-2 text-xs">{submission.error}</p>
          )}
        </div>
      )}
    </form>
  )
}
