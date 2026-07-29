'use client'

/**
 * Error boundary de raíz.
 *
 * Cubre cualquier ruta que no tenga un `error.tsx` más específico.
 * Reemplaza la pantalla por defecto de Next ("Application error: a server-side
 * exception has occurred"), que está en inglés, sin marca y sin salida.
 */

import { useEffect } from 'react'
import { ErrorView } from '@/components/shared/error-view'
import { reportClientError } from '@/lib/observability/report-error'

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    reportClientError(error, { surface: 'root', digest: error.digest })
  }, [error])

  return (
    <ErrorView
      surface="marca"
      reset={reset}
      homeHref="/"
      digest={error.digest}
    />
  )
}
