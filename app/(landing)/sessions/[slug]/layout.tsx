import type { ReactNode } from 'react'
import type { Viewport } from 'next'

// Chrome oscuro del navegador móvil, igual que el lienzo de la Session.
export const viewport: Viewport = {
  themeColor: '#0C0E0B',
  width: 'device-width',
  initialScale: 1,
}

export default function SessionLayout({ children }: { children: ReactNode }) {
  return <div className="blox-session relative min-h-screen overflow-x-hidden">{children}</div>
}
