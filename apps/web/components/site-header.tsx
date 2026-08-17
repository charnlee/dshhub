import {
  ChartNoAxesCombined,
  GitFork,
  LogIn,
  LogOut,
  PackagePlus,
  Search,
  ShieldCheck,
  UserCircle,
} from 'lucide-react'
import Link from 'next/link'

import { Button } from '@/components/ui/button'
import { currentPublisher } from '@/lib/auth'

export async function SiteHeader() {
  const publisher = await currentPublisher()
  return (
    <header className="sticky top-0 z-50 border-b bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-5 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-semibold tracking-tight"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground shadow-sm">
            D
          </span>
          <span>DSH Hub</span>
          <span className="hidden rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-widest text-muted-foreground sm:inline-flex">
            预览版
          </span>
        </Link>

        <nav className="hidden items-center gap-5 text-sm text-muted-foreground md:flex">
          <Link href="/plugins" className="transition hover:text-foreground">
            浏览
          </Link>
          <Link href="/#trust" className="transition hover:text-foreground">
            信任中心
          </Link>
          <Link href="/docs" className="transition hover:text-foreground">
            文档
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/plugins" aria-label="搜索插件">
              <Search />
            </Link>
          </Button>
          <Button variant="ghost" size="icon" asChild>
            <a
              href="https://github.com/charnlee/dshhub"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub 源代码"
            >
              <GitFork />
            </a>
          </Button>
          <Button size="sm" className="hidden sm:inline-flex" asChild>
            <Link href="/publish">
              <PackagePlus />
              发布插件
            </Link>
          </Button>
          {publisher?.role === 'admin' && (
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin">
                <ChartNoAxesCombined /> 后台
              </Link>
            </Button>
          )}
          {publisher?.role === 'moderator' && (
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/reviews">
                <ShieldCheck /> 审核
              </Link>
            </Button>
          )}
          {publisher ? (
            <form
              action="/api/auth/logout"
              method="post"
              className="hidden items-center gap-1 sm:flex"
            >
              <span className="ml-1 flex items-center gap-1.5 px-2 text-xs text-muted-foreground">
                <UserCircle className="size-4" /> {publisher.login}
              </span>
              <Button
                type="submit"
                variant="ghost"
                size="icon"
                aria-label="退出登录"
              >
                <LogOut />
              </Button>
            </form>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              className="hidden sm:inline-flex"
              asChild
            >
              <Link href="/api/auth/github/start">
                <LogIn /> 登录
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  )
}
