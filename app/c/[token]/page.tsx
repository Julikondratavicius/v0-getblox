import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react'
import { getClientAppData } from '@/lib/supabase/clientAppRepo'

function formatMmSs(min: number) {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m > 0 ? `${h}h ${m}min` : `${h}h`
}

function formatDate(iso: string) {
  const d = new Date(iso)
  return d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
}

function rpeLabel(rpe: number): { text: string; color: string } {
  if (rpe <= 4) return { text: 'Suave', color: '#2a6b4a' }
  if (rpe <= 7) return { text: 'Moderado', color: '#d4a024' }
  return { text: 'Intenso', color: '#e04a6b' }
}

export default async function ClientAppHomePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const data = await getClientAppData(token)
  if (!data) notFound()

  const { client, routine, recentSessions } = data
  const firstName = client.name.split(' ')[0]

  const totalExercises = routine
    ? routine.days.reduce(
        (n, d) => n + d.sections.reduce((m, s) => m + s.exercises.length, 0),
        0,
      )
    : 0

  return (
    <div className="px-4 pb-6 pt-7">
      {/* Saludo */}
      <header className="mb-6">
        <p className="text-sm text-[#8f8e8b]">Bienvenido/a de vuelta</p>
        <h1 className="mt-0.5 text-[24px] font-bold leading-tight text-[#302f2b]">
          Hola, {firstName} 👋
        </h1>
      </header>

      {/* Card rutina activa */}
      {routine ? (
        <section className="mb-6 overflow-hidden rounded-2xl border border-[#edece7] bg-white">
          {/* Header verde */}
          <div className="bg-[#2a6b4a] px-5 py-4">
            <p className="text-[12px] font-semibold uppercase tracking-widest text-[#a8d8bc]">
              Rutina activa
            </p>
            <h2 className="mt-1 text-[18px] font-bold text-white">{routine.name}</h2>
            <p className="mt-0.5 text-[13px] text-[#a8d8bc]">
              {routine.duration_weeks} semanas · {routine.days.length} días de entrenamiento
            </p>
          </div>

          {/* Días */}
          {routine.days.length > 0 && (
            <div className="divide-y divide-[#f3f4f2]">
              {routine.days.map((day, i) => {
                const exCount = day.sections.reduce((n, s) => n + s.exercises.length, 0)
                return (
                  <div key={day.id} className="flex items-center justify-between px-5 py-3.5">
                    <div>
                      <p className="text-[14px] font-semibold text-[#302f2b]">
                        {day.name || `Día ${i + 1}`}
                      </p>
                      <p className="text-[12px] text-[#8f8e8b]">{exCount} ejercicios</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* CTA */}
          <div className="px-5 py-4">
            <Link
              href={`/c/${token}/rutina`}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2a6b4a] text-[15px] font-bold text-white transition-colors hover:bg-[#235a3e]"
            >
              Ver rutina completa
              <ArrowRight className="size-5" aria-hidden />
            </Link>
          </div>
        </section>
      ) : (
        <section className="mb-6 rounded-2xl border border-[#edece7] bg-white px-5 py-8 text-center">
          <p className="text-[15px] font-semibold text-[#302f2b]">Sin rutina asignada</p>
          <p className="mt-1 text-[13px] text-[#8f8e8b]">
            Tu entrenador todavía no te asignó una rutina.
          </p>
        </section>
      )}

      {/* Historial reciente */}
      {recentSessions.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[15px] font-bold text-[#302f2b]">Últimas sesiones</h3>
            <Link
              href={`/c/${token}/historial`}
              className="text-[13px] font-semibold text-[#2a6b4a]"
            >
              Ver todas →
            </Link>
          </div>

          <ul className="space-y-2">
            {recentSessions.slice(0, 3).map((s) => {
              const rpe = s.rpe ? rpeLabel(s.rpe) : null
              return (
                <li
                  key={s.id}
                  className="flex items-center gap-3 rounded-xl border border-[#edece7] bg-white px-4 py-3"
                >
                  <CheckCircle2 className="size-5 shrink-0 text-[#2a6b4a]" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold capitalize text-[#302f2b]">
                      {formatDate(s.logged_at)}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2 text-[12px] text-[#8f8e8b]">
                      {s.duration_minutes != null && (
                        <span className="flex items-center gap-1">
                          <Clock className="size-3" />
                          {formatMmSs(s.duration_minutes)}
                        </span>
                      )}
                      {rpe && (
                        <span style={{ color: rpe.color }} className="font-semibold">
                          RPE {s.rpe} · {rpe.text}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {recentSessions.length === 0 && routine && (
        <section className="mt-2 rounded-2xl border border-dashed border-[#edece7] px-5 py-6 text-center">
          <p className="text-[14px] font-semibold text-[#302f2b]">
            Todavía no registraste sesiones
          </p>
          <p className="mt-1 text-[13px] text-[#8f8e8b]">
            Completá tu primer entrenamiento para ver tu progreso acá.
          </p>
        </section>
      )}
    </div>
  )
}
