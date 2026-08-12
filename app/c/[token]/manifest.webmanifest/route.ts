export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params
  // Usar la origin real de la request para que start_url sea absoluto.
  // URL absoluta evita que iOS < 16.4 o browsers con caching raro caigan
  // al manifest raíz (getblox.io/) y abran la landing en vez de la app del atleta.
  const origin = new URL(_req.url).origin

  const manifest = {
    name: 'BLOX — Mi Entrenamiento',
    short_name: 'BLOX',
    description: 'Tu entrenamiento personalizado, siempre a mano.',
    start_url: `${origin}/c/${token}`,
    scope: `${origin}/c/${token}`,
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],

    /**
     * Reusar la ventana que ya está abierta en vez de abrir una nueva.
     *
     * Sin esto, cada link que cae dentro del scope abre OTRA instancia: el
     * atleta termina con diez pestañas de la misma app, que es exactamente lo
     * que pasa cuando le comparten rutinas por WhatsApp varias veces.
     * `navigate-existing` enfoca la que ya está y la navega al destino.
     */
    launch_handler: { client_mode: ['navigate-existing', 'auto'] },

    /**
     * Apunta a su propio manifest para que `navigator.getInstalledRelatedApps()`
     * pueda responder "esta PWA ya está instalada en este dispositivo". Es lo
     * que habilita el botón "Abrir en la app" cuando el link se abrió en una
     * pestaña del navegador teniendo la app puesta.
     */
    related_applications: [
      { platform: 'webapp', url: `${origin}/c/${token}/manifest.webmanifest` },
    ],
    background_color: '#0c1e14',
    theme_color: '#0c1e14',
    orientation: 'portrait-primary',
    lang: 'es-AR',
    categories: ['health', 'fitness', 'sports'],
    icons: [
      {
        src: '/pwa-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512m.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Mi plan',
        url: `${origin}/c/${token}/rutina`,
        description: 'Ver mi rutina de entrenamiento',
      },
      {
        name: 'Entrenar ahora',
        url: `${origin}/c/${token}/sesion`,
        description: 'Iniciar una sesión de entrenamiento',
      },
    ],
  }

  return Response.json(manifest, {
    headers: {
      'Content-Type': 'application/manifest+json',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
