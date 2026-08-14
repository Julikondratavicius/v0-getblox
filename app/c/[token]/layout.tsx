import type { Metadata, Viewport } from 'next'
import { ConditionalShell } from '@/components/client-app/conditional-shell'
import { AppThemeProvider } from '@/components/client-app/app-theme'
import { SwRegister } from '@/components/client-app/sw-register'
import { BloxSplash } from '@/components/shared/blox-splash'
import { ATHLETE_APP_PREVIEW, shareMetadata } from '@/lib/share/link-preview'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>
}): Promise<Metadata> {
  const { token } = await params
  // El coach manda este link uno a uno. El preview dice qué es, sin decir de
  // quién: el link se reenvía y no hay nada personal que mostrar en un grupo.
  const share = shareMetadata({
    title: ATHLETE_APP_PREVIEW.title,
    description: ATHLETE_APP_PREVIEW.description,
    path: `/c/${token}`,
    image: '/og/blox',
  })

  return {
    ...share,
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
    { media: '(prefers-color-scheme: light)', color: '#FAFAFA' },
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
      {/* Modo noche sin flash: aplica la clase `dark` antes del primer paint,
          según la preferencia guardada o el modo del sistema. */}
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(){try{
            if(localStorage.getItem('blox_app_theme')==='dark'){document.documentElement.classList.add('app-dark');}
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
      <BloxSplash surface="app" />
      <SwRegister />
      <AppThemeProvider>
        <ConditionalShell params={params}>{children}</ConditionalShell>
      </AppThemeProvider>
    </>
  )
}
