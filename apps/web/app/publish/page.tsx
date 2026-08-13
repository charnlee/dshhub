import { CheckCircle2, GitFork, PackagePlus } from 'lucide-react'
import Link from 'next/link'

import { PublishForm } from '@/components/publish-form'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { currentPublisher } from '@/lib/auth'

export const metadata = { title: '发布插件' }

export default async function PublishPage() {
  const publisher = await currentPublisher()
  return (
    <div className="mx-auto max-w-6xl px-5 py-16 lg:px-8">
      <div className="grid gap-12 lg:grid-cols-[1fr_420px]">
        <div>
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <PackagePlus className="size-5" />
          </div>
          <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl">
            带着证据发布。
          </h1>
          <p className="mt-5 text-lg leading-8 text-muted-foreground">
            提交 npm 包或 GitHub 仓库。DSH Hub 会验证
            Manifest、锁定不可变版本并创建审核队列。
          </p>
          <div className="mt-8 space-y-4">
            {[
              '将软件包所有权与源代码关联',
              '验证 dshhub Manifest 和 Bundle Patch 声明',
              '独立分析权限、来源和兼容性',
              '通过 integrity 或 commit SHA 固定发布制品',
            ].map((item) => (
              <div key={item} className="flex items-center gap-3 text-sm">
                <CheckCircle2 className="size-5 text-primary" />
                {item}
              </div>
            ))}
          </div>

          <Card className="mt-10 p-6">
            <p className="text-sm font-medium">最小软件包元数据</p>
            <pre className="mt-4 overflow-x-auto rounded-xl bg-muted p-4 text-xs leading-6">
              <code>{`{
  "dsh": {
    "bundle": { "patch": "./cordis.patch.yml" }
  },
  "dshhub": {
    "schemaVersion": 1,
    "displayName": "我的插件",
    "summary": "插件简介",
    "categories": ["开发工具"],
    "surfaces": ["host"],
    "capabilities": {
      "provides": ["tool:example"]
    },
    "compatibility": {
      "dsh": ">=0.1.0-rc.5",
      "node": ">=22.19.0"
    }
  }
}`}</code>
            </pre>
          </Card>
        </div>
        {publisher ? (
          <div>
            <p className="mb-3 text-sm text-muted-foreground">
              当前发布者：
              <strong className="text-foreground">{publisher.login}</strong>
            </p>
            <PublishForm />
          </div>
        ) : (
          <Card className="h-fit p-6">
            <h2 className="font-semibold">登录后提交插件</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              DSH Hub 使用 GitHub 身份关联发布者与公开源代码仓库。
            </p>
            <Button className="mt-5 w-full" asChild>
              <Link href="/api/auth/github/start">
                <GitFork /> 使用 GitHub 登录
              </Link>
            </Button>
            {process.env.NODE_ENV !== 'production' &&
              process.env.DEV_AUTH_LOGIN && (
                <form action="/api/auth/dev" method="post">
                  <Button
                    type="submit"
                    variant="outline"
                    className="mt-2 w-full"
                  >
                    本地开发登录
                  </Button>
                </form>
              )}
          </Card>
        )}
      </div>
    </div>
  )
}
