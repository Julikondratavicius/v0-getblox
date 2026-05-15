export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params

  const manifest = {
    name: 'BLOX — Mi Entrenamiento',
    short_name: 'BLOX',
    description: 'Tu entrenamiento personalizado, siempre a mano.',
    start_url: `/c/${token}`,
    scope: `/c/${token}/`,
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    background_color: '#0c1e14',
    theme_color: '#0c1e14',
    orientation: 'portrait-primary',
    lang: 'es-AR',
    categories: ['health', 'fitness', 'sports'],
    icons: [
      {
        src: '/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/favicon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Mi plan',
        url: `/c/${token}/rutina`,
        description: 'Ver mi rutina de entrenamiento',
      },
      {
        name: 'Entrenar ahora',
        url: `/c/${token}/sesion`,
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
