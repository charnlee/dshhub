'use client'

import type { InstallPlan as InstallPlanContract } from '@dshhub/contracts'
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { CopyCommand } from '@/components/copy-command'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

const stateLabel = {
  passed: '通过',
  warning: '警告',
  pending: '待验证',
  failed: '失败',
}

export function InstallPlan({ slug }: { slug: string }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string>()
  const [plan, setPlan] = useState<InstallPlanContract>()
  const [approved, setApproved] = useState(false)

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError(undefined)
    setApproved(false)
    const form = new FormData(event.currentTarget)
    try {
      const response = await fetch(
        `/api/plugins/${encodeURIComponent(slug)}/install-plan`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ profile: form.get('profile') }),
        },
      )
      const result = (await response.json()) as InstallPlanContract & {
        message?: string
      }
      if (!response.ok) throw new Error(result.message ?? '无法生成安装计划。')
      setPlan(result)
    } catch (cause) {
      setPlan(undefined)
      setError(cause instanceof Error ? cause.message : String(cause))
    } finally {
      setPending(false)
    }
  }

  const verification = plan?.evidence.verification
  const checks = verification
    ? ([
        ['来源证明', verification.provenance],
        ['静态分析', verification.staticAnalysis],
        ['沙箱测试', verification.sandboxTest],
        ['兼容性', verification.compatibility.status],
      ] as const)
    : []

  return (
    <div className="mt-5 space-y-4">
      <form onSubmit={generate} className="flex flex-col gap-3 sm:flex-row">
        <label className="min-w-0 flex-1 text-sm font-medium">
          目标 Profile
          <Input
            name="profile"
            defaultValue="web"
            required
            maxLength={120}
            pattern="[A-Za-z0-9._-]+"
            className="mt-2"
            aria-describedby="profile-help"
          />
        </label>
        <Button type="submit" className="mt-auto" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <PackageCheck />}
          {pending ? '正在生成…' : '生成安装计划'}
        </Button>
      </form>
      <p id="profile-help" className="text-xs text-muted-foreground">
        计划只做检查，不会直接修改你的 Harness。
      </p>

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-500/10 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {plan && (
        <Card className="overflow-hidden">
          <div className="border-b p-5">
            <div className="flex flex-wrap items-center gap-2">
              <ShieldCheck className="size-5 text-primary" />
              <h3 className="font-semibold">安装前审查</h3>
              <Badge variant="outline">Profile: {plan.target.profile}</Badge>
            </div>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">固定版本</dt>
                <dd className="mt-1 font-mono text-xs">
                  {plan.plugin.version}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">制品完整性</dt>
                <dd
                  className="mt-1 truncate font-mono text-xs"
                  title={plan.plugin.integrity}
                >
                  {plan.plugin.integrity}
                </dd>
              </div>
            </dl>
          </div>

          <div className="grid gap-5 border-b p-5 md:grid-cols-2">
            <div>
              <p className="text-sm font-medium">配置变化</p>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                {plan.changes.dependencies.map((item) => (
                  <li key={item}>
                    + 依赖：<code>{item}</code>
                  </li>
                ))}
                {plan.changes.bundles.map((item) => (
                  <li key={item}>
                    + Bundle：<code>{item}</code>
                  </li>
                ))}
                {plan.changes.capabilities.map((item) => (
                  <li key={item}>
                    + 能力：<code>{item}</code>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-sm font-medium">验证证据</p>
              <div className="mt-3 space-y-2">
                {checks.map(([label, state]) => (
                  <div key={label} className="flex items-center text-sm">
                    {state === 'passed' ? (
                      <CheckCircle2 className="mr-2 size-4 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="mr-2 size-4 text-amber-600" />
                    )}
                    <span>{label}</span>
                    <span className="ml-auto text-muted-foreground">
                      {stateLabel[state]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {plan.warnings.length > 0 && (
            <div className="border-b bg-amber-500/5 p-5">
              <p className="flex items-center gap-2 text-sm font-medium text-amber-800">
                <AlertTriangle className="size-4" /> 安装前警告
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-900/80">
                {plan.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-4 p-5">
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={approved}
                onChange={(event) => setApproved(event.target.checked)}
                className="mt-1 size-4"
              />
              <span>
                我已查看版本、制品完整性、配置变化、验证状态和风险提示。
              </span>
            </label>
            {approved ? (
              <div className="space-y-3">
                <CopyCommand command={plan.install.command} />
                <details className="text-sm text-muted-foreground">
                  <summary className="cursor-pointer font-medium text-foreground">
                    <RotateCcw className="mr-1 inline size-4" /> 查看回滚命令
                  </summary>
                  <div className="mt-3">
                    <CopyCommand command={plan.rollback.command} />
                  </div>
                </details>
              </div>
            ) : (
              <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                确认审查内容后才会显示安装和回滚命令。
              </p>
            )}
          </div>
        </Card>
      )}
    </div>
  )
}
