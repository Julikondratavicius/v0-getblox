import type { ReactNode } from 'react'
import type { Viewport } from 'next'

export const viewport: Viewport = {
  themeColor: '#F4FEF7',
  colorScheme: 'light',
  width: 'device-width',
  initialScale: 1,
}

export default function SessionRecoveryCheckInLayout({ children }: { children: ReactNode }) {
  return children
}
