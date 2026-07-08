import { AssignRoutineView } from '@/components/blox-admin/assign-routine-view'

/**
 * /blox/admin/rutinas/[id]/asignar — vista dedicada de asignación.
 * Reemplaza el drawer angosto: pantalla completa con más espacio para
 * elegir atletas a escala. La carga (rutina + clientes) ocurre en la vista
 * vía useCoach, consistente con el editor.
 */
export default async function AsignarRutinaPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <AssignRoutineView routineId={id} basePath="/blox/admin/rutinas" />
}
