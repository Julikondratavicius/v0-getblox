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
    background_color: '#0c1e14',
    theme_color: '#0c1e14',
    orientation: 'portrait-primary',
    lang: 'es-AR',
    categories: ['health', 'fitness', 'sports'],
    icons: [
      {
        src: '/pwa-icon?size=192&v=2',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-icon?size=512&v=2',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-icon?size=512&maskable=1&v=2',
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
