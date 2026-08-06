import { AthleteTimeline } from '@/components/blox-admin/athlete-timeline'

export const metadata = { title: 'Ficha del atleta · Blox' }

export default async function AthleteTimelinePage({
  params,
}: {
  params: Promise<{ playerId: string }>
}) {
  const { playerId } = await params
  return <AthleteTimeline playerId={playerId} />
}
