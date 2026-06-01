import type { Metadata, Viewport } from 'next'
import { Outfit } from 'next/font/google'
import './athletes.css'

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-outfit',
  display: 'swap',
})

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
    <div
      className={`${outfit.variable} min-h-screen`}
      style={{
        fontFamily: 'var(--font-outfit), ui-sans-serif, sans-serif',
        background: 'var(--color-ath-bg)',
        color: 'var(--color-ath-text)',
      }}
    >
      {children}
    </div>
  )
}
