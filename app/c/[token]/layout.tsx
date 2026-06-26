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
    icons: {
      apple: [{ url: '/pwa-icon?size=180&v=3', sizes: '180x180', type: 'image/png' }],
    },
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
      {/* Captura beforeinstallprompt apenas carga la página (dispara antes de que
          monte el banner, que está detrás de la carga async del perfil). */}
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(){
            window.addEventListener('beforeinstallprompt', function(e){
              e.preventDefault();
              window.__bloxInstallPrompt = e;
              window.dispatchEvent(new Event('blox:installable'));
            });
            window.addEventListener('appinstalled', function(){ window.__bloxInstallPrompt = null; });
          })();`,
        }}
      />
      <SwRegister />
      <ConditionalShell params={params}>{children}</ConditionalShell>
    </>
  )
}
