import { plugins } from '@dshhub/catalog'
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  CircleDot,
  Clock3,
  Download,
  ExternalLink,
  GitFork,
  PackageCheck,
  ScanSearch,
  ShieldCheck,
  Star,
} from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { InstallPlan } from '@/components/install-plan'
import { PluginIcon } from '@/components/plugin-icon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatDownloads } from '@/lib/utils'
import { getPlugin } from '@/lib/registry'

interface PluginPageProps {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return plugins.map((plugin) => ({ slug: plugin.slug }))
}

export async function generateMetadata({
  params,
}: PluginPageProps): Promise<Metadata> {
  const plugin = await getPlugin((await params).slug)
  return plugin
    ? { title: plugin.displayName, description: plugin.summary }
    : { title: '没有找到插件' }
}

const stateIcon = {
  passed: <CheckCircle2 className="size-4 text-emerald-600" />,
  warning: <AlertTriangle className="size-4 text-amber-600" />,
  pending: <Clock3 className="size-4 text-muted-foreground" />,
  failed: <AlertTriangle className="size-4 text-red-600" />,
}

const stateLabel = {
  passed: '通过',
  warning: '有警告',
  pending: '等待验证',
  failed: '失败',
}

const riskLabel = { low: '低风险', medium: '中风险', high: '高风险' }
const platformLabel = { linux: 'Linux', macos: 'macOS', windows: 'Windows' }

export default async function PluginPage({ params }: PluginPageProps) {
  const plugin = await getPlugin((await params).slug)
  if (!plugin) notFound()

  const checks = [
    ['构建来源证明', plugin.verification.provenance],
    ['静态分析', plugin.verification.staticAnalysis],
    ['沙箱测试', plugin.verification.sandboxTest],
    ['兼容性', plugin.verification.compatibility.status],
  ] as const

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
      <div className="flex flex-col gap-6 border-b pb-9 md:flex-row md:items-start">
        <PluginIcon
          name={plugin.icon}
          className="size-16 rounded-2xl [&_svg]:size-7"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {plugin.displayName}
            </h1>
            {plugin.trustLevel === 'verified' && (
              <Badge variant="success" className="gap-1">
                <ShieldCheck className="size-3.5" /> 已验证
              </Badge>
            )}
            {plugin.trustLevel === 'experimental' && (
              <Badge variant="warning">实验性</Badge>
            )}
          </div>
          <p className="mt-2 font-mono text-sm text-muted-foreground">
            {plugin.packageName}
          </p>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-muted-foreground">
            {plugin.description}
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <span>
              作者：
              <strong className="font-medium text-foreground">
                {plugin.publisher}
              </strong>
            </span>
            <span className="flex items-center gap-1.5">
              <Download className="size-4" />{' '}
              {formatDownloads(plugin.downloads)} 次安装
            </span>
            <span className="flex items-center gap-1.5">
              <Star className="size-4" /> {formatDownloads(plugin.githubStars)}{' '}
              Stars
            </span>
            <span>v{plugin.version}</span>
            <span>{plugin.license}</span>
          </div>
        </div>
        <Button variant="outline" asChild>
          <a href={plugin.repository}>
            <GitFork /> 源代码 <ExternalLink className="size-3.5" />
          </a>
        </Button>
      </div>

      <div className="grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-10">
          <section>
            <h2 className="text-xl font-semibold">安装</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              先生成只读安装计划，审查固定版本、制品、配置变化和验证状态；明确确认后才会显示命令。
            </p>
            <InstallPlan slug={plugin.slug} />
          </section>

          <section>
            <h2 className="text-xl font-semibold">能力</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {plugin.capabilities.map((capability) => (
                <Card
                  key={capability.id}
                  className="flex items-center gap-3 p-4"
                >
                  <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Box className="size-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{capability.label}</p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {capability.id}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold">它能做什么</h2>
            <div className="mt-4 space-y-3">
              {plugin.readme.map((paragraph) => (
                <div
                  key={paragraph}
                  className="flex gap-3 text-sm leading-7 text-muted-foreground"
                >
                  <CircleDot className="mt-1.5 size-4 shrink-0 text-primary" />{' '}
                  {paragraph}
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold">权限标签</h2>
            <div className="mt-4 overflow-hidden rounded-2xl border bg-card">
              {plugin.permissions.length > 0 ? (
                plugin.permissions.map((permission, index) => (
                  <div
                    key={permission.id}
                    className={`flex gap-4 p-5 ${index ? 'border-t' : ''}`}
                  >
                    {permission.risk === 'high' ? (
                      <AlertTriangle className="mt-0.5 size-5 text-amber-600" />
                    ) : (
                      <ShieldCheck className="mt-0.5 size-5 text-primary" />
                    )}
                    <div>
                      <p className="font-medium">{permission.label}</p>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        {permission.detail}
                      </p>
                    </div>
                    <Badge
                      variant={
                        permission.risk === 'high' ? 'warning' : 'outline'
                      }
                      className="ml-auto h-fit"
                    >
                      {riskLabel[permission.risk]}
                    </Badge>
                  </div>
                ))
              ) : (
                <div className="flex gap-3 p-5 text-sm text-muted-foreground">
                  <ShieldCheck className="size-5 shrink-0 text-primary" />
                  清单未声明额外权限；这不代表已经完成沙箱验证。
                </div>
              )}
            </div>
          </section>

          {plugin.analysis && (
            <section>
              <div className="flex items-center gap-2">
                <ScanSearch className="size-5 text-primary" />
                <h2 className="text-xl font-semibold">制品分析</h2>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                发布 Worker 已校验制品完整性、Bundle Patch 和基础供应链风险。
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <Card className="p-4">
                  <p className="text-xs text-muted-foreground">完整性</p>
                  <p className="mt-1 font-medium">
                    {plugin.analysis.integrityVerified ? '已校验' : '未通过'}
                  </p>
                </Card>
                <Card className="p-4">
                  <p className="text-xs text-muted-foreground">文件数</p>
                  <p className="mt-1 font-medium">
                    {plugin.analysis.fileCount.toLocaleString('zh-CN')}
                  </p>
                </Card>
                <Card className="p-4">
                  <p className="text-xs text-muted-foreground">解包体积</p>
                  <p className="mt-1 font-medium">
                    {(plugin.analysis.unpackedBytes / 1024 / 1024).toFixed(2)}{' '}
                    MiB
                  </p>
                </Card>
              </div>
              {plugin.analysis.findings.length > 0 && (
                <div className="mt-3 overflow-hidden rounded-2xl border bg-card">
                  {plugin.analysis.findings.map((finding, index) => (
                    <div
                      key={`${finding.code}-${finding.path ?? index}`}
                      className={`p-4 text-sm ${index ? 'border-t' : ''}`}
                    >
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            finding.severity === 'high' ? 'warning' : 'outline'
                          }
                        >
                          {finding.severity === 'high'
                            ? '高风险'
                            : finding.severity === 'warning'
                              ? '警告'
                              : '信息'}
                        </Badge>
                        <span className="font-mono text-xs text-muted-foreground">
                          {finding.code}
                        </span>
                      </div>
                      <p className="mt-2 text-muted-foreground">
                        {finding.message}
                        {finding.path ? `（${finding.path}）` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        <aside className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <PackageCheck className="size-5 text-primary" />
              <h2 className="font-semibold">验证状态</h2>
            </div>
            <div className="mt-5 space-y-3">
              {checks.map(([label, state]) => (
                <div key={label} className="flex items-center gap-2.5 text-sm">
                  {stateIcon[state]}
                  <span>{label}</span>
                  <span className="ml-auto capitalize text-muted-foreground">
                    {stateLabel[state]}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-5 border-t pt-4 text-xs leading-5 text-muted-foreground">
              最近索引：
              {new Date(plugin.verifiedAt).toLocaleDateString('zh-CN', {
                dateStyle: 'medium',
              })}
            </p>
          </Card>

          <Card className="p-5">
            <h2 className="font-semibold">兼容性</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex gap-4">
                <dt className="text-muted-foreground">Harness</dt>
                <dd className="ml-auto font-mono text-xs">
                  {plugin.verification.compatibility.harness}
                </dd>
              </div>
              <div className="flex gap-4">
                <dt className="text-muted-foreground">Node.js</dt>
                <dd className="ml-auto font-mono text-xs">
                  {plugin.verification.compatibility.node}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">平台</dt>
                <dd className="mt-2 flex flex-wrap gap-1.5">
                  {plugin.verification.compatibility.platforms.length > 0 ? (
                    plugin.verification.compatibility.platforms.map(
                      (platform) => (
                        <Badge key={platform} variant="secondary">
                          {platformLabel[platform]}
                        </Badge>
                      ),
                    )
                  ) : (
                    <Badge variant="outline">尚未验证</Badge>
                  )}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="p-5 text-sm">
            <h2 className="font-semibold">分类</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {plugin.categories.map((category) => (
                <Link
                  key={category}
                  href={`/plugins?q=${encodeURIComponent(category)}`}
                >
                  <Badge variant="outline">{category}</Badge>
                </Link>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  )
}
