'use client'

import { Check, Copy } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/button'

export function CopyCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    await navigator.clipboard.writeText(command)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border bg-neutral-950 p-2 pl-4 text-neutral-100 shadow-sm">
      <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap text-sm">
        {command}
      </code>
      <Button
        variant="ghost"
        size="icon"
        onClick={copy}
        className="shrink-0 text-neutral-400 hover:bg-white/10 hover:text-white"
        aria-label="复制安装命令"
      >
        {copied ? <Check className="text-emerald-400" /> : <Copy />}
      </Button>
    </div>
  )
}
