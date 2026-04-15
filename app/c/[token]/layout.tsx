import type { Metadata, Viewport } from 'next'
import { ConditionalShell } from '@/components/client-app/conditional-shell'

export const metadata: Metadata = {
  title: 'Mi entrenamiento — Blox',
  description: 'Tu rutina personalizada.',
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  themeColor: '#fafaf8',
  width: 'device-width',
  initialScale: 1,
}

export default function ClientAppLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ token: string }>
}) {
  return (
    <>
      <link
        rel="stylesheet"
        href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,600,700&display=swap"
      />
      <ConditionalShell params={params}>{children}</ConditionalShell>
    </>
  )
}
