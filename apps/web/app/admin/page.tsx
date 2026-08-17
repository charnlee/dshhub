import {
  Activity,
  ArrowRight,
  ChartNoAxesCombined,
  Eye,
  PackageSearch,
  ShieldCheck,
  Users,
} from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { currentPublisher, getAuthStore } from '@/lib/auth'

export const metadata = { title: '管理后台' }
export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const publisher = await currentPublisher()
  if (!publisher || publisher.role !== 'admin') notFound()
  const store = getAuthStore()
  if (!store) notFound()

  const [analytics, catalog, operations] = await Promise.all([
    store.analyticsSummary(),
    store.searchPlugins({ page: 1, limit: 1 }),
    store.operationalMetrics(),
  ])
  const maxViews = Math.max(1, ...analytics.trend.map((item) => item.views))
  const number = new Intl.NumberFormat('zh-CN')

  const stats = [
    {
      label: '今日浏览量',
      value: analytics.today.views,
      detail: `${analytics.today.visitors} 位访客`,
      icon: Eye,
    },
    {
      label: '近 7 天浏览量',
      value: analytics.sevenDays.views,
      detail: `${analytics.sevenDays.visitors} 位访客`,
      icon: Activity,
    },
    {
      label: '近 30 天访客',
      value: analytics.thirtyDays.visitors,
      detail: `${analytics.thirtyDays.views} 次浏览`,
      icon: Users,
    },
    {
      label: '已收录插件',
      value: catalog.total,
      detail: `${operations.reviewRequired} 个等待审核`,
      icon: PackageSearch,
    },
  ]

  return (
    <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
        <div>
          <Badge variant="outline" className="gap-1.5">
            <ShieldCheck className="size-3.5" /> 仅管理员可见
          </Badge>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight">
            数据概览
          </h1>
          <p className="mt-2 text-muted-foreground">
            访问统计采用匿名访客标识，不保存访客原始 IP。
          </p>
        </div>
        <Button variant="outline" className="sm:ml-auto" asChild>
          <Link href="/admin/reviews">
            插件审核 <ArrowRight />
          </Link>
        </Button>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <stat.icon className="size-4 text-primary" />
            </div>
            <p className="mt-3 text-3xl font-semibold">
              {number.format(stat.value)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{stat.detail}</p>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <Card className="p-6">
          <div className="flex items-center gap-2">
            <ChartNoAxesCombined className="size-5 text-primary" />
            <h2 className="font-semibold">最近 14 天趋势</h2>
          </div>
          <div className="mt-8 flex h-56 items-end gap-2">
            {analytics.trend.map((item) => (
              <div
                key={item.date}
                className="group flex min-w-0 flex-1 flex-col items-center justify-end gap-2"
                title={`${item.date}：${item.views} 次浏览，${item.visitors} 位访客`}
              >
                <span className="text-[10px] text-muted-foreground opacity-0 transition group-hover:opacity-100">
                  {item.views}
                </span>
                <div
                  className="w-full min-w-2 rounded-t-md bg-primary/80 transition hover:bg-primary"
                  style={{
                    height: `${Math.max(3, (item.views / maxViews) * 180)}px`,
                  }}
                />
                <span className="text-[10px] text-muted-foreground">
                  {item.date.slice(5)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-semibold">系统状态</h2>
          <dl className="mt-5 space-y-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">活跃 Worker</dt>
              <dd>{operations.activeWorkers}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">索引队列</dt>
              <dd>{operations.queuedJobs}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">等待审核</dt>
              <dd>{operations.reviewRequired}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">失败任务</dt>
              <dd>{operations.failedJobs}</dd>
            </div>
          </dl>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="border-b px-6 py-4">
            <h2 className="font-semibold">热门页面 · 近 30 天</h2>
          </div>
          <div className="divide-y">
            {analytics.topPages.length ? (
              analytics.topPages.map((item) => (
                <div
                  key={item.path}
                  className="flex items-center gap-4 px-6 py-3"
                >
                  <Link
                    href={item.path}
                    className="min-w-0 flex-1 truncate text-sm hover:text-primary"
                  >
                    {item.path}
                  </Link>
                  <span className="text-xs text-muted-foreground">
                    {item.visitors} 人 · {item.views} PV
                  </span>
                </div>
              ))
            ) : (
              <p className="px-6 py-10 text-center text-sm text-muted-foreground">
                暂无访问数据
              </p>
            )}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b px-6 py-4">
            <h2 className="font-semibold">访问来源 · 近 30 天</h2>
          </div>
          <div className="divide-y">
            {analytics.referrers.length ? (
              analytics.referrers.map((item) => (
                <div key={item.host} className="flex px-6 py-3 text-sm">
                  <span className="min-w-0 flex-1 truncate">{item.host}</span>
                  <span className="text-muted-foreground">{item.views} PV</span>
                </div>
              ))
            ) : (
              <p className="px-6 py-10 text-center text-sm text-muted-foreground">
                暂无外部来源数据
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
