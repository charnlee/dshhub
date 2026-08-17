import { Braces, PackageCheck, Search, ShieldCheck } from 'lucide-react'

import { Card } from '@/components/ui/card'

export const metadata = { title: '文档' }

const steps = [
  {
    icon: Search,
    title: '发现',
    text: '按能力、使用场景、提供者或包名搜索插件。',
  },
  {
    icon: ShieldCheck,
    title: '检查',
    text: '审查权限、来源证明、兼容性和沙箱验证结果。',
  },
  {
    icon: PackageCheck,
    title: '安装',
    text: '将结构化安装计划应用到选定的 Harness Profile。',
  },
]

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 py-16 lg:px-8">
      <p className="text-sm font-medium text-primary">文档</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">
        人和 Agent 都能理解的能力注册中心。
      </h1>
      <p className="mt-5 max-w-3xl text-lg leading-8 text-muted-foreground">
        DSH Hub
        将人的意图解析为带版本的插件能力，并返回验证证据和可审查的安装计划。
      </p>
      <div className="mt-12 grid gap-4 sm:grid-cols-3">
        {steps.map((step) => (
          <Card key={step.title} className="p-5">
            <step.icon className="size-5 text-primary" />
            <h2 className="mt-4 font-semibold">{step.title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {step.text}
            </p>
          </Card>
        ))}
      </div>
      <section className="mt-16">
        <div className="flex items-center gap-2">
          <Braces className="size-5 text-primary" />
          <h2 className="text-2xl font-semibold">搜索与安装</h2>
        </div>
        <pre className="mt-5 overflow-x-auto rounded-2xl border bg-neutral-950 p-6 text-sm leading-7 text-neutral-300">
          <code>{`curl 'https://api.dshhub.cn/v1/plugins?q=dsh-tui'
curl -X POST 'https://api.dshhub.cn/v1/plugins/deepseek-harness-tui--dsh-tui/install-plan' \\
  -H 'content-type: application/json' -d '{"profile":"coding"}'

# 确认安装计划后，使用 DeepSeek Harness 安装器
npx @deepseek-ai/dsh plugin --profile coding add @deepseek-harness-tui/dsh-tui@0.7.3`}</code>
        </pre>
      </section>
    </div>
  )
}
