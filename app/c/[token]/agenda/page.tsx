import { PlayerAgendaClient } from '@/components/client-app/player-agenda-client'

/**
 * Agenda del jugador — calendario completo de su plantel.
 * Genérico para cualquier club; los eventos se resuelven por el token del atleta.
 */
export default async function PlayerAgendaPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  return <PlayerAgendaClient token={token} />
}
