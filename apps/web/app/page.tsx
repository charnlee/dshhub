import {
  ArrowRight,
  Blocks,
  Bot,
  Braces,
  CheckCircle2,
  FlaskConical,
  GitBranch,
  LockKeyhole,
  Network,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Workflow,
} from 'lucide-react'
import Link from 'next/link'

import { PluginCard } from '@/components/plugin-card'
import { SearchBox } from '@/components/search-box'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { searchPlugins } from '@/lib/registry'

const categories = [
  {
    name: '开发工具',
    description: 'Git、代码审查、CI 和 Issue 工作流',
    icon: Braces,
  },
  {
    name: '模型与路由',
    description: '模型提供者、网关和用量策略',
    icon: GitBranch,
  },
  {
    name: '记忆',
    description: '本地与远程知识和记忆提供者',
    icon: Network,
  },
  {
    name: 'Agent 工具',
    description: '可被 Agent 按需发现的专用能力',
    icon: Bot,
  },
]

const trustSignals = [
  {
    icon: ScanSearch,
    title: '安装前自动分析',
    description: '检查 Manifest、依赖、脚本、权限以及 Loader 配置变化。',
  },
  {
    icon: Workflow,
    title: '组合变更预览',
    description: '授权前查看 Profile、Bundle、Service 和工具的准确变化。',
  },
  {
    icon: LockKeyhole,
    title: '可验证的发布版本',
    description: '持续展示精确版本、制品完整性、来源证明和兼容性结果。',
  },
]

export default async function HomePage() {
  const { items: plugins } = await searchPlugins()
  return (
    <>
      <section className="relative overflow-hidden border-b">
        <div className="page-grid absolute inset-0" />
        <div className="relative mx-auto max-w-5xl px-5 py-24 text-center sm:py-32 lg:px-8">
          <Badge
            variant="outline"
            className="mb-6 gap-1.5 bg-background/80 py-1"
          >
            <Sparkles className="size-3.5 text-primary" />
            DeepSeek Harness 能力注册中心
          </Badge>
          <h1 className="mx-auto max-w-4xl text-balance text-4xl font-semibold tracking-[-0.04em] sm:text-6xl lg:text-7xl">
            为你的 Harness 找到恰到好处的能力。
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg leading-8 text-muted-foreground sm:text-xl">
            按能力发现插件，检查兼容性与风险，通过明确且可回滚的计划完成安装。
          </p>
          <SearchBox className="mx-auto mt-10 max-w-2xl" />
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
            <span>试试：</span>
            <Link
              href="/plugins?q=GitHub+pull+request"
              className="rounded-full border bg-background px-2.5 py-1 hover:text-foreground"
            >
              审查 GitHub Pull Request
            </Link>
            <Link
              href="/plugins?q=local+memory"
              className="rounded-full border bg-background px-2.5 py-1 hover:text-foreground"
            >
              私有本地记忆
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-primary">精选发布</p>
            <h2 className="mt-1 text-3xl font-semibold tracking-tight">
              从可信的能力积木开始
            </h2>
          </div>
          <Button variant="ghost" className="sm:ml-auto" asChild>
            <Link href="/plugins">
              浏览全部插件 <ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {plugins
            .filter((plugin) => plugin.featured)
            .map((plugin) => (
              <PluginCard key={plugin.slug} plugin={plugin} />
            ))}
        </div>
      </section>

      <section className="border-y bg-card/50">
        <div className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-primary">
              能力优先的发现方式
            </p>
            <h2 className="mt-1 text-3xl font-semibold tracking-tight">
              搜索想要的结果，而不只是包名
            </h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              DSH Hub 理解工具、服务、提供者、权限以及它们适合的 Profile。
            </p>
          </div>
          <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <Link
                key={category.name}
                href={`/plugins?q=${encodeURIComponent(category.name)}`}
              >
                <Card className="h-full p-5 transition hover:border-primary/30 hover:shadow-md">
                  <category.icon className="size-5 text-primary" />
                  <h3 className="mt-5 font-semibold">{category.name}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {category.description}
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section
        id="trust"
        className="mx-auto grid max-w-7xl gap-14 px-5 py-24 lg:grid-cols-[0.9fr_1.1fr] lg:px-8"
      >
        <div>
          <Badge variant="success" className="gap-1.5">
            <ShieldCheck className="size-3.5" /> 用证据建立信任
          </Badge>
          <h2 className="mt-5 text-4xl font-semibold tracking-tight">
            在运行之前，先看清它会改变什么。
          </h2>
          <p className="mt-4 max-w-xl text-lg leading-8 text-muted-foreground">
            插件会在 Harness Host 中执行。DSH Hub
            将安装视为需要审查的配置变更，而不是一次盲目的软件下载。
          </p>
          <div className="mt-8 rounded-2xl border bg-neutral-950 p-5 font-mono text-sm text-neutral-300 shadow-xl">
            <div className="flex items-center gap-2 border-b border-white/10 pb-4 text-xs text-neutral-500">
              <span className="size-2 rounded-full bg-red-400" />
              <span className="size-2 rounded-full bg-amber-400" />
              <span className="size-2 rounded-full bg-emerald-400" />
              <span className="ml-2">安装计划</span>
            </div>
            <div className="space-y-2 pt-4">
              <p>
                <span className="text-emerald-400">+</span> 依赖
                @dshhub/github-toolkit@1.4.2
              </p>
              <p>
                <span className="text-emerald-400">+</span> 服务 github
              </p>
              <p>
                <span className="text-emerald-400">+</span> 工具 github.search,
                github.pull_request
              </p>
              <p>
                <span className="text-amber-300">!</span> 网络 api.github.com
              </p>
              <p>
                <span className="text-amber-300">!</span> 凭据 GITHUB_TOKEN
              </p>
              <p className="pt-2 text-neutral-500">
                不会替换现有 Loader 条目。
              </p>
            </div>
          </div>
        </div>
        <div className="grid content-center gap-4">
          {trustSignals.map((signal) => (
            <div
              key={signal.title}
              className="flex gap-4 rounded-2xl border bg-card p-5 shadow-sm"
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <signal.icon className="size-5" />
              </div>
              <div>
                <h3 className="font-semibold">{signal.title}</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  {signal.description}
                </p>
              </div>
              <CheckCircle2 className="ml-auto size-5 shrink-0 text-primary" />
            </div>
          ))}
          <div className="flex items-center gap-3 rounded-2xl border border-dashed p-5 text-sm text-muted-foreground">
            <FlaskConical className="size-5 text-amber-600" />
            兼容性观测站和隔离试用 Profile 正在开发中。
          </div>
        </div>
      </section>

      <section className="border-t bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-7xl flex-col gap-7 px-5 py-16 sm:flex-row sm:items-center lg:px-8">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-primary-foreground/70">
              <Blocks className="size-4" /> 共建插件生态
            </div>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">
              让发布和安装一样清晰可控。
            </h2>
          </div>
          <Button variant="secondary" size="lg" className="sm:ml-auto" asChild>
            <Link href="/publish">
              发布插件 <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </>
  )
}
