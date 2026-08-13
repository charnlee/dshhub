import {
  Filter,
  PackageSearch,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react'

import { PluginCard } from '@/components/plugin-card'
import { SearchBox } from '@/components/search-box'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { searchPlugins } from '@/lib/registry'

interface PluginsPageProps {
  searchParams: Promise<{ q?: string }>
}

export const metadata = { title: '浏览插件' }

export default async function PluginsPage({ searchParams }: PluginsPageProps) {
  const { q = '' } = await searchParams
  const { items: results, total } = await searchPlugins(q)

  return (
    <div className="mx-auto min-h-[75vh] max-w-7xl px-5 py-12 lg:px-8">
      <div className="max-w-3xl">
        <Badge variant="outline" className="mb-4 gap-1.5">
          <PackageSearch className="size-3.5" /> 能力目录
        </Badge>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          浏览插件
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          按结果搜索、检查验证证据，并选择与你的 Profile 兼容的发布版本。
        </p>
        <SearchBox className="mt-7" defaultValue={q} compact />
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-2 border-y py-4">
        <Button variant="outline" size="sm">
          <Filter /> 分类
        </Button>
        <Button variant="outline" size="sm">
          <ShieldCheck /> 已验证
        </Button>
        <Button variant="outline" size="sm">
          <SlidersHorizontal /> 兼容
        </Button>
        <span className="ml-auto text-sm text-muted-foreground">
          共 {total} 个插件
        </span>
      </div>

      {results.length > 0 ? (
        <div className="mt-7 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {results.map((plugin) => (
            <PluginCard key={plugin.slug} plugin={plugin} />
          ))}
        </div>
      ) : (
        <div className="py-24 text-center">
          <PackageSearch className="mx-auto size-10 text-muted-foreground" />
          <h2 className="mt-4 text-xl font-semibold">暂时没有匹配的能力</h2>
          <p className="mt-2 text-muted-foreground">
            可以尝试更宽泛的使用场景，或者移除筛选条件。
          </p>
        </div>
      )}
    </div>
  )
}
