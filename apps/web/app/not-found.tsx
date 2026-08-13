import { PackageX } from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-5 text-center">
      <PackageX className="size-12 text-muted-foreground" />
      <h1 className="mt-5 text-3xl font-semibold">没有找到这个插件</h1>
      <p className="mt-3 text-muted-foreground">
        它可能已经迁移、撤回，或者从未发布过。
      </p>
      <Button className="mt-7" asChild>
        <Link href="/plugins">浏览插件</Link>
      </Button>
    </div>
  )
}
