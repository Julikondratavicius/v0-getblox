/**
 * Opciones compartidas de Sentry (server, edge y browser).
 *
 * DISEÑO CLAVE: sin DSN, Sentry no se inicializa y todo el SDK queda no-op.
 * Eso hace que este cambio sea seguro de mergear HOY, antes de que exista la
 * cuenta de Sentry: en local y en CI simplemente no hace nada.
 *
 * Para activarlo alcanza con cargar las env vars en Vercel. No hay que tocar
 * código de nuevo.
 */

/** DSN del server/edge. Privado. */
export const SERVER_DSN = process.env.SENTRY_DSN ?? ''

/**
 * DSN del browser. Tiene que ser NEXT_PUBLIC_* para llegar al cliente.
 * Un DSN no es un secreto (va embebido en el bundle de cualquier app), pero
 * sí conviene tenerlo separado del de server para poder revocarlos aparte.
 */
export const CLIENT_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN ?? ''

export const SENTRY_ENABLED_SERVER = SERVER_DSN.length > 0
export const SENTRY_ENABLED_CLIENT = CLIENT_DSN.length > 0

/**
 * Muestreo de performance. Arranca apagado (0) a propósito: primero queremos
 * errores, que son gratis en volumen. Las trazas se prenden cuando haya
 * necesidad real de perfilar, subiendo SENTRY_TRACES_SAMPLE_RATE.
 */
const rawTraces = Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? '0')
export const TRACES_SAMPLE_RATE =
  Number.isFinite(rawTraces) && rawTraces >= 0 && rawTraces <= 1 ? rawTraces : 0

/** `production` en Vercel prod, `preview` en las branches, `development` en local. */
export const ENVIRONMENT =
  process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? 'development'

/** Commit SHA — permite ver en qué deploy apareció cada error. */
export const RELEASE = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ?? process.env.VERCEL_GIT_COMMIT_SHA

/**
 * Ruido que no queremos ver: extensiones del browser, errores de red del celu
 * y abortos de navegación. Si esto no se filtra, el 80% de los eventos son
 * basura y se deja de mirar el dashboard — que es la forma más común de que
 * un Sentry termine siendo inútil.
 */
export const IGNORE_ERRORS = [
  'ResizeObserver loop limit exceeded',
  'ResizeObserver loop completed with undelivered notifications',
  'Non-Error promise rejection captured',
  'AbortError',
  'NetworkError when attempting to fetch resource',
  'Failed to fetch',
  'Load failed',
  /^chrome-extension:\/\//,
  /^moz-extension:\/\//,
]

export const BASE_OPTIONS = {
  environment: ENVIRONMENT,
  release: RELEASE,
  tracesSampleRate: TRACES_SAMPLE_RATE,
  ignoreErrors: IGNORE_ERRORS,
  /** Nunca mandar cookies/headers de usuario. BLOX maneja datos de salud. */
  sendDefaultPii: false,
} as const
