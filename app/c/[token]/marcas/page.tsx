import { PlayerMarksClient } from '@/components/client-app/player-marks-client'

/**
 * Marcas del plantel — PRs validados + leaderboard del club.
 * Toda la auth/datos se resuelve client-side (Supabase Auth en el browser).
 */
export default async function MarcasPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  return <PlayerMarksClient token={token} />
}
