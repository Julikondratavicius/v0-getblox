import type { ReactNode } from 'react'
import type { Viewport } from 'next'

export const viewport: Viewport = {
  themeColor: '#0C0E0B',
  width: 'device-width',
  initialScale: 1,
}

export default function SessionRecoveryLayout({ children }: { children: ReactNode }) {
  return <div className="blox-session relative min-h-screen overflow-x-hidden">{children}</div>
}
