'use client'

/**
 * Error boundary de la app del atleta.
 *
 * Usa la superficie `app` (tokens --app-*), así que respeta el modo noche sin
 * hacer nada: la clase `.app-dark` la aplica el layout antes del primer paint.
 *
 * Acá el tono del copy es distinto al del panel: el que lee es un atleta a
 * mitad de un entrenamiento, no alguien que va a debuggear.
 */

import { useEffect } from 'react'
import { useParams } from 'next/navigation'
import { ErrorView } from '@/components/shared/error-view'
import { reportClientError } from '@/lib/observability/report-error'

export default function ClientAppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const params = useParams<{ token: string }>()
  const token = typeof params?.token === 'string' ? params.token : null

  useEffect(() => {
    // El token es una credencial de acceso: NO se loguea. Solo si existe.
    reportClientError(error, {
      surface: 'app-atleta',
      digest: error.digest,
      extra: { hasToken: token !== null },
    })
  }, [error, token])

  return (
    <ErrorView
      surface="app"
      title="No pudimos cargar esto"
      description="Puede ser la conexión. Probá de nuevo — tu entrenamiento no se pierde."
      reset={reset}
      homeHref={token ? `/c/${token}` : undefined}
      homeLabel="Ir a mi inicio"
      digest={error.digest}
    />
  )
}
