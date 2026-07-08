import { AssignRoutineView } from '@/components/blox-admin/assign-routine-view'

/**
 * /club/[slug]/rutinas/[id]/asignar
 *
 * Ruta equivalente a /blox/admin/rutinas/[id]/asignar para el panel de club.
 * En club.getblox.io, middleware reescribe /:slug/... hacia /club/:slug/...
 * por lo que esta pagina cubre URLs como /clubloscaranchos/rutinas/:id/asignar.
 */
export default async function ClubAsignarRutinaPage({
  params,
}: {
  params: Promise<{ slug: string; id: string }>
}) {
  const { slug, id } = await params
  return <AssignRoutineView routineId={id} basePath={`/club/${slug}/rutinas`} />
}
