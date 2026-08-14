import type { Metadata } from 'next'
import { EventAccessClient } from '@/components/club/event-access-client'
import { eventPreview, shareMetadata } from '@/lib/share/link-preview'
import { getEventShareInfo } from '@/lib/share/share-sources'

/**
 * El link del evento se pega en el grupo del plantel. Sin preview, ahí abajo
 * de treinta mensajes queda una URL muda que nadie abre: el preview dice si es
 * una convocatoria a un partido o un entrenamiento, cuándo y dónde.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ eventId: string }>
}): Promise<Metadata> {
  const { eventId } = await params
  const preview = eventPreview(await getEventShareInfo(eventId))

  return shareMetadata({
    title: preview.title,
    description: preview.description,
    path: `/e/${eventId}`,
    image: `/og/evento/${eventId}`,
  })
}

/**
 * Entrada genérica a un evento desde el link compartido en WhatsApp.
 * No lleva token (el mensaje va a un grupo): resuelve la identidad del jugador
 * acá. Ver components/club/event-access-client.tsx.
 */
export default async function EventAccessPage({
  params,
}: {
  params: Promise<{ eventId: string }>
}) {
  const { eventId } = await params
  return <EventAccessClient eventId={eventId} />
}
