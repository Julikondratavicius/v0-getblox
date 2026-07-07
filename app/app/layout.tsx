import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: 'BLOX — Tu entrenamiento',
  description: 'Gestioná tu entrenamiento con BLOX.',
  robots: { index: false, follow: false },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'BLOX',
  },
}

export const viewport: Viewport = {
  themeColor: '#0c1e14',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
    </>
  )
}
