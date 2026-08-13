import { ArrowRight, Search } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface SearchBoxProps {
  className?: string
  defaultValue?: string
  compact?: boolean
}

export function SearchBox({
  className,
  defaultValue,
  compact,
}: SearchBoxProps) {
  return (
    <form
      action="/plugins"
      className={cn('relative flex items-center', className)}
    >
      <Search className="pointer-events-none absolute left-4 size-5 text-muted-foreground" />
      <Input
        name="q"
        defaultValue={defaultValue}
        className={cn(
          'border-border/80 bg-card pl-12 pr-14 shadow-lg shadow-black/5',
          compact ? 'h-11' : 'h-14 rounded-xl text-base',
        )}
        placeholder="按能力、插件名称或使用场景搜索…"
        aria-label="搜索插件"
      />
      <Button
        type="submit"
        size="icon"
        className={cn(
          'absolute right-1.5',
          compact ? 'size-8' : 'size-11 rounded-lg',
        )}
        aria-label="提交搜索"
      >
        <ArrowRight />
      </Button>
    </form>
  )
}
