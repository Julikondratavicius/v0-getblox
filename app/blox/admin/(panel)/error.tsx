'use client'

/**
 * Error boundary del panel del coach.
 *
 * Vive dentro de `(panel)`, así que el sidebar y el topbar siguen montados:
 * el coach ve el error en el contenido pero no pierde la navegación.
 *
 * El href absoluto `/blox/admin/clientes` es la convención del resto del panel.
 * En coach.getblox.io el middleware lo redirige a `/clientes` — un salto de
 * más, pero consistente con cómo linkea todo lo demás.
 */

import { useEffect } from 'react'
import { ErrorView } from '@/components/shared/error-view'
import { reportClientError } from '@/lib/observability/report-error'

export default function AdminPanelError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    reportClientError(error, { surface: 'admin-coach', digest: error.digest })
  }, [error])

  return (
    <ErrorView
      surface="admin"
      title="No pudimos cargar esta sección"
      description="Puede ser un problema momentáneo de conexión. Probá de nuevo; si sigue pasando, escribinos con el código de abajo."
      reset={reset}
      homeHref="/blox/admin/clientes"
      homeLabel="Ir a Atletas"
      digest={error.digest}
    />
  )
}
