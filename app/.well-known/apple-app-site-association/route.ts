/**
 * Archivo AASA para Universal Links en iOS.
 * Permite que https://getblox.io/c/* abra la app Blox directamente.
 *
 * IMPORTANTE: reemplazar TEAMID por el Apple Developer Team ID real.
 * Se encuentra en: https://developer.apple.com/account → Membership → Team ID
 */
export function GET() {
  const aasa = {
    applinks: {
      apps: [],
      details: [
        {
          appID: 'TEAMID.io.getblox.alumno',
          paths: ['/c/*'],
        },
      ],
    },
  }

  return new Response(JSON.stringify(aasa), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
