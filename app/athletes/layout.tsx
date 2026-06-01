import type { Metadata, Viewport } from 'next'
import './athletes.css'

export const metadata: Metadata = {
  title: {
    default: 'Blox Athletes — Tu identidad deportiva',
    template: '%s | Blox Athletes',
  },
  description: 'Todo lo que construís como atleta, en un solo lugar.',
}

export const viewport: Viewport = {
  themeColor: '#0C0E0B',
  width: 'device-width',
  initialScale: 1,
}

export default function AthletesLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="ath" style={{ minHeight: '100vh' }}>
      {children}
    </div>
  )
}
