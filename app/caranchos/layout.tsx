import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: 'Miércoles 13/5 — Los Caranchos',
  description: 'Entrenamiento semanal Club Los Caranchos',
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  themeColor: '#0c1e14',
  width: 'device-width',
  initialScale: 1,
}

export default function CaranchosLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:wght@400;500;600&display=swap"
      />
      {children}
    </>
  )
}
