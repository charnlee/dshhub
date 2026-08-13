import { Bot, Database, GitFork, Globe2, Route, Shapes } from 'lucide-react'

import { cn } from '@/lib/utils'

const icons = {
  bot: Bot,
  database: Database,
  github: GitFork,
  globe: Globe2,
  route: Route,
  shapes: Shapes,
}

interface PluginIconProps {
  name: string
  className?: string
}

export function PluginIcon({ name, className }: PluginIconProps) {
  const Icon = icons[name as keyof typeof icons] ?? Shapes

  return (
    <div
      className={cn(
        'flex size-11 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br from-white to-secondary text-foreground shadow-sm',
        className,
      )}
    >
      <Icon className="size-5" strokeWidth={1.8} />
    </div>
  )
}
