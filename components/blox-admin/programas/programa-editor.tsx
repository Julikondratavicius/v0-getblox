'use client'

/**
 * ProgramaEditor — superficie única para armar un programa antes de crearlo.
 *
 * Reemplaza al wizard de 4 pasos: configuración inline (nombre, disciplina,
 * duración, fecha, evento opcional), atletas y la agenda semana × día editable,
 * todo en una sola pantalla y contra estado local. Nada se persiste hasta
 * "Crear programa" (cero borradores huérfanos en la base).
 *
 * Dos entradas:
 *  - En blanco: agenda vacía, el coach define todo.
 *  - Base de Blox AI: el esqueleto llega pre-cargado y se ajusta libremente.
 */

import * as React from 'react'
import {
  IconCalendarEvent,
  IconCalendarStats,
  IconCheck,
  IconFlag,
  IconLoader2,
  IconUserPlus,
  IconChevronDown,
} from '@tabler/icons-react'

import { cn } from '@/lib/utils'
import type { BloxClient } from '@/lib/blox-admin/types'
import { BloxAIBadge } from '@/components/blox-admin/blox-ai-badge'
import { NewClientDrawer } from '@/components/blox-admin/new-client-drawer'
import { useCoach } from '@/components/blox-admin/coach-context'
import {
  VERTICALS,
  buildProgramPlan,
  addDaysISO,
  dateLabel,
  daysUntil,
  todayISO,
  verticalFor,
  weeksUntil,
  type Intensity,
  type Phase,
  type ProgramVertical,
  type SessionType,
} from '@/lib/blox-admin/program-templates'
import type { ClientRow } from '@/lib/supabase/clientsRepo'
import type { ProgramEventRow, PlanWeekInput, SessionPatch } from '@/lib/supabase/programsRepo'
import { getFullRoutine, type RoutineRow } from '@/lib/supabase/routinesRepo'
import { font, initials } from './ui'
import { ProgramaAgenda, type AgendaSession, type AgendaWeek } from './programa-agenda'
import { SessionSheet } from './session-sheet'

// ── Resultado que consume el orquestador al crear ────────────────────────────

export type EditorEvent =
  | { kind: 'none' }
  | { kind: 'catalog'; id: string; date: string }
  | { kind: 'custom'; name: string; date: string; city: string }

export type EditorResult = {
  name: string
  vertical: ProgramVertical
  objective: string | null
  durationWeeks: number
  startDate: string
  athleteIds: string[]
  event: EditorEvent
  plan: PlanWeekInput[]
}

// ── Estado local de la agenda ────────────────────────────────────────────────

function localId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `local-${Math.random().toString(36).slice(2)}`
}

function planToLocal(
  vertical: ProgramVertical,
  durationWeeks: number,
  startDate: string,
  hasEvent: boolean,
): { weeks: AgendaWeek[]; sessions: AgendaSession[] } {
  const plan = buildProgramPlan(vertical, durationWeeks, hasEvent)
  const weeks: AgendaWeek[] = []
  const sessions: AgendaSession[] = []
  for (const w of plan) {
    const weekId = localId()
    weeks.push({
      id: weekId,
      week_index: w.week_index,
      starts_on: addDaysISO(startDate, (w.week_index - 1) * 7),
      focus: w.focus,
      phase: w.phase,
    })
    for (const s of w.sessions) {
      sessions.push({
        id: localId(),
        week_id: weekId,
        title: s.title,
        session_type: s.session_type,
        intensity: s.intensity,
        day_of_week: s.day_of_week,
        order_index: s.order_index,
        routine_id: null,
        notes: null,
      })
    }
  }
  return { weeks, sessions }
}

function emptyWeeks(durationWeeks: number, startDate: string): AgendaWeek[] {
  return Array.from({ length: durationWeeks }, (_, i) => ({
    id: localId(),
    week_index: i + 1,
    starts_on: addDaysISO(startDate, i * 7),
    focus: null,
    phase: null,
  }))
}

// ── Editor ───────────────────────────────────────────────────────────────────

export function ProgramaEditor({
  base,
  initialVertical,
  initialWeeks,
  clients,
  events,
  routines,
  submitting,
  onSubmit,
  onChangeBase,
  onClientCreated,
}: {
  /** Vertical de la base de Blox AI, o null si arranca en blanco. */
  base: ProgramVertical | null
  /** Tipo elegido antes de abrir una planificación manual. No precarga sesiones. */
  initialVertical: ProgramVertical | null
  initialWeeks: number | null
  clients: ClientRow[]
  events: ProgramEventRow[]
  routines: RoutineRow[]
  submitting: boolean
  onSubmit: (result: EditorResult) => void
  /** Volver a la galería para elegir otra base. */
  onChangeBase: () => void
  /** Alta desde el drawer canónico: el orquestador refresca su lista. */
  onClientCreated: (client: BloxClient) => void
}) {
  const { supabase } = useCoach()

  const [vertical, setVertical] = React.useState<ProgramVertical | null>(base ?? initialVertical)
  const [name, setName] = React.useState('')
  const [objective, setObjective] = React.useState('')
  const [startDate, setStartDate] = React.useState(todayISO())
  const [durationWeeks, setDurationWeeks] = React.useState(
    initialWeeks ??
      (base
        ? verticalFor(base).defaultWeeks
        : initialVertical
          ? verticalFor(initialVertical).defaultWeeks
          : 8),
  )
  const [mode, setMode] = React.useState<'block' | 'event'>('block')
  const [catalogEventId, setCatalogEventId] = React.useState<string | null>(null)
  const [customOpen, setCustomOpen] = React.useState(false)
  const [customName, setCustomName] = React.useState('')
  const [customDate, setCustomDate] = React.useState('')
  const [customCity, setCustomCity] = React.useState('')

  const [athleteIds, setAthleteIds] = React.useState<string[]>([])
  const [athletesOpen, setAthletesOpen] = React.useState(false)
  const [drawerOpen, setDrawerOpen] = React.useState(false)

  // La agenda arranca pre-cargada (base) o vacía (blanco).
  const [{ weeks, sessions }, setAgenda] = React.useState(() =>
    base
      ? planToLocal(base, initialWeeks ?? verticalFor(base).defaultWeeks, todayISO(), false)
      : {
          weeks: emptyWeeks(
            initialVertical ? verticalFor(initialVertical).defaultWeeks : 8,
            todayISO(),
          ),
          sessions: [] as AgendaSession[],
        },
  )
  // Si el coach ya editó la agenda a mano, no la pisamos al cambiar la config.
  const touchedRef = React.useRef(false)
  const [openSessionId, setOpenSessionId] = React.useState<string | null>(null)
  const [truncatePending, setTruncatePending] = React.useState<number | null>(null)

  const selectedEvent = catalogEventId ? events.find((e) => e.id === catalogEventId) ?? null : null
  const hasEvent = mode === 'event' && (Boolean(selectedEvent) || (customOpen && Boolean(customDate)))
  const effectiveDuration = React.useMemo(() => {
    if (mode === 'event') {
      if (selectedEvent) return weeksUntil(selectedEvent.event_date)
      if (customOpen && customDate) return weeksUntil(customDate)
    }
    return durationWeeks
  }, [mode, selectedEvent, customOpen, customDate, durationWeeks])

  const verticalEvents = React.useMemo(
    () => (vertical ? events.filter((e) => e.vertical === vertical) : events),
    [events, vertical],
  )

  const defaultName = React.useMemo(() => {
    if (selectedEvent) return `${selectedEvent.name} · ${effectiveDuration} sem`
    if (vertical) return `${verticalFor(vertical).label} · ${effectiveDuration} sem`
    return `Programa · ${effectiveDuration} sem`
  }, [selectedEvent, vertical, effectiveDuration])

  // ── Reconstrucción / ajuste de la agenda cuando cambia el marco ────────────

  const rebuildAgenda = React.useCallback(
    (nextVertical: ProgramVertical | null, nextWeeks: number, nextStart: string, nextHasEvent: boolean) => {
      setAgenda((cur) => {
        if (!touchedRef.current) {
          // Sin ediciones manuales: regeneramos completo (base) o redimensionamos vacío.
          return nextVertical && base
            ? planToLocal(nextVertical, nextWeeks, nextStart, nextHasEvent)
            : { weeks: emptyWeeks(nextWeeks, nextStart), sessions: [] }
        }
        // Con ediciones: preservamos y solo ajustamos largo + fechas.
        let weeksNext = cur.weeks.map((w, i) => ({
          ...w,
          starts_on: addDaysISO(nextStart, i * 7),
        }))
        if (nextWeeks > weeksNext.length) {
          const extra = Array.from({ length: nextWeeks - weeksNext.length }, (_, i) => ({
            id: localId(),
            week_index: weeksNext.length + i + 1,
            starts_on: addDaysISO(nextStart, (weeksNext.length + i) * 7),
            focus: null,
            phase: null as Phase | null,
          }))
          weeksNext = [...weeksNext, ...extra]
        } else if (nextWeeks < weeksNext.length) {
          const removed = weeksNext.slice(nextWeeks)
          const removedIds = new Set(removed.map((w) => w.id))
          const hasContent = cur.sessions.some((s) => removedIds.has(s.week_id))
          if (hasContent) {
            // No borramos trabajo del coach sin confirmación.
            setTruncatePending(nextWeeks)
            return { ...cur, weeks: weeksNext.slice(0, weeksNext.length) }
          }
          weeksNext = weeksNext.slice(0, nextWeeks)
        }
        return {
          weeks: weeksNext,
          sessions: cur.sessions.filter((s) => weeksNext.some((w) => w.id === s.week_id)),
        }
      })
    },
    [base],
  )

  function applyDuration(next: number) {
    setDurationWeeks(next)
    rebuildAgenda(vertical, next, startDate, hasEvent)
  }

  function applyStartDate(next: string) {
    setStartDate(next)
    setAgenda((cur) => ({
      ...cur,
      weeks: cur.weeks.map((w, i) => ({ ...w, starts_on: addDaysISO(next, i * 7) })),
    }))
  }

  function applyVertical(next: ProgramVertical) {
    setVertical(next)
    setCatalogEventId(null)
    if (!touchedRef.current && base) rebuildAgenda(next, effectiveDuration, startDate, hasEvent)
  }

  React.useEffect(() => {
    // El evento redefine la duración → la agenda sigue el nuevo largo.
    rebuildAgenda(vertical, effectiveDuration, startDate, hasEvent)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveDuration, hasEvent])

  function confirmTruncate() {
    if (truncatePending == null) return
    setAgenda((cur) => {
      const weeksNext = cur.weeks.slice(0, truncatePending)
      const keep = new Set(weeksNext.map((w) => w.id))
      return { weeks: weeksNext, sessions: cur.sessions.filter((s) => keep.has(s.week_id)) }
    })
    setTruncatePending(null)
  }

  // ── Mutaciones locales de la agenda ────────────────────────────────────────

  const openSession = sessions.find((s) => s.id === openSessionId) ?? null
  const openSessionWeek = openSession ? weeks.find((w) => w.id === openSession.week_id) ?? null : null

  const agendaCallbacks = React.useMemo(
    () => ({
      onOpenSession: (s: AgendaSession) => setOpenSessionId(s.id),
      onAddSession: (weekId: string, day: number) => {
        touchedRef.current = true
        const id = localId()
        setAgenda((cur) => {
          const inDay = cur.sessions.filter((s) => s.week_id === weekId && s.day_of_week === day)
          return {
            ...cur,
            sessions: [
              ...cur.sessions,
              {
                id,
                week_id: weekId,
                title: 'Nueva sesión',
                session_type: 'strength' as SessionType,
                intensity: null as Intensity | null,
                day_of_week: day,
                order_index: inDay.length,
                routine_id: null,
                notes: null,
              },
            ],
          }
        })
        setOpenSessionId(id)
      },
      onAddWeek: () => {
        touchedRef.current = true
        setAgenda((cur) => ({
          ...cur,
          weeks: [
            ...cur.weeks,
            {
              id: localId(),
              week_index: cur.weeks.length + 1,
              starts_on: addDaysISO(startDate, cur.weeks.length * 7),
              focus: null,
              phase: null,
            },
          ],
        }))
        setDurationWeeks((d) => Math.max(d, weeks.length + 1))
      },
      onDeleteWeek: (weekId: string) => {
        touchedRef.current = true
        setAgenda((cur) => {
          const weeksNext = cur.weeks
            .filter((w) => w.id !== weekId)
            .map((w, i) => ({ ...w, week_index: i + 1, starts_on: addDaysISO(startDate, i * 7) }))
          return {
            weeks: weeksNext,
            sessions: cur.sessions.filter((s) => s.week_id !== weekId),
          }
        })
      },
      onWeekFocus: (weekId: string, focus: string) => {
        touchedRef.current = true
        setAgenda((cur) => ({
          ...cur,
          weeks: cur.weeks.map((w) => (w.id === weekId ? { ...w, focus: focus.trim() || null } : w)),
        }))
      },
    }),
    [startDate, weeks.length],
  )

  function patchOpenSession(patch: SessionPatch) {
    if (!openSessionId) return
    touchedRef.current = true
    setAgenda((cur) => ({
      ...cur,
      sessions: cur.sessions.map((s) => (s.id === openSessionId ? { ...s, ...patch } : s)),
    }))
  }

  function deleteOpenSession() {
    if (!openSessionId) return
    touchedRef.current = true
    setAgenda((cur) => ({ ...cur, sessions: cur.sessions.filter((s) => s.id !== openSessionId) }))
    setOpenSessionId(null)
  }

  // ── Crear ──────────────────────────────────────────────────────────────────

  const canCreate = Boolean(vertical) && (mode === 'block' || hasEvent) && !submitting
  const missingHint = !vertical
    ? 'Elegí la disciplina para crear el programa.'
    : mode === 'event' && !hasEvent
      ? 'Elegí un evento del catálogo o cargá uno propio.'
      : null

  function handleSubmit() {
    if (!vertical || !canCreate) return
    let event: EditorEvent = { kind: 'none' }
    if (mode === 'event') {
      if (selectedEvent) event = { kind: 'catalog', id: selectedEvent.id, date: selectedEvent.event_date }
      else if (customOpen && customDate)
        event = {
          kind: 'custom',
          name: customName.trim() || 'Evento propio',
          date: customDate,
          city: customCity.trim(),
        }
    }
    const plan: PlanWeekInput[] = weeks.map((w) => ({
      week_index: w.week_index,
      phase: w.phase,
      focus: w.focus,
      sessions: sessions
        .filter((s) => s.week_id === w.id)
        .map((s) => ({
          title: s.title,
          session_type: s.session_type,
          intensity: s.intensity,
          order_index: s.order_index,
          day_of_week: s.day_of_week,
          routine_id: s.routine_id,
          notes: s.notes,
        })),
    }))
    onSubmit({
      name: name.trim() || defaultName,
      vertical,
      objective: objective.trim() || null,
      // La agenda manda: si el coach agregó o quitó semanas, esa es la duración real.
      durationWeeks: weeks.length || effectiveDuration,
      startDate,
      athleteIds,
      event,
      plan,
    })
  }

  const inputCls =
    'h-11 w-full rounded-xl border border-[#E5E5E5] bg-white px-3 text-[14px] text-[#0A0A0A] outline-none focus:border-[#2a6b4a]'
  const totalSessions = sessions.length

  return (
    <div className="flex w-full flex-col gap-4 p-5 pb-12 md:p-6" style={font}>
      {/* ── Header: nombre + CTA arriba a la derecha ─────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] font-bold text-[#0A0A0A]">
              {base ? 'Nuevo programa con base de Blox AI' : 'Nuevo programa'}
            </h1>
            {base && <BloxAIBadge />}
          </div>
          <p className="mt-1 text-[13px] text-[#525252]">
            {base
              ? 'Estructura generada por Blox AI. Editála libremente antes de crear.'
              : 'Definí el marco y armá la agenda a tu criterio.'}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-1.5 sm:items-end">
          <button
            type="button"
            disabled={!canCreate}
            onClick={handleSubmit}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-[background,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? (
              <IconLoader2 className="size-4 animate-spin" />
            ) : (
              <IconCheck className="size-4" strokeWidth={2.5} />
            )}
            Crear programa
          </button>
          {missingHint && <p className="text-[11px] text-[#737373]">{missingHint}</p>}
        </div>
      </div>

      {/* ── Configuración ────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-[#E5E5E5] bg-white p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[12px] font-bold text-[#0A0A0A]">Nombre del programa</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={defaultName}
              className={inputCls}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[12px] font-bold text-[#0A0A0A]">
              Objetivo <span className="font-normal text-[#737373]">— opcional</span>
            </span>
            <input
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="Ej: HYROX Buenos Aires sub 1h20"
              className={inputCls}
            />
          </label>
        </div>

        {/* Disciplina: strip de base o chips */}
        <div className="mt-4">
          <span className="mb-1.5 block text-[12px] font-bold text-[#0A0A0A]">Disciplina</span>
          {base ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#f7fcf9] p-3 ring-1 ring-[#E5E5E5]">
              <BloxAIBadge />
              <p className="text-[13px] font-semibold text-[#0A0A0A]">
                Base {verticalFor(base).label} · {effectiveDuration} semanas
              </p>
              <button
                type="button"
                onClick={onChangeBase}
                className="ml-auto text-[12px] font-bold text-[#2a6b4a] hover:underline"
              >
                Cambiar base
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {VERTICALS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => applyVertical(v.id)}
                  className={cn(
                    'h-10 rounded-xl border px-3.5 text-[13px] font-bold transition-[border-color]',
                    vertical === v.id
                      ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#0A0A0A]'
                      : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#cfd8cf]',
                  )}
                >
                  {v.shortLabel}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Marco temporal */}
        <div className="mt-4 grid gap-3 lg:grid-cols-[auto_1fr]">
          <div>
            <span className="mb-1.5 block text-[12px] font-bold text-[#0A0A0A]">Modalidad</span>
            <div className="grid grid-cols-2 gap-2">
              <ModeChip
                active={mode === 'event'}
                icon={IconFlag}
                title="Preparación para un evento"
                subtitle="La fecha define la periodización."
                onClick={() => setMode('event')}
              />
              <ModeChip
                active={mode === 'block'}
                icon={IconCalendarStats}
                title="Por bloques"
                subtitle="Duración fija, sin fecha objetivo."
                onClick={() => setMode('block')}
              />
            </div>
          </div>

          <div className="min-w-0">
            {mode === 'event' ? (
              <div>
                <span className="mb-1.5 block text-[12px] font-bold text-[#0A0A0A]">Evento objetivo</span>
                {customOpen ? (
                  <div className="rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] p-3">
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <label className="block">
                        <span className="mb-1 block text-[12px] font-bold text-[#0A0A0A]">Nombre del evento</span>
                        <input
                          value={customName}
                          onChange={(e) => setCustomName(e.target.value)}
                          className={inputCls}
                          placeholder="Throwdown del box"
                        />
                      </label>
                      <label className="block">
                        <span className="mb-1 block text-[12px] font-bold text-[#0A0A0A]">Fecha</span>
                        <input
                          type="date"
                          value={customDate}
                          min={startDate}
                          onChange={(e) => setCustomDate(e.target.value)}
                          className={inputCls}
                        />
                      </label>
                      <label className="block sm:col-span-2">
                        <span className="mb-1 block text-[12px] font-bold text-[#0A0A0A]">
                          Ciudad <span className="font-normal text-[#737373]">— opcional</span>
                        </span>
                        <input
                          value={customCity}
                          onChange={(e) => setCustomCity(e.target.value)}
                          className={inputCls}
                          placeholder="Buenos Aires"
                        />
                      </label>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCustomOpen(false)}
                      className="mt-2 text-[12px] font-bold text-[#525252] hover:text-[#0A0A0A]"
                    >
                      Volver al catálogo
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <select
                      value={catalogEventId ?? ''}
                      onChange={(e) => setCatalogEventId(e.target.value || null)}
                      className={cn(inputCls, 'font-semibold')}
                    >
                      <option value="">Elegí un evento del catálogo…</option>
                      {verticalEvents.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name} · {dateLabel(e.event_date)} · en {daysUntil(e.event_date)} días
                        </option>
                      ))}
                    </select>
                    {selectedEvent && (
                      <p className="flex items-center gap-1.5 rounded-lg bg-[#f0f9f4] px-3 py-2 text-[12px] font-semibold text-[#2a6b4a]">
                        <IconCalendarEvent className="size-4" strokeWidth={2} />
                        {selectedEvent.name} · {dateLabel(selectedEvent.event_date)} → programa de{' '}
                        {weeksUntil(selectedEvent.event_date)} semanas
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setCustomOpen(true)
                        setCatalogEventId(null)
                      }}
                      className="text-[12px] font-bold text-[#2a6b4a] hover:underline"
                    >
                      Cargar un evento propio
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <span className="mb-1.5 block text-[12px] font-bold text-[#0A0A0A]">Duración</span>
                  <div className="flex flex-wrap gap-2">
                    {(vertical ? verticalFor(vertical).weekOptions : [6, 8, 10, 12]).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => applyDuration(w)}
                        className={cn(
                          'h-11 rounded-xl border px-3.5 text-[13px] font-bold transition-[border-color]',
                          durationWeeks === w
                            ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#0A0A0A]'
                            : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#cfd8cf]',
                        )}
                      >
                        {w} sem
                      </button>
                    ))}
                  </div>
                </div>
                <label className="block">
                  <span className="mb-1.5 block text-[12px] font-bold text-[#0A0A0A]">Fecha de inicio</span>
                  <input
                    type="date"
                    value={startDate}
                    min={todayISO()}
                    onChange={(e) => applyStartDate(e.target.value)}
                    className={inputCls}
                  />
                </label>
              </div>
            )}
          </div>
        </div>

        {/* Resumen del marco */}
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-[#f0f9f4] p-3 text-[13px] font-semibold text-[#2a6b4a]">
          <IconCalendarStats className="size-4" strokeWidth={2} />
          Programa de {effectiveDuration} semanas · comienza el {dateLabel(startDate)}
          {totalSessions > 0 && <span className="text-[#525252]">· {totalSessions} sesiones</span>}
          {athleteIds.length > 0 && (
            <span className="text-[#525252]">
              · {athleteIds.length} {athleteIds.length === 1 ? 'atleta' : 'atletas'}
            </span>
          )}
        </div>

        {/* Confirmación al achicar con contenido */}
        {truncatePending != null && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#f3d9b1] bg-[#fffbeb] p-3 text-[13px] text-[#92400e]">
            <p className="min-w-0 flex-1 font-semibold">
              Las semanas {truncatePending + 1} en adelante tienen sesiones cargadas. ¿Las quitamos?
            </p>
            <button
              type="button"
              onClick={confirmTruncate}
              className="h-8 rounded-lg bg-[#92400e] px-3 text-[12px] font-bold text-white"
            >
              Quitar semanas
            </button>
            <button
              type="button"
              onClick={() => {
                setTruncatePending(null)
                setDurationWeeks(weeks.length)
              }}
              className="h-8 rounded-lg border border-[#f3d9b1] bg-white px-3 text-[12px] font-bold text-[#92400e]"
            >
              Conservar
            </button>
          </div>
        )}
      </div>

      {/* ── Atletas ──────────────────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-[#E5E5E5] bg-white">
        <button
          type="button"
          onClick={() => setAthletesOpen((o) => !o)}
          className="flex w-full items-center gap-2 p-4 text-left sm:px-5"
          aria-expanded={athletesOpen}
        >
          <span className="text-[15px] font-bold text-[#0A0A0A]">Atletas</span>
          <span className="rounded-full bg-[#f0f9f4] px-2.5 py-0.5 text-[12px] font-bold text-[#2a6b4a]">
            {athleteIds.length}
          </span>
          <span className="min-w-0 flex-1 truncate text-[12px] text-[#737373]">
            {athleteIds.length === 0
              ? 'Todavía sin atletas asignados — podés sumarlos ahora o después.'
              : clients
                  .filter((c) => athleteIds.includes(c.id))
                  .map((c) => c.name.split(' ')[0])
                  .join(', ')}
          </span>
          <IconChevronDown
            className={cn('size-4 shrink-0 text-[#737373] transition-transform', !athletesOpen && '-rotate-90')}
            strokeWidth={2.5}
          />
        </button>
        {athletesOpen && (
          <div className="border-t border-[#E5E5E5] p-4 sm:px-5">
            <AthletePicker
              clients={clients}
              selected={athleteIds}
              onToggle={(id) =>
                setAthleteIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))
              }
              onAddNew={() => setDrawerOpen(true)}
            />
          </div>
        )}
      </div>

      {/* ── Agenda ───────────────────────────────────────────────────────────── */}
      <div>
        <div className="mb-2 flex items-center gap-2">
          <h2 className="text-[15px] font-bold text-[#0A0A0A]">Agenda</h2>
          <p className="text-[12px] text-[#737373]">
            Tocá una sesión para editarla, o agregá sesiones en cada día.
          </p>
        </div>
        <ProgramaAgenda
          weeks={weeks}
          sessions={sessions}
          routines={routines}
          callbacks={agendaCallbacks}
        />
      </div>

      {/* Sheet de sesión (estado local) */}
      {openSession && (
        <SessionSheet
          session={openSession}
          week={openSessionWeek}
          routines={routines}
          loadFullRoutine={(id) => getFullRoutine(supabase, id)}
          onClose={() => setOpenSessionId(null)}
          onPatch={patchOpenSession}
          onDelete={deleteOpenSession}
          onLinkRoutine={(routineId) => patchOpenSession({ routine_id: routineId } as SessionPatch)}
        />
      )}

      {/* Alta canónica de atleta */}
      <NewClientDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSaved={(client) => {
          setDrawerOpen(false)
          onClientCreated(client)
          setAthleteIds((cur) => (cur.includes(client.id) ? cur : [...cur, client.id]))
        }}
      />
    </div>
  )
}

// ── Piezas ───────────────────────────────────────────────────────────────────

function ModeChip({
  active,
  icon: Icon,
  title,
  subtitle,
  onClick,
}: {
  active: boolean
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  title: string
  subtitle: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'w-full min-w-[150px] rounded-xl border p-3 text-left transition-[border-color,transform] active:scale-[0.99]',
        active ? 'border-[#2a6b4a] bg-[#f0f9f4]' : 'border-[#E5E5E5] bg-white hover:border-[#cfd8cf]',
      )}
    >
      <Icon className={cn('size-5', active ? 'text-[#2a6b4a]' : 'text-[#737373]')} strokeWidth={2} />
      <p className="mt-1.5 text-[13px] font-bold leading-snug text-[#0A0A0A]">{title}</p>
      <p className="mt-0.5 text-[11px] leading-snug text-[#525252]">{subtitle}</p>
    </button>
  )
}

function AthletePicker({
  clients,
  selected,
  onToggle,
  onAddNew,
}: {
  clients: ClientRow[]
  selected: string[]
  onToggle: (id: string) => void
  onAddNew: () => void
}) {
  const [query, setQuery] = React.useState('')
  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? clients.filter((c) => c.name.toLowerCase().includes(q)) : clients
  }, [clients, query])

  return (
    <div>
      <button
        type="button"
        onClick={onAddNew}
        className="flex w-full items-center gap-2 rounded-xl border border-dashed border-[#D5DAD2] bg-white p-3 text-[13px] font-bold text-[#2a6b4a] transition-colors hover:border-[#2a6b4a]"
      >
        <IconUserPlus className="size-4" strokeWidth={2} />
        Agregar atleta
      </button>

      {clients.length > 8 && (
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar atleta…"
          className="mt-3 h-11 w-full rounded-xl border border-[#E5E5E5] bg-white px-3 text-[14px] outline-none focus:border-[#2a6b4a]"
        />
      )}

      <div className="mt-3 max-h-[300px] space-y-1.5 overflow-auto">
        {clients.length === 0 ? (
          <p className="rounded-lg bg-[#FAFAFA] p-4 text-[13px] text-[#737373]">
            Todavía no tenés atletas cargados. Agregá el primero para asignarle el programa.
          </p>
        ) : (
          filtered.map((client) => {
            const checked = selected.includes(client.id)
            return (
              <button
                key={client.id}
                type="button"
                onClick={() => onToggle(client.id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-[border-color]',
                  checked ? 'border-[#2a6b4a] bg-[#f0f9f4]' : 'border-[#E5E5E5] bg-white hover:border-[#cfd8cf]',
                )}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-[12px] font-bold text-[#2a6b4a] ring-1 ring-[#E5E5E5]">
                  {initials(client.name)}
                </span>
                <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[#0A0A0A]">
                  {client.name}
                </span>
                <span
                  className={cn(
                    'flex size-5 items-center justify-center rounded-md border',
                    checked ? 'border-[#2a6b4a] bg-[#2a6b4a] text-white' : 'border-[#D5DAD2] text-transparent',
                  )}
                >
                  <IconCheck className="size-3.5" strokeWidth={3} />
                </span>
              </button>
            )
          })
        )}
      </div>
    </div>
  )
}
