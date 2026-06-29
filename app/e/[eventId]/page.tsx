import { EventAccessClient } from '@/components/club/event-access-client'

export const metadata = {
  title: 'BLOX — Responder convocatoria',
  robots: { index: false, follow: false },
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
