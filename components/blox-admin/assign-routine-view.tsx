'use client'

/**
 * AssignRoutineView — vista dedicada de asignación de una rutina a atletas.
 *
 * Reemplaza el drawer angosto (max-w-md) por una pantalla completa con espacio
 * para trabajar a escala. Desacoplada del guardado: asigna vía
 * syncRoutineAssignments (solo toca routine_assignments, nunca la estructura).
 *
 * Core: sin gating, igual para todos los admines y planes.
 * F1: búsqueda + lista + settings + asignar.
 * F2: filtros (sin rutina / con esta / grupo), seleccionar-todos, aviso de conflicto.
 * F3: orden, última actividad, fecha programada pulida, undo por toast.
 */

import * as React from 'react'
import { useRouter } from 'next/navigation'
import {
  IconSearch as Search,
  IconX as X,
  IconBook as BookOpen,
  IconLoader2 as Loader2,
  IconUsers as Users,
  IconAlertTriangle as AlertTriangle,
  IconShare2 as Share,
} from '@tabler/icons-react'
import { toast } from 'sonner'
import { useCoach } from '@/components/blox-admin/coach-context'
import { ShareRoutineModal } from '@/components/blox-admin/share-routine-modal'
import { useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import { listClientsByTrainer, listClientsByClub } from '@/lib/supabase/clientsRepo'
import { syncRoutineAssignments } from '@/lib/supabase/routinesRepo'
import { listLastSessionPerClient } from '@/lib/supabase/sessionLogsRepo'
import { BloxDatePicker } from '@/components/blox-admin/blox-date-picker'
import {
  DURATION_UNITS,
  durationFromDays,
  durationLabel,
  durationToDays,
  durationToWeeks,
  maxAmountFor,
  routineDurationDays,
  type DurationUnit,
} from '@/lib/blox-admin/duration'

type PosGroup = 'Forwards' | 'Tres cuartos'

/**
 * Estado del jugador (players.player_status). Es lo que decide qué rutina le
 * toca: el viernes con partido hay una sesión para los que juegan y otra para
 * los que no, y los lesionados no hacen ninguna de las dos.
 */
type PlayerStatus =
  | 'disponible'
  | 'disponible_restriccion'
  | 'lesionado'
  | 'recuperacion'
  | 'suspendido'
  | 'ausente'
  | 'no_seleccionado'

const STATUS_LABELS: Record<PlayerStatus, string> = {
  disponible:             'Disponibles',
  disponible_restriccion: 'Con restricción',
  recuperacion:           'En recuperación',
  no_seleccionado:        'No seleccionados',
  lesionado:              'Lesionados',
  suspendido:             'Suspendidos',
  ausente:                'Ausentes',
}

/** Días de la semana en ISO: 1 = lunes … 7 = domingo. */
const WEEK_DAYS = [
  { value: 1, label: 'L' },
  { value: 2, label: 'M' },
  { value: 3, label: 'X' },
  { value: 4, label: 'J' },
  { value: 5, label: 'V' },
  { value: 6, label: 'S' },
  { value: 7, label: 'D' },
]

// Orden de los chips: primero los que más se usan para repartir la sesión.
const STATUS_ORDER: PlayerStatus[] = [
  'disponible', 'recuperacion', 'no_seleccionado',
  'disponible_restriccion', 'lesionado', 'suspendido', 'ausente',
]

type Athlete = {
  id: string
  name: string
  currentRoutineName: string | null
  group: PosGroup | null
  status: PlayerStatus | null
}
type Filter = 'all' | 'no-routine' | 'this-routine' | PosGroup | PlayerStatus
type Sort = 'name' | 'activity' | 'no-routine-first'

function statusFrom(value: string | null | undefined): PlayerStatus | null {
  if (!value) return null
  return (value in STATUS_LABELS) ? (value as PlayerStatus) : null
}

function initials(name: string): string {
  return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
}

function todayKey(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function relDays(iso?: string): string | null {
  if (!iso) return null
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  if (days <= 0) return 'hoy'
  if (days === 1) return 'ayer'
  if (days < 7) return `hace ${days}d`
  if (days < 30) return `hace ${Math.floor(days / 7)} sem`
  return `hace ${Math.floor(days / 30)} mes`
}

function posGroupFrom(pos: string | null | undefined): PosGroup | null {
  if (!pos) return null
  if (pos === 'Forwards') return 'Forwards'
  if (pos === 'Tres cuartos') return 'Tres cuartos'
  const n = parseInt(pos)
  if (!isNaN(n) && n >= 1 && n <= 8) return 'Forwards'
  if (!isNaN(n) && n >= 9 && n <= 15) return 'Tres cuartos'
  return null
}

export function AssignRoutineView({ routineId, basePath }: { routineId: string; basePath: string }) {
  const router = useRouter()
  const { trainerId, supabase } = useCoach()
  const { setItems } = useBreadcrumb()

  const [loading, setLoading] = React.useState(true)
  const [routineName, setRoutineName] = React.useState('')
  const [athletes, setAthletes] = React.useState<Athlete[]>([])
  const [lastActivity, setLastActivity] = React.useState<Map<string, string>>(new Map())
  const [selected, setSelected] = React.useState<Set<string>>(new Set())
  const [durAmount, setDurAmount] = React.useState(4)
  const [durUnit, setDurUnit] = React.useState<DurationUnit>('weeks')
  const [startDate, setStartDate] = React.useState(todayKey())
  // Días de la semana en que corre la rutina (1=lunes … 7=domingo). Vacío =
  // sin agenda: la rutina existe pero no se ubica en ningún día.
  const [weekDays, setWeekDays] = React.useState<Set<number>>(new Set())
  const [routineDayCount, setRoutineDayCount] = React.useState(0)
  const [query, setQuery] = React.useState('')
  const [filter, setFilter] = React.useState<Filter>('all')
  const [sort, setSort] = React.useState<Sort>('name')
  const [assigning, setAssigning] = React.useState(false)
  const [shareOpen, setShareOpen] = React.useState(false)
  // Snapshot de la asignación al abrir — para el "Deshacer".
  const initialAssigned = React.useRef<string[]>([])

  React.useEffect(() => {
    setItems([
      { label: 'Rutinas', href: basePath },
      { label: 'Asignar rutina' },
    ])
    return () => setItems([])
  }, [basePath, setItems])

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [routineRes, assignRes, daysRes] = await Promise.all([
          supabase.from('routines').select('name, duration_weeks, duration_days, start_date, club_id').eq('id', routineId).maybeSingle(),
          supabase.from('routine_assignments').select('client_id').eq('routine_id', routineId).is('unassigned_at', null),
          supabase.from('routine_days').select('id').eq('routine_id', routineId),
        ])
        if (cancelled) return
        const routine = routineRes.data as { name?: string; duration_weeks?: number; duration_days?: number | null; start_date?: string; club_id?: string | null } | null
        if (!routine) { toast.error('No se encontró la rutina'); router.push(basePath); return }

        setRoutineName(routine.name ?? 'Rutina')

        const savedDays = routineDurationDays(routine)
        if (savedDays > 0) {
          const { amount, unit } = durationFromDays(savedDays)
          setDurAmount(amount)
          setDurUnit(unit)
        }

        // La fecha guardada solo vale si todavía no pasó. Antes se cargaba tal
        // cual: el coach abría en agosto una rutina que arrancaba el 22 de
        // julio, asignaba, y la asignación nacía vencida —end_date en el
        // pasado— así que la rutina no aparecía nunca en la Home del atleta.
        const saved = routine.start_date?.slice(0, 10)
        if (saved && saved > todayKey()) setStartDate(saved)
        setRoutineDayCount(((daysRes.data ?? []) as unknown[]).length)
        const assignedIds = ((assignRes.data ?? []) as { client_id: string }[]).map((a) => a.client_id)
        initialAssigned.current = assignedIds
        setSelected(new Set(assignedIds))

        // Días de la semana ya elegidos (best-effort: la columna llega con la
        // migración 20260803120000, que se corre a mano).
        const { data: dowRows } = await supabase
          .from('routine_assignments')
          .select('days_of_week')
          .eq('routine_id', routineId)
          .is('unassigned_at', null)
          .not('days_of_week', 'is', null)
          .limit(1)
        const existingDows = (dowRows as { days_of_week: number[] | null }[] | null)?.[0]?.days_of_week
        if (!cancelled && existingDows?.length) setWeekDays(new Set(existingDows))

        let posMap = new Map<string, PosGroup | null>()
        let statusMap = new Map<string, PlayerStatus | null>()
        if (routine.club_id) {
          const { data: pos } = await supabase
            .from('players').select('client_id, playing_position, player_status').eq('club_id', routine.club_id).not('client_id', 'is', null)
          if (pos) {
            const rowsPos = pos as { client_id: string; playing_position: string | null; player_status: string | null }[]
            posMap = new Map(rowsPos.map((p) => [p.client_id, posGroupFrom(p.playing_position)] as const))
            statusMap = new Map(rowsPos.map((p) => [p.client_id, statusFrom(p.player_status)] as const))
          }
        }

        const rows = routine.club_id ? await listClientsByClub(supabase, routine.club_id) : await listClientsByTrainer(supabase, trainerId)
        if (cancelled) return
        const list: Athlete[] = rows.map((r) => ({
          id: r.id, name: r.name, currentRoutineName: r.current_routine_name ?? null,
          group: posMap.get(r.id) ?? null, status: statusMap.get(r.id) ?? null,
        }))
        setAthletes(list)

        // Última actividad (best-effort — si falla, seguimos sin ella).
        try {
          const sessions = await listLastSessionPerClient(supabase, list.map((a) => a.id))
          if (!cancelled) setLastActivity(new Map(sessions.map((s) => [s.client_id, s.last_logged_at])))
        } catch { /* sin actividad */ }
      } catch {
        if (!cancelled) toast.error('No se pudieron cargar los atletas')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [routineId, trainerId, supabase, basePath, router])

  const hasGroups = React.useMemo(() => athletes.some((a) => a.group !== null), [athletes])

  const statusCounts = React.useMemo(() => {
    const m = {} as Record<PlayerStatus, number>
    for (const s of STATUS_ORDER) m[s] = 0
    for (const a of athletes) if (a.status) m[a.status] += 1
    return m
  }, [athletes])

  const counts = React.useMemo(() => ({
    all: athletes.length,
    'no-routine': athletes.filter((a) => !a.currentRoutineName).length,
    'this-routine': athletes.filter((a) => a.currentRoutineName === routineName).length,
    Forwards: athletes.filter((a) => a.group === 'Forwards').length,
    'Tres cuartos': athletes.filter((a) => a.group === 'Tres cuartos').length,
  }), [athletes, routineName])

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return athletes.filter((a) => {
      if (q && !a.name.toLowerCase().includes(q)) return false
      if (filter === 'no-routine') return !a.currentRoutineName
      if (filter === 'this-routine') return a.currentRoutineName === routineName
      if (filter === 'Forwards' || filter === 'Tres cuartos') return a.group === filter
      if (filter in STATUS_LABELS) return a.status === filter
      return true
    })
  }, [athletes, query, filter, routineName])

  const sorted = React.useMemo(() => {
    const arr = [...filtered]
    if (sort === 'name') arr.sort((a, b) => a.name.localeCompare(b.name, 'es'))
    else if (sort === 'no-routine-first') arr.sort((a, b) => Number(!!a.currentRoutineName) - Number(!!b.currentRoutineName) || a.name.localeCompare(b.name, 'es'))
    else if (sort === 'activity') arr.sort((a, b) => {
      const ta = lastActivity.get(a.id), tb = lastActivity.get(b.id)
      return (tb ? new Date(tb).getTime() : 0) - (ta ? new Date(ta).getTime() : 0)
    })
    return arr
  }, [filtered, sort, lastActivity])

  const durationDays = durationToDays(durAmount, durUnit)

  const filteredIds = filtered.map((a) => a.id)
  const allFilteredSelected = filteredIds.length > 0 && filteredIds.every((id) => selected.has(id))

  const conflicts = React.useMemo(
    () => athletes.filter((a) => selected.has(a.id) && a.currentRoutineName && a.currentRoutineName !== routineName).length,
    [athletes, selected, routineName],
  )
  const startsInFuture = startDate > todayKey()

  /**
   * Los días de la rutina caen en orden sobre los días elegidos: si la rutina
   * tiene 3 días y el coach marca L, X y V, el Día 1 es el lunes. Si no
   * coinciden, lo decimos en vez de repartir por nuestra cuenta.
   */
  const weekDaysHint = React.useMemo(() => {
    const picked = weekDays.size
    if (picked === 0) return 'Sin días elegidos la rutina no aparece en la agenda del atleta; se llega por "Mi plan".'
    if (routineDayCount === 0) return `${picked} día${picked === 1 ? '' : 's'} por semana.`
    if (picked === routineDayCount) return `Los ${routineDayCount} días de la rutina caen en orden sobre los días marcados.`
    if (picked < routineDayCount) {
      const left = routineDayCount - picked
      return `La rutina tiene ${routineDayCount} días: ${left} no van a entrar en la semana.`
    }
    return `La rutina tiene ${routineDayCount} días: ${picked - routineDayCount} de los días marcados quedan vacíos.`
  }, [weekDays, routineDayCount])

  /**
   * Qué va a pasar al apretar el botón, en una línea.
   *
   * Decimos el vencimiento junto con el arranque porque son la misma decisión:
   * una rutina de un día que empieza el miércoles se apaga el jueves, y eso
   * antes no se veía en ninguna parte hasta que el atleta se quedaba sin nada.
   */
  const runLabel = React.useMemo(() => {
    const fmt = (key: string) =>
      new Date(key + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })
    const end = new Date(startDate + 'T12:00:00')
    end.setDate(end.getDate() + durationDays)
    const endKey = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`
    const arranque = startDate <= todayKey() ? 'Empieza hoy' : `Empieza el ${fmt(startDate)}`
    return `${arranque} · dura ${durationLabel(durationDays)} · vence el ${fmt(endKey)}`
  }, [startDate, durationDays])

  function toggleWeekDay(value: number) {
    setWeekDays((prev) => {
      const next = new Set(prev)
      if (next.has(value)) next.delete(value); else next.add(value)
      return next
    })
  }

  function toggle(id: string) {
    setSelected((prev) => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next })
  }
  function toggleAllFiltered() {
    setSelected((prev) => {
      const next = new Set(prev)
      if (allFilteredSelected) filteredIds.forEach((id) => next.delete(id)); else filteredIds.forEach((id) => next.add(id))
      return next
    })
  }

  async function assign() {
    if (assigning) return
    setAssigning(true)
    const opts = {
      durationWeeks: durationToWeeks(durationDays),
      durationDays,
      startDateIso: new Date(startDate + 'T12:00:00').toISOString(),
      daysOfWeek: [...weekDays],
    }
    const prev = initialAssigned.current
    const prevSet = new Set(prev)
    const addedN = [...selected].filter((id) => !prevSet.has(id)).length
    const successMsg = prev.length > 0
      ? (addedN > 0 ? `Asignación actualizada · aviso a ${addedN} nuevo${addedN === 1 ? '' : 's'}` : 'Asignación actualizada')
      : (selected.size === 0
          ? `"${routineName}" guardada sin asignar`
          : `"${routineName}" asignada a ${selected.size} atleta${selected.size === 1 ? '' : 's'}`)
    try {
      await syncRoutineAssignments(supabase, routineId, [...selected], opts)
      toast.success(
        successMsg,
        {
          action: {
            label: 'Deshacer',
            onClick: () => {
              void syncRoutineAssignments(supabase, routineId, prev, opts)
                .then(() => { toast('Asignación revertida'); router.refresh() })
                .catch(() => toast.error('No se pudo deshacer'))
            },
          },
        },
      )
      router.push(basePath)
      router.refresh()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error desconocido'
      toast.error(`No se pudo asignar: ${msg}`)
      setAssigning(false)
    }
  }

  const CHIPS: { key: Filter; label: string; count: number; show: boolean }[] = [
    { key: 'all', label: 'Todos', count: counts.all, show: true },
    { key: 'no-routine', label: 'Sin rutina', count: counts['no-routine'], show: true },
    { key: 'this-routine', label: 'Con esta rutina', count: counts['this-routine'], show: counts['this-routine'] > 0 },
    { key: 'Forwards', label: 'Forwards', count: counts.Forwards, show: hasGroups && counts.Forwards > 0 },
    { key: 'Tres cuartos', label: 'Tres cuartos', count: counts['Tres cuartos'], show: hasGroups && counts['Tres cuartos'] > 0 },
    // Estado del jugador: solo aparece el que tiene gente. La selección se
    // mantiene al cambiar de chip, así se pueden sumar dos estados a la misma
    // rutina (ej. "En recuperación" + "No seleccionados").
    ...STATUS_ORDER.map((s) => ({
      key: s as Filter,
      label: STATUS_LABELS[s],
      count: statusCounts[s],
      show: statusCounts[s] > 0,
    })),
  ]

  // Delta contra el estado previo, para distinguir "asignar por primera vez" de
  // "actualizar una rutina ya asignada" (solo a los nuevos les llega el aviso).
  const prior = initialAssigned.current
  const hasPrior = prior.length > 0
  const priorSet = new Set(prior)
  const addedCount = [...selected].filter((id) => !priorSet.has(id)).length
  const removedCount = prior.filter((id) => !selected.has(id)).length
  const noChanges = hasPrior && addedCount === 0 && removedCount === 0

  const assignButtonLabel = !hasPrior
    ? (selected.size === 0
        ? 'Guardar sin asignar'
        : `Asignar a ${selected.size} atleta${selected.size === 1 ? '' : 's'}`)
    : (noChanges ? 'Sin cambios' : 'Guardar asignación')

  return (
    <div className="blox-admin flex min-h-[100dvh] w-full flex-col" style={{ fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' }}>
      <header className="sticky top-0 z-10 border-b border-[#E5E5E5] bg-white px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-[22px] font-black text-[#0A0A0A]">
              {hasPrior ? 'Gestionar atletas' : 'Asignar rutina'}
            </h1>
            <p className="mt-0.5 text-[14px] text-[#525252]">
              <span className="font-semibold text-[#2a6b4a]">{routineName || '...'}</span>
              {hasPrior ? ' · agregá o quitá atletas' : ' · elegí a qué atletas asignársela'}
            </p>
            {hasPrior && !noChanges && (
              <p className="mt-1 text-[12px] text-[#737373]">
                {addedCount > 0 && `${addedCount} nuevo${addedCount === 1 ? '' : 's'}`}
                {addedCount > 0 && removedCount > 0 && ' · '}
                {removedCount > 0 && `${removedCount} quitado${removedCount === 1 ? '' : 's'}`}
                {addedCount > 0 && ' · solo a los nuevos les llega el aviso'}
              </p>
            )}
          </div>
          {!loading && (
            <div className="flex items-center gap-2 sm:ml-auto">
              <button type="button" onClick={() => setShareOpen(true)}
                className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E5E5E5] bg-white px-4 text-[14px] font-bold text-[#2a6b4a] transition-colors hover:border-[#2a6b4a]">
                <Share className="size-4" />
                <span className="hidden sm:inline">Compartir</span>
              </button>
              <button type="button" onClick={() => void assign()} disabled={assigning || noChanges} aria-busy={assigning}
                className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-6 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-all hover:opacity-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50">
                {assigning ? <Loader2 className="size-4 animate-spin" /> : <BookOpen className="size-4" />}
                {assigning ? 'Guardando...' : assignButtonLabel}
              </button>
            </div>
          )}
        </div>
      </header>

      {loading ? (
        <div className="flex flex-1 items-center justify-center py-20"><Loader2 className="size-6 animate-spin text-[#2a6b4a]" /></div>
      ) : (
        <>
          <div className="flex-1 px-5 py-5">
            {/* Programa */}
            <div className="mb-5 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#525252]">Duración</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    max={maxAmountFor(durUnit)}
                    className="blox-input w-20 shrink-0 text-center"
                    style={{ borderRadius: 10 }}
                    value={durAmount}
                    aria-label="Duración"
                    onChange={(e) => setDurAmount(Math.max(1, Math.min(maxAmountFor(durUnit), Number(e.target.value) || 1)))}
                  />
                  <select
                    className="blox-input min-w-0 flex-1"
                    style={{ borderRadius: 10 }}
                    value={durUnit}
                    aria-label="Unidad de la duración"
                    onChange={(e) => {
                      const next = e.target.value as DurationUnit
                      setDurUnit(next)
                      setDurAmount((a) => Math.min(a, maxAmountFor(next)))
                    }}
                  >
                    {DURATION_UNITS.map((u) => (
                      <option key={u.value} value={u.value}>{u.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#525252]">Fecha de inicio</label>
                <BloxDatePicker value={startDate} min={todayKey()} onChange={setStartDate} label="Fecha de inicio" />
              </div>
              <p className="col-span-2 -mt-1 text-[11px] font-medium text-[#2a6b4a]">{runLabel}</p>

              {/* Días de la semana — lo que ubica la rutina en la agenda del atleta */}
              <div className="col-span-2">
                <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#525252]">
                  Días de la semana <span className="font-medium normal-case tracking-normal text-[#737373]">— opcional</span>
                </label>
                <div className="flex gap-1.5">
                  {WEEK_DAYS.map((d) => {
                    const active = weekDays.has(d.value)
                    return (
                      <button
                        key={d.value}
                        type="button"
                        onClick={() => toggleWeekDay(d.value)}
                        aria-pressed={active}
                        className={`h-10 flex-1 cursor-pointer rounded-lg border text-[13px] font-bold transition-colors ${
                          active
                            ? 'border-[#2a6b4a] bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                            : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#2a6b4a]'
                        }`}
                      >
                        {d.label}
                      </button>
                    )
                  })}
                </div>
                <p className="mt-1.5 text-[11px] text-[#737373]">{weekDaysHint}</p>
              </div>
            </div>

            {/* Filtros */}
            <div className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
              {CHIPS.filter((c) => c.show).map((c) => {
                const active = filter === c.key
                return (
                  <button key={c.key} type="button" onClick={() => setFilter(c.key)}
                    className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors ${active ? 'border-[#2a6b4a] bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]' : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#2a6b4a]'}`}>
                    {c.label}
                    <span className={`rounded-full px-1.5 text-[10px] font-bold ${active ? 'bg-white/25' : 'bg-[#f0f9f4] text-[#2a6b4a]'}`}>{c.count}</span>
                  </button>
                )
              })}
            </div>

            {/* Búsqueda + orden */}
            <div className="mb-3 flex items-center gap-2">
              <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-[#E5E5E5] bg-white px-4 py-2.5 focus-within:border-[#2a6b4a]">
                <Search className="size-4 shrink-0 text-[#525252]" />
                <input className="flex-1 bg-transparent text-[15px] text-[#0A0A0A] outline-none placeholder:text-[#737373]"
                  placeholder="Buscar atleta…" value={query} onChange={(e) => setQuery(e.target.value)} />
                {query && (
                  <button type="button" onClick={() => setQuery('')} aria-label="Borrar búsqueda" className="shrink-0 text-[#525252] hover:text-[#0A0A0A]"><X className="size-4" /></button>
                )}
              </div>
              <select aria-label="Ordenar" className="blox-select shrink-0 text-[12px]" style={{ borderRadius: 10, height: 44, maxWidth: 150 }}
                value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="name">Nombre (A–Z)</option>
                <option value="no-routine-first">Sin rutina primero</option>
                <option value="activity">Última actividad</option>
              </select>
            </div>

            {/* Seleccionar todos + conteo */}
            {athletes.length > 0 && (
              <div className="mb-2 flex items-center justify-between">
                <button type="button" onClick={toggleAllFiltered} disabled={filteredIds.length === 0}
                  className="text-[12px] font-bold text-[#2a6b4a] transition-opacity hover:opacity-80 disabled:opacity-40">
                  {allFilteredSelected ? 'Deseleccionar' : `Seleccionar todos (${filteredIds.length})`}
                </button>
                {selected.size > 0 && <span className="text-[11px] font-bold text-[#525252]">{selected.size} seleccionado{selected.size === 1 ? '' : 's'}</span>}
              </div>
            )}

            {/* Aviso de conflicto */}
            {conflicts > 0 && (
              <div className="mb-3 flex items-start gap-2 rounded-xl border border-[#F7D69A] bg-[#FFF4DE] px-3.5 py-2.5">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[#B76A00]" stroke={2} />
                <p className="text-[12px] text-[#7a5200]">
                  <span className="font-bold">{conflicts}</span> atleta{conflicts === 1 ? '' : 's'} ya {conflicts === 1 ? 'tiene' : 'tienen'} otra rutina activa — al asignar {conflicts === 1 ? 'se la reemplazás' : 'se las reemplazás'}.
                </p>
              </div>
            )}

            {athletes.length === 0 ? (
              <div className="rounded-xl bg-[#FAFAFA] px-5 py-10 text-center">
                <Users className="mx-auto size-8 text-[#737373]" stroke={1.5} />
                <p className="mt-3 text-[15px] font-semibold text-[#0A0A0A]">Todavía no tenés atletas</p>
                <p className="mt-1 text-[13px] text-[#525252]">Creá atletas en la sección Mis atletas para poder asignarles rutinas.</p>
              </div>
            ) : (
              <ul className="space-y-1.5">
                {sorted.map((a) => {
                  const isSel = selected.has(a.id)
                  const hasThis = a.currentRoutineName === routineName
                  const willReplace = isSel && a.currentRoutineName && !hasThis && !startsInFuture
                  const willSchedule = isSel && a.currentRoutineName && !hasThis && startsInFuture
                  const activity = relDays(lastActivity.get(a.id))
                  return (
                    <li key={a.id}>
                      <label className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${isSel ? 'border-[#2a6b4a] bg-[#f0faf4]' : 'border-[#E5E5E5] bg-white hover:border-[#2a6b4a]/40'}`}>
                        <input type="checkbox" checked={isSel} onChange={() => toggle(a.id)} className="size-4 shrink-0 rounded accent-[#2a6b4a]" />
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#f4f9f4] text-[12px] font-bold text-[#2a6b4a]">{initials(a.name)}</span>
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 truncate text-[14px] font-semibold text-[#0A0A0A]">
                            {a.name}
                            {a.group && <span className="shrink-0 rounded-full bg-[#f0f4f9] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#5b6b7a]">{a.group === 'Forwards' ? 'FWD' : '3/4'}</span>}
                          </p>
                          <p className="truncate text-[12px] text-[#525252]">
                            {hasThis ? <span className="font-semibold text-[#2a6b4a]">Ya tiene esta rutina</span>
                              : a.currentRoutineName ? `Rutina actual: ${a.currentRoutineName}` : 'Sin rutina'}
                            {activity && <span className="text-[#737373]"> · entrenó {activity}</span>}
                          </p>
                        </div>
                        {willReplace && <span className="shrink-0 rounded-full bg-[#FFF4DE] px-2 py-0.5 text-[10px] font-bold text-[#B76A00]">reemplaza</span>}
                        {willSchedule && <span className="shrink-0 rounded-full bg-[#f0faf4] px-2 py-0.5 text-[10px] font-bold text-[#2a6b4a]">programa</span>}
                      </label>
                    </li>
                  )
                })}
                {sorted.length === 0 && <li className="py-6 text-center text-[13px] text-[#525252]">Sin atletas para este filtro</li>}
              </ul>
            )}
          </div>
        </>
      )}

      {shareOpen && (
        <ShareRoutineModal
          routineId={routineId}
          routineName={routineName || 'Rutina'}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  )
}
