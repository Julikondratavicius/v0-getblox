import type { Metadata, Viewport } from 'next'
import { ConditionalShell } from '@/components/client-app/conditional-shell'
import { AppThemeProvider } from '@/components/client-app/app-theme'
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
      apple: [{ url: '/pwa-512.png', sizes: '512x512', type: 'image/png' }],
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
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafaf8' },
    { media: '(prefers-color-scheme: dark)', color: '#0b1310' },
  ],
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
      {/* Modo noche sin flash: aplica la clase `dark` antes del primer paint,
          según la preferencia guardada o el modo del sistema. */}
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(){try{
            var t=localStorage.getItem('blox_app_theme');
            if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}
            if(t==='dark'){document.documentElement.classList.add('dark');}
          }catch(e){}})();`,
        }}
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
      <AppThemeProvider>
        <ConditionalShell params={params}>{children}</ConditionalShell>
      </AppThemeProvider>
    </>
  )
}
