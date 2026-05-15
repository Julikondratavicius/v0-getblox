import { redirect } from 'next/navigation'

/**
 * /blox/admin/rutinas/[id] → redirige al editor de la rutina.
 * Varios componentes usan esta URL como "detalle", pero el editor
 * es la única vista de detalle disponible por ahora.
 */
export default async function RutinaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  redirect(`/blox/admin/rutinas/${id}/editar`)
}
