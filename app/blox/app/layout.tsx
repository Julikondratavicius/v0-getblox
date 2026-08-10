import type { Metadata, Viewport } from 'next'
import { BloxAppShell } from '@/components/blox-app/blox-app-shell'
import './blox-app.css'

export const metadata: Metadata = {
  title: 'Blox — Tu rutina',
  description: 'Seguí tu entrenamiento asignado por tu entrenador.',
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  themeColor: '#FAFAFA',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

/** App del cliente (alumno) en /blox/app — sin admin ni landing. */
export default function BloxAppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <BloxAppShell>{children}</BloxAppShell>
    </>
  )
}
