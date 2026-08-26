import type { Metadata, Viewport } from 'next'
import { RoutineShareAccess } from '@/components/client-app/routine-share-access'
import { routinePreview, shareMetadata } from '@/lib/share/link-preview'
import { getRoutineShareInfo } from '@/lib/share/share-sources'
import { isShareVersion } from '@/lib/client-app-origin'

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
  searchParams,
}: {
  params: Promise<{ token: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}): Promise<Metadata> {
  const { token } = await params
  const preview = routinePreview(await getRoutineShareInfo(token))

  // `v` es el sello de la última edición que el coach copió junto con el link.
  // No lo usamos para leer nada: solo lo arrastramos hasta la imagen para que
  // WhatsApp, que cachea la placa por URL, no siga sirviendo la de la rutina
  // con el nombre viejo. Si viene cualquier otra cosa, se ignora.
  const raw = (await searchParams).v
  const version = isShareVersion(raw) ? raw : null
  const suffix = version ? `?v=${version}` : ''

  return shareMetadata({
    title: preview.title,
    description: preview.description,
    path: `/r/${token}${suffix}`,
    image: `/og/rutina/${token}${suffix}`,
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
