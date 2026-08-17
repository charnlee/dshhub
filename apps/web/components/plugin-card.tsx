import type { PluginSummary } from '@dshhub/contracts'
import {
  ArrowUpRight,
  Download,
  FlaskConical,
  ShieldCheck,
  Star,
} from 'lucide-react'
import Link from 'next/link'

import { PluginIcon } from '@/components/plugin-icon'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { formatDownloads } from '@/lib/utils'

export function PluginCard({ plugin }: { plugin: PluginSummary }) {
  return (
    <Link href={`/plugins/${plugin.slug}`} className="group block h-full">
      <Card className="flex h-full flex-col p-5 transition duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/30 group-hover:shadow-lg group-hover:shadow-black/5">
        <div className="flex items-start gap-3">
          <PluginIcon name={plugin.icon} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate font-semibold tracking-tight">
                {plugin.displayName}
              </h3>
              {plugin.trustLevel === 'verified' ? (
                <ShieldCheck
                  className="size-4 shrink-0 text-primary"
                  aria-label="已验证"
                />
              ) : plugin.trustLevel === 'experimental' ? (
                <FlaskConical
                  className="size-4 shrink-0 text-amber-600"
                  aria-label="实验性"
                />
              ) : null}
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {plugin.packageName}
            </p>
          </div>
          <ArrowUpRight className="size-4 text-muted-foreground transition group-hover:text-primary" />
        </div>

        <p className="mt-4 line-clamp-2 text-sm leading-6 text-muted-foreground">
          {plugin.summary}
        </p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {plugin.capabilities.slice(0, 2).map((capability) => (
            <Badge key={capability.id} variant="secondary">
              {capability.label}
            </Badge>
          ))}
        </div>

        <div className="mt-auto flex items-center gap-3 border-t pt-4 text-xs text-muted-foreground">
          <span>v{plugin.version}</span>
          <span className="flex items-center gap-1" title="GitHub Star">
            <Star className="size-3.5" />
            {formatDownloads(plugin.githubStars)}
          </span>
          {plugin.downloads > 0 && (
            <span className="flex items-center gap-1">
              <Download className="size-3.5" />
              {formatDownloads(plugin.downloads)}
            </span>
          )}
          <span className="ml-auto">作者：{plugin.publisher}</span>
        </div>
      </Card>
    </Link>
  )
}
