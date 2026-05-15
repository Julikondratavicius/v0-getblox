import type { Metadata, Viewport } from 'next'
import { ConditionalShell } from '@/components/client-app/conditional-shell'
import { SwRegister } from '@/components/client-app/sw-register'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>
}): Promise<Metadata> {
  const { token } = await params
  return {
    title: 'BLOX — Mi Entrenamiento',
    description: 'Tu rutina personalizada y seguimiento de progreso.',
    robots: { index: false, follow: false },
    manifest: `/c/${token}/manifest.webmanifest`,
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black-translucent',
      title: 'BLOX',
    },
    other: {
      'mobile-web-app-capable': 'yes',
    },
  }
}

export const viewport: Viewport = {
  themeColor: '#0c1e14',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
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
        href="https://api.fontshare.com/v2/css?f[]=satoshi@400,500,600,700,800,900&display=swap"
      />
      <SwRegister />
      <ConditionalShell params={params}>{children}</ConditionalShell>
    </>
  )
}
