import type { Metadata, Viewport } from 'next'
import { RoutineShareAccess } from '@/components/client-app/routine-share-access'

export const metadata: Metadata = {
  title: 'BLOX — Tu rutina',
  description: 'Abrí tu rutina y empezá a entrenar.',
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  themeColor: '#FAFBF8',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  viewportFit: 'cover',
}

/**
 * Entrada pública a una rutina compartida por link (grupo de WhatsApp).
 * No lleva token de atleta: resuelve la identidad acá (login / registro por DNI)
 * y la rutina se auto-asigna. Ver components/client-app/routine-share-access.tsx.
 */
export default async function RoutineSharePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  return <RoutineShareAccess token={token} />
}
