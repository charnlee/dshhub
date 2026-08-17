import {
  BarChart3,
  Bell,
  Bot,
  CalendarClock,
  Code2,
  Database,
  Drama,
  Eye,
  FileSearch,
  Gauge,
  GitFork,
  Globe2,
  History,
  Import,
  Layers3,
  LayoutDashboard,
  MessageCircle,
  Route,
  ScanSearch,
  Shield,
  Shapes,
  Store,
  Terminal,
} from 'lucide-react'

import { cn } from '@/lib/utils'

const icons = {
  bot: Bot,
  bell: Bell,
  calendar: CalendarClock,
  chart: BarChart3,
  code: Code2,
  database: Database,
  eye: Eye,
  'file-search': FileSearch,
  gauge: Gauge,
  github: GitFork,
  globe: Globe2,
  history: History,
  import: Import,
  layers: Layers3,
  layout: LayoutDashboard,
  masks: Drama,
  message: MessageCircle,
  route: Route,
  scan: ScanSearch,
  shield: Shield,
  shapes: Shapes,
  store: Store,
  terminal: Terminal,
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
