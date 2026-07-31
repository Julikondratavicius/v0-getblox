import { ConvocatoriaJornada } from '@/components/club/convocatoria-jornada'

export const metadata = { title: 'Convocatoria · Blox Club' }

/**
 * Armado de la convocatoria de una jornada. Se entra por cualquier evento del
 * partido: la pantalla resuelve el resto de las categorías por match_group_id.
 */
export default async function ConvocatoriaPage({
  params,
}: {
  params: Promise<{ slug: string; eventId: string }>
}) {
  const { slug, eventId } = await params
  return <ConvocatoriaJornada slug={slug} eventId={eventId} />
}
