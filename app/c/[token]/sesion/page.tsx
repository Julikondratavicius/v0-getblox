import { notFound } from 'next/navigation'
import { getClientAppData, getClientEventRoutineData } from '@/lib/supabase/clientAppRepo'
import { ClientSessionView } from '@/components/client-app/client-session-view'

export default async function ClientSesionPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>
  searchParams: Promise<{ dia?: string; evento?: string }>
}) {
  const { token } = await params
  const { dia, evento } = await searchParams
  const data = evento
    ? await getClientEventRoutineData(token, evento)
    : await getClientAppData(token)
  if (!data) notFound()

  const { client, routine } = data

  if (!routine || routine.days.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <p className="text-[16px] font-semibold text-(color:--app-text)">Sin rutina asignada</p>
        <p className="mt-2 text-[13px] text-(color:--app-text-muted)">
          Tu entrenador todavía no te asignó una rutina.
        </p>
      </div>
    )
  }

  // Si viene ?dia=N saltamos directo a ese día (0-based), si no va al selector
  const initialDayIndex =
    dia !== undefined ? Math.min(Math.max(0, parseInt(dia, 10) || 0), routine.days.length - 1) : undefined

  return (
    <ClientSessionView
      clientId={client.id}
      clientToken={token}
      routineId={routine.id}
      strengthData={client.strength_data}
      days={routine.days}
      currentWeekIndex={routine.currentWeekIndex}
      totalWeeks={routine.totalWeeks}
      initialDayIndex={initialDayIndex}
    />
  )
}
