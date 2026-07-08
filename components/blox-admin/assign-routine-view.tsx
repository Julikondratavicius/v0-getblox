'use client'

/**
 * AssignRoutineView — vista dedicada de asignación de una rutina a atletas.
 *
 * Reemplaza el drawer angosto (max-w-md) por una pantalla completa con espacio
 * para trabajar a escala. Desacoplada del guardado: asigna vía
 * syncRoutineAssignments (solo toca routine_assignments, nunca la estructura).
 *
 * Core: sin gating, igual para todos los admines y planes.
 * F1: búsqueda + lista + settings + asignar. F2 sumará filtros ricos
 * (sin rutina / con esta / grupo), seleccionar-todos y aviso de conflicto.
 */

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  IconArrowLeft as ArrowLeft,
  IconSearch as Search,
  IconX as X,
  IconBook as BookOpen,
  IconLoader2 as Loader2,
  IconUsers as Users,
} from '@tabler/icons-react'
import { toast } from 'sonner'
import { useCoach } from '@/components/blox-admin/coach-context'
import { listClientsByTrainer, listClientsByClub } from '@/lib/supabase/clientsRepo'
import { syncRoutineAssignments } from '@/lib/supabase/routinesRepo'

type Athlete = { id: string; name: string; currentRoutineName: string | null; avatarUrl?: string }

function initials(name: string): string {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
}

function todayKey(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function AssignRoutineView({ routineId, basePath }: { routineId: string; basePath: string }) {
  const router = useRouter()
  const { trainerId, supabase } = useCoach()

  const [loading, setLoading] = React.useState(true)
  const [routineName, setRoutineName] = React.useState('')
  const [athletes, setAthletes] = React.useState<Athlete[]>([])
  const [selected, setSelected] = React.useState<Set<string>>(new Set())
  const [durationWeeks, setDurationWeeks] = React.useState(4)
  const [startDate, setStartDate] = React.useState(todayKey())
  const [query, setQuery] = React.useState('')
  const [assigning, setAssigning] = React.useState(false)

  // Carga: meta de la rutina + asignaciones vigentes + roster.
  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [routineRes, assignRes] = await Promise.all([
          supabase.from('routines').select('name, duration_weeks, start_date, club_id').eq('id', routineId).maybeSingle(),
          supabase.from('routine_assignments').select('client_id').eq('routine_id', routineId).is('unassigned_at', null),
        ])
        if (cancelled) return
        const routine = routineRes.data as { name?: string; duration_weeks?: number; start_date?: string; club_id?: string | null } | null
        if (!routine) { toast.error('No se encontró la rutina'); router.push(basePath); return }

        setRoutineName(routine.name ?? 'Rutina')
        if (routine.duration_weeks && routine.duration_weeks > 0) setDurationWeeks(routine.duration_weeks)
        if (routine.start_date) setStartDate(routine.start_date.slice(0, 10))

        const assigned = (assignRes.data ?? []) as { client_id: string }[]
        setSelected(new Set(assigned.map((a) => a.client_id)))

        const rows = routine.club_id
          ? await listClientsByClub(supabase, routine.club_id)
          : await listClientsByTrainer(supabase, trainerId)
        if (cancelled) return
        setAthletes(rows.map((r) => ({
          id: r.id,
          name: r.name,
          currentRoutineName: r.current_routine_name ?? null,
          avatarUrl: r.avatar_url ?? undefined,
        })))
      } catch {
        if (!cancelled) toast.error('No se pudieron cargar los atletas')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [routineId, trainerId, supabase, basePath, router])

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return athletes
    return athletes.filter((a) => a.name.toLowerCase().includes(q))
  }, [athletes, query])

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  async function assign() {
    if (assigning) return
    setAssigning(true)
    try {
      await syncRoutineAssignments(supabase, routineId, [...selected], {
        durationWeeks,
        startDateIso: new Date(startDate + 'T12:00:00').toISOString(),
      })
      toast.success(
        selected.size === 0
          ? `"${routineName}" sin atletas asignados`
          : `"${routineName}" asignada a ${selected.size} atleta${selected.size === 1 ? '' : 's'}`,
      )
      router.push(basePath)
      router.refresh()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error desconocido'
      toast.error(`No se pudo asignar: ${msg}`)
      setAssigning(false)
    }
  }

  return (
    <div className="blox-admin mx-auto flex min-h-[100dvh] w-full max-w-3xl flex-col" style={{ fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' }}>
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-[#E7EAE6] bg-white px-5 py-4">
        <Link href={basePath} className="mb-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#667069] transition-colors hover:text-[#2a6b4a]">
          <ArrowLeft className="size-4" /> Rutinas
        </Link>
        <h1 className="text-[22px] font-black text-[#0C0E0C]">Asignar rutina</h1>
        <p className="mt-0.5 text-[14px] text-[#667069]">
          <span className="font-semibold text-[#2a6b4a]">{routineName || '…'}</span> · elegí a qué atletas asignársela
        </p>
      </header>

      {loading ? (
        <div className="flex flex-1 items-center justify-center py-20">
          <Loader2 className="size-6 animate-spin text-[#2a6b4a]" />
        </div>
      ) : (
        <>
          <div className="flex-1 px-5 py-5">
            {/* Programa */}
            <div className="mb-5 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#667069]">Duración (semanas)</label>
                <input
                  type="number" min={1} max={52}
                  className="blox-input" style={{ borderRadius: 10 }}
                  value={durationWeeks}
                  onChange={(e) => setDurationWeeks(Math.max(1, Math.min(52, Number(e.target.value) || 1)))}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#667069]">Fecha de inicio</label>
                <input
                  type="date"
                  className="blox-input" style={{ borderRadius: 10 }}
                  value={startDate} min={todayKey()}
                  onChange={(e) => setStartDate(e.target.value || todayKey())}
                />
              </div>
            </div>

            {/* Roster */}
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#667069]">
                Atletas · {athletes.length}
              </p>
              {selected.size > 0 && (
                <span className="text-[11px] font-bold text-[#2a6b4a]">{selected.size} seleccionado{selected.size === 1 ? '' : 's'}</span>
              )}
            </div>

            <div className="mb-3 flex items-center gap-2.5 rounded-xl border border-[#E7EAE6] bg-white px-4 py-2.5 focus-within:border-[#2a6b4a]">
              <Search className="size-4 shrink-0 text-[#667069]" />
              <input
                className="flex-1 bg-transparent text-[15px] text-[#0C0E0C] outline-none placeholder:text-[#8A928C]"
                placeholder="Buscar atleta…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button type="button" onClick={() => setQuery('')} aria-label="Borrar búsqueda" className="shrink-0 text-[#667069] hover:text-[#0C0E0C]">
                  <X className="size-4" />
                </button>
              )}
            </div>

            {athletes.length === 0 ? (
              <div className="rounded-xl bg-[#FAFBF8] px-5 py-10 text-center">
                <Users className="mx-auto size-8 text-[#8A928C]" stroke={1.5} />
                <p className="mt-3 text-[15px] font-semibold text-[#0C0E0C]">Todavía no tenés atletas</p>
                <p className="mt-1 text-[13px] text-[#667069]">Creá clientes en la sección Clientes para poder asignarles rutinas.</p>
              </div>
            ) : (
              <ul className="space-y-1.5">
                {filtered.map((a) => {
                  const isSel = selected.has(a.id)
                  return (
                    <li key={a.id}>
                      <label className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${isSel ? 'border-[#2a6b4a] bg-[#f0faf4]' : 'border-[#E7EAE6] bg-white hover:border-[#2a6b4a]/40'}`}>
                        <input type="checkbox" checked={isSel} onChange={() => toggle(a.id)} className="size-4 shrink-0 rounded accent-[#2a6b4a]" />
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#f4f9f4] text-[12px] font-bold text-[#2a6b4a]">
                          {initials(a.name)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-semibold text-[#0C0E0C]">{a.name}</p>
                          <p className="truncate text-[12px] text-[#667069]">
                            {a.currentRoutineName ? `Rutina actual: ${a.currentRoutineName}` : 'Sin rutina'}
                          </p>
                        </div>
                      </label>
                    </li>
                  )
                })}
                {filtered.length === 0 && (
                  <li className="py-6 text-center text-[13px] text-[#667069]">Sin resultados para "{query}"</li>
                )}
              </ul>
            )}
          </div>

          {/* Footer sticky */}
          <div className="sticky bottom-0 flex items-center gap-3 border-t border-[#E7EAE6] bg-white px-5 py-3">
            <Link href={basePath} className="text-[14px] font-semibold text-[#667069] transition-colors hover:text-[#0C0E0C]">
              Volver
            </Link>
            <button
              type="button"
              onClick={() => void assign()}
              disabled={assigning}
              className="ml-auto flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-6 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-opacity hover:opacity-95 disabled:opacity-50"
            >
              <BookOpen className="size-4" />
              {assigning ? 'Asignando…' : selected.size === 0 ? 'Guardar sin atletas' : `Asignar a ${selected.size} atleta${selected.size === 1 ? '' : 's'}`}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
