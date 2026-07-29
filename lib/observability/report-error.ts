/**
 * Punto único de reporte de errores del cliente.
 *
 * Todos los `error.tsx` llaman acá. La gracia es que el día que se enchufa
 * Sentry (o lo que sea) se cambia UNA función y no cinco boundaries.
 *
 * Ojo con el nombre: `reportError` ya existe como global del browser
 * (`window.reportError`), así que este se llama distinto a propósito.
 */

import { SENTRY_ENABLED_CLIENT } from './sentry-options'

export interface ErrorContext {
  /** Dónde ocurrió: 'admin' | 'club' | 'app-atleta' | 'root' … */
  surface?: string
  /** `error.digest` de Next — el id que correlaciona con los logs del server. */
  digest?: string
  /** Cualquier dato extra que ayude a reproducirlo. Nunca PII. */
  extra?: Record<string, unknown>
}

export function reportClientError(error: unknown, context: ErrorContext = {}): void {
  const { surface = 'desconocida', digest, extra } = context

  // Log estructurado. En Vercel esto queda buscable por `surface` y `digest`.
  console.error('[blox:error]', {
    surface,
    digest,
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
    ...extra,
  })

  // Sentry se engancha acá. Import dinámico y dentro de try/catch a propósito:
  // si el SDK falla al cargar, la pantalla de error tiene que seguir andando.
  // Un boundary que explota reportando un error es el peor de los mundos.
  void sendToSentry(error, { surface, digest, extra })
}

async function sendToSentry(error: unknown, context: ErrorContext): Promise<void> {
  // Sin DSN ni cargamos el SDK: son ~100 KB que el atleta no tiene por qué bajar.
  if (!SENTRY_ENABLED_CLIENT) return

  try {
    const Sentry = await import('@sentry/nextjs').catch(() => null)
    if (!Sentry?.captureException) return

    Sentry.captureException(error, {
      tags: { surface: context.surface ?? 'desconocida' },
      extra: { digest: context.digest, ...context.extra },
    })
  } catch {
    // Silencio deliberado: reportar el error nunca puede romper la UI.
  }
}
