import type { Metadata, Viewport } from 'next'
import { BloxAppShell } from '@/components/blox-app/blox-app-shell'
import './blox-app.css'

export const metadata: Metadata = {
  title: 'Blox — Tu rutina',
  description: 'Seguí tu entrenamiento asignado por tu entrenador.',
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  themeColor: '#fafaf8',
  width: 'device-width',
  initialScale: 1,
}

/** App del cliente (alumno) en /blox/app — sin admin ni landing. */
export default function BloxAppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link
        rel="stylesheet"
        href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,600,700&display=swap"
      />
      <BloxAppShell>{children}</BloxAppShell>
    </>
  )
}
