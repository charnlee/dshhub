import { PackageSearch, SlidersHorizontal } from 'lucide-react'
import Link from 'next/link'

import { PluginCard } from '@/components/plugin-card'
import { SearchBox } from '@/components/search-box'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { searchPlugins } from '@/lib/registry'

interface PluginsPageProps {
  searchParams: Promise<{
    q?: string
    page?: string
    category?: string
    trust?: 'verified' | 'community' | 'experimental'
    sort?: 'relevance' | 'downloads' | 'newest'
  }>
}

export const metadata = { title: '浏览插件' }

export default async function PluginsPage({ searchParams }: PluginsPageProps) {
  const params = await searchParams
  const q = params.q ?? ''
  const page = Math.max(1, Number(params.page) || 1)
  const category = params.category ?? ''
  const trust = params.trust
  const sort = params.sort ?? 'relevance'
  const limit = 12
  const { items: results, total } = await searchPlugins(q, page, limit, {
    category: category || undefined,
    trustLevel: trust,
    sort,
  })
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const pageHref = (target: number) => {
    const next = new URLSearchParams()
    if (q) next.set('q', q)
    if (category) next.set('category', category)
    if (trust) next.set('trust', trust)
    if (sort !== 'relevance') next.set('sort', sort)
    next.set('page', String(target))
    return `/plugins?${next}`
  }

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

      <form className="mt-10 flex flex-wrap items-center gap-2 border-y py-4">
        {q && <input type="hidden" name="q" value={q} />}
        <SlidersHorizontal className="mr-1 size-4 text-muted-foreground" />
        <select
          name="category"
          defaultValue={category}
          aria-label="分类"
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="">全部分类</option>
          {[
            'Agent 工具',
            'Agent Preset',
            'Web UI',
            'Windows',
            '上下文',
            '开发工具',
            '视觉',
            '终端界面',
            '生成式 UI',
            '记忆',
            '搜索',
            '模型与路由',
            '会话管理',
            '角色扮演',
            '插件管理',
            '权限',
            '自动化',
            '迁移',
            '消息平台',
            '通知',
            '用量统计',
            '可视化',
          ].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select
          name="trust"
          defaultValue={trust ?? ''}
          aria-label="信任级别"
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="">全部信任级别</option>
          <option value="verified">已验证</option>
          <option value="community">社区</option>
          <option value="experimental">实验性</option>
        </select>
        <select
          name="sort"
          defaultValue={sort}
          aria-label="排序"
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          <option value="relevance">相关度</option>
          <option value="downloads">安装量</option>
          <option value="newest">最新发布</option>
        </select>
        <Button type="submit" variant="outline" size="sm">
          应用筛选
        </Button>
        <span className="ml-auto text-sm text-muted-foreground">
          共 {total} 个插件
        </span>
      </form>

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
      {totalPages > 1 && (
        <nav
          aria-label="插件分页"
          className="mt-10 flex items-center justify-center gap-3"
        >
          <Button variant="outline" size="sm" asChild>
            <Link
              href={pageHref(Math.max(1, page - 1))}
              aria-disabled={page <= 1}
              className={page <= 1 ? 'pointer-events-none opacity-50' : ''}
            >
              上一页
            </Link>
          </Button>
          <span className="text-sm text-muted-foreground">
            第 {Math.min(page, totalPages)} / {totalPages} 页
          </span>
          <Button variant="outline" size="sm" asChild>
            <Link
              href={pageHref(Math.min(totalPages, page + 1))}
              aria-disabled={page >= totalPages}
              className={
                page >= totalPages ? 'pointer-events-none opacity-50' : ''
              }
            >
              下一页
            </Link>
          </Button>
        </nav>
      )}
    </div>
  )
}
