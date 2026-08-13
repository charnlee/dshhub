'use client'

import { AlertTriangle, RefreshCw } from 'lucide-react'
import { useEffect } from 'react'

import { Button } from '@/components/ui/button'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-5 text-center">
      <AlertTriangle className="size-12 text-amber-600" />
      <h1 className="mt-5 text-3xl font-semibold">页面暂时不可用</h1>
      <p className="mt-3 text-muted-foreground">
        服务可能正在更新，请稍后重试。
      </p>
      <Button className="mt-7" onClick={reset}>
        <RefreshCw /> 重新加载
      </Button>
    </div>
  )
}
