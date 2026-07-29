'use client'

/**
 * Error boundary del panel de club.
 *
 * Está a nivel `[slug]` (y no en `(panel)`) para poder leer el slug con
 * `useParams` y mandar al usuario al inicio de SU club, no a un inicio genérico.
 * Los `error.tsx` no reciben `params` por props, por eso el hook.
 */

import { useEffect } from 'react'
import { useParams } from 'next/navigation'
import { ErrorView } from '@/components/shared/error-view'
import { reportClientError } from '@/lib/observability/report-error'

export default function ClubPanelError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const params = useParams<{ slug: string }>()
  const slug = typeof params?.slug === 'string' ? params.slug : null

  useEffect(() => {
    reportClientError(error, {
      surface: 'admin-club',
      digest: error.digest,
      // El slug no es PII y es lo primero que se pregunta al debuggear.
      extra: { slug },
    })
  }, [error, slug])

  return (
    <ErrorView
      surface="admin"
      title="No pudimos cargar esta sección"
      description="Puede ser un problema momentáneo de conexión. Probá de nuevo; si sigue pasando, escribinos con el código de abajo."
      reset={reset}
      homeHref={slug ? `/club/${slug}` : '/club'}
      homeLabel="Ir al inicio del club"
      digest={error.digest}
    />
  )
}
