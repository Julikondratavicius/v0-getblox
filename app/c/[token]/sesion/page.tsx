import { notFound } from 'next/navigation'
import { getClientAppData } from '@/lib/supabase/clientAppRepo'
import { ClientSessionView } from '@/components/client-app/client-session-view'

export default async function ClientSesionPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const data = await getClientAppData(token)
  if (!data) notFound()

  const { client, routine } = data

  if (!routine || routine.days.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <p className="text-[16px] font-semibold text-[#302f2b]">Sin rutina asignada</p>
        <p className="mt-2 text-[13px] text-[#8f8e8b]">
          Tu entrenador todavía no te asignó una rutina.
        </p>
      </div>
    )
  }

  return (
    <ClientSessionView
      clientId={client.id}
      clientToken={token}
      routineId={routine.id}
      days={routine.days}
    />
  )
}
