import type { Metadata, Viewport } from 'next'
import { RoutineShareAccess } from '@/components/client-app/routine-share-access'
import { routinePreview, shareMetadata } from '@/lib/share/link-preview'
import { getRoutineShareInfo } from '@/lib/share/share-sources'

/**
 * La preview del link (WhatsApp, Telegram, iOS) tiene que decir que esto es una
 * rutina —o un plan, si dura más de una semana— y de quién viene.
 *
 * Antes era un título fijo: si el coach mandaba dos rutinas al mismo grupo —
 * la de los que juegan y la de los que no— las dos previews se veían idénticas
 * y el atleta abría cualquiera. El nombre es lo único que las diferencia.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>
}): Promise<Metadata> {
  const { token } = await params
  const preview = routinePreview(await getRoutineShareInfo(token))

  return shareMetadata({
    title: preview.title,
    description: preview.description,
    path: `/r/${token}`,
    image: `/og/rutina/${token}`,
  })
}

export const viewport: Viewport = {
  themeColor: '#FAFAFA',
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
