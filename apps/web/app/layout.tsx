import type { Metadata } from 'next'

import { AnalyticsTracker } from '@/components/analytics-tracker'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'DSH Hub — DeepSeek Harness 可信能力中心',
    template: '%s · DSH Hub',
  },
  description: '搜索、检查并安全安装扩展 DeepSeek Harness 的插件。',
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body className="font-sans antialiased">
        <AnalyticsTracker />
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
      </body>
    </html>
  )
}
