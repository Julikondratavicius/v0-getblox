/**
 * 404 global.
 *
 * Server component: no necesita estado. Sin "Reintentar" — reintentar un 404
 * da el mismo 404. La única acción útil es volver al inicio.
 */

import type { Metadata } from 'next'
import { ErrorView } from '@/components/shared/error-view'

export const metadata: Metadata = {
  title: 'Página no encontrada',
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return (
    <ErrorView
      surface="marca"
      title="Esta página no existe"
      description="El link puede estar viejo o mal copiado. Volvé al inicio y buscá desde ahí."
      homeHref="/"
    />
  )
}
