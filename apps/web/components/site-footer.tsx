import Link from 'next/link'

export function SiteFooter() {
  return (
    <footer className="border-t bg-card/40">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center lg:px-8">
        <p>DSH Hub · DeepSeek Harness 可信能力中心</p>
        <nav className="flex gap-5 sm:ml-auto">
          <Link href="/docs" className="hover:text-foreground">
            文档
          </Link>
          <Link href="/plugins" className="hover:text-foreground">
            插件
          </Link>
          <Link href="/publish" className="hover:text-foreground">
            发布
          </Link>
        </nav>
      </div>
    </footer>
  )
}
