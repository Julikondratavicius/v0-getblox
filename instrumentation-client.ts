/**
 * Instrumentación del browser.
 *
 * Next ejecuta este archivo antes de hidratar. Igual que en el server: sin
 * NEXT_PUBLIC_SENTRY_DSN no se carga el SDK y el bundle no crece para el
 * usuario final.
 */

import {
  BASE_OPTIONS,
  CLIENT_DSN,
  SENTRY_ENABLED_CLIENT,
} from './lib/observability/sentry-options'

if (SENTRY_ENABLED_CLIENT) {
  void import('@sentry/nextjs').then((Sentry) => {
    Sentry.init({
      dsn: CLIENT_DSN,
      ...BASE_OPTIONS,
      // Sin Session Replay por ahora: la app del atleta muestra datos de salud
      // y grabar la pantalla sería capturar información sensible sin consentimiento.
      integrations: [],
    })
  })
}

/**
 * Reporta las navegaciones para que las trazas tengan nombre de ruta.
 * Es no-op si Sentry no está inicializado.
 */
export function onRouterTransitionStart(href: string, navigationType: string): void {
  if (!SENTRY_ENABLED_CLIENT) return

  void import('@sentry/nextjs').then((Sentry) => {
    Sentry.captureRouterTransitionStart?.(href, navigationType)
  })
}
