'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

export function AnalyticsTracker() {
  const pathname = usePathname()

  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return
    void fetch('/api/analytics/page-view', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ path: pathname, referrer: document.referrer }),
      credentials: 'same-origin',
      keepalive: true,
    }).catch(() => undefined)
  }, [pathname])

  return null
}
