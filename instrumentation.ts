/**
 * Instrumentación del servidor (Node + Edge).
 *
 * Next llama a `register()` una vez, antes que cualquier otro código del
 * server. Es el único lugar donde Sentry puede instrumentar automáticamente
 * fetch, Supabase y los route handlers.
 *
 * Si no hay SENTRY_DSN no se inicializa nada y la app corre exactamente igual
 * que antes. Ese es el punto: esto se puede mergear sin cuenta de Sentry.
 */

import type { Instrumentation } from 'next'

export async function register(): Promise<void> {
  const { SENTRY_ENABLED_SERVER, SERVER_DSN, BASE_OPTIONS } = await import(
    './lib/observability/sentry-options'
  )

  if (!SENTRY_ENABLED_SERVER) return

  // Import dinámico: sin DSN el SDK ni siquiera se carga.
  const Sentry = await import('@sentry/nextjs')

  // Node y Edge comparten opciones; el SDK detecta el runtime solo.
  if (process.env.NEXT_RUNTIME === 'nodejs' || process.env.NEXT_RUNTIME === 'edge') {
    Sentry.init({ dsn: SERVER_DSN, ...BASE_OPTIONS })
  }
}

/**
 * Captura errores no manejados de Server Components, route handlers y server
 * actions. Sin esto, un error en un Server Component nunca llega a Sentry:
 * el boundary del cliente sólo ve un digest opaco.
 *
 * El `digest` que Next le muestra al usuario en la pantalla de error es el
 * mismo que queda acá — así se cruza el reporte del coach con el evento real.
 */
export const onRequestError: Instrumentation.onRequestError = async (...args) => {
  const { SENTRY_ENABLED_SERVER } = await import('./lib/observability/sentry-options')
  if (!SENTRY_ENABLED_SERVER) return

  try {
    const Sentry = await import('@sentry/nextjs')
    Sentry.captureRequestError(...args)
  } catch {
    // Reportar nunca puede tumbar el request.
  }
}
