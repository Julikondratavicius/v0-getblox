'use client'

/**
 * ProgramaAgenda — grilla semana × día de un programa.
 *
 * Componente de presentación, agnóstico del origen de los datos: lo usan
 * tanto el editor (estado local, programa todavía sin persistir) como el
 * detalle (filas reales de Supabase). Toda mutación sale por callbacks.
 *
 * Desktop: cada semana es una fila con 7 columnas de día (referencia visual
 * del calendario de club). Mobile 390px: los días se apilan en vertical y las
 * semanas se colapsan (solo la semana en curso arranca abierta).
 */

import * as React from 'react'
import {
  IconChevronDown,
  IconLink,
  IconPlus,
  IconTrash,
} from '@tabler/icons-react'

import { cn } from '@/lib/utils'
import {
  addDaysISO,
  phaseLabel,
  type Intensity,
  type Phase,
  type SessionType,
} from '@/lib/blox-admin/program-templates'
import type { RoutineRow } from '@/lib/supabase/routinesRepo'
import { IntensityDot, SessionTypeIcon, phaseMeta } from './ui'

// ── Modelo agnóstico (local o persistido) ────────────────────────────────────

export type AgendaWeek = {
  id: string
  week_index: number
  starts_on: string | null
  focus: string | null
  phase: Phase | null
}

export type AgendaSession = {
  id: string
  week_id: string
  title: string
  session_type: SessionType
  intensity: Intensity | null
  day_of_week: number | null
  order_index: number
  routine_id: string | null
  notes: string | null
}

export type AgendaCallbacks = {
  onOpenSession: (session: AgendaSession) => void
  onAddSession: (weekId: string, day: number) => void
  onAddWeek: () => void
  onDeleteWeek: (weekId: string) => void
  onWeekFocus: (weekId: string, focus: string) => void
}

const DAYS = [1, 2, 3, 4, 5, 6, 7] as const

/** "Lun 3 ago" si la semana tiene fecha; "Día N" si el programa es por bloques. */
export function agendaDayLabel(startsOn: string | null, day: number): string {
  if (!startsOn) return `Día ${day}`
  const iso = addDaysISO(startsOn, day - 1)
  const label = new Intl.DateTimeFormat('es-AR', { weekday: 'short', day: 'numeric', month: 'short' }).format(
    new Date(`${iso}T12:00:00`),
  )
  return label.replace(/\.,?/g, '').replace(/^\w/, (c) => c.toUpperCase())
}

export function ProgramaAgenda({
  weeks,
  sessions,
  currentWeek = 0,
  routines,
  callbacks,
}: {
  weeks: AgendaWeek[]
  sessions: AgendaSession[]
  /** Semana en curso (1-based); 0 = ninguna. */
  currentWeek?: number
  routines: RoutineRow[]
  callbacks: AgendaCallbacks
}) {
  const sessionsByWeek = React.useMemo(() => {
    const map = new Map<string, AgendaSession[]>()
    for (const s of sessions) {
      const arr = map.get(s.week_id) ?? []
      arr.push(s)
      map.set(s.week_id, arr)
    }
    for (const arr of map.values()) {
      arr.sort((a, b) => (a.day_of_week ?? 99) - (b.day_of_week ?? 99) || a.order_index - b.order_index)
    }
    return map
  }, [sessions])

  // Colapso por semana: en mobile solo la semana en curso arranca abierta.
  const [collapsed, setCollapsed] = React.useState<Set<string>>(() => new Set())
  const initialized = React.useRef(false)
  React.useEffect(() => {
    if (initialized.current || weeks.length === 0) return
    initialized.current = true
    const isDesktop = window.matchMedia('(min-width: 1024px)').matches
    if (isDesktop) return
    const open = weeks.find((w) => w.week_index === currentWeek) ?? weeks[0]
    setCollapsed(new Set(weeks.filter((w) => w.id !== open?.id).map((w) => w.id)))
  }, [weeks, currentWeek])

  function toggleWeek(id: string) {
    setCollapsed((cur) => {
      const next = new Set(cur)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="space-y-2.5">
      {weeks.map((week) => (
        <WeekBlock
          key={week.id}
          week={week}
          sessions={sessionsByWeek.get(week.id) ?? []}
          isCurrent={week.week_index === currentWeek}
          collapsed={collapsed.has(week.id)}
          onToggle={() => toggleWeek(week.id)}
          routines={routines}
          callbacks={callbacks}
        />
      ))}

      <button
        type="button"
        onClick={() => callbacks.onAddWeek()}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#D5DAD2] bg-white p-3 text-[13px] font-bold text-[#2a6b4a] transition-colors hover:border-[#2a6b4a]"
      >
        <IconPlus className="size-4" strokeWidth={2.5} />
        Agregar semana {weeks.length + 1}
      </button>
    </div>
  )
}

// ── Semana ───────────────────────────────────────────────────────────────────

function WeekBlock({
  week,
  sessions,
  isCurrent,
  collapsed,
  onToggle,
  routines,
  callbacks,
}: {
  week: AgendaWeek
  sessions: AgendaSession[]
  isCurrent: boolean
  collapsed: boolean
  onToggle: () => void
  routines: RoutineRow[]
  callbacks: AgendaCallbacks
}) {
  const [confirmingDelete, setConfirmingDelete] = React.useState(false)
  const unscheduled = sessions.filter((s) => s.day_of_week == null)

  return (
    <div
      className={cn(
        'rounded-xl border',
        isCurrent ? 'border-[#2a6b4a] bg-[#f7fcf9]' : 'border-[#E5E5E5] bg-white',
      )}
    >
      {/* Header de la semana */}
      <div className="flex flex-wrap items-center gap-2 px-3.5 pt-3">
        <button
          type="button"
          onClick={onToggle}
          className="flex min-h-11 items-center gap-2 text-left lg:min-h-0"
          aria-expanded={!collapsed}
        >
          <IconChevronDown
            className={cn('size-4 text-[#737373] transition-transform', collapsed && '-rotate-90')}
            strokeWidth={2.5}
          />
          <span className="text-[14px] font-bold text-[#0A0A0A]">Semana {week.week_index}</span>
        </button>
        {isCurrent && (
          <span className="rounded-full bg-[#2a6b4a] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
            En curso
          </span>
        )}
        {week.phase && (
          <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-bold', phaseMeta(week.phase).className)}>
            {phaseLabel(week.phase)}
          </span>
        )}
        <div className="min-w-0 flex-1" />
        {confirmingDelete ? (
          <div className="flex w-full items-center justify-end gap-1.5 lg:w-auto">
            <button
              type="button"
              onClick={() => {
                setConfirmingDelete(false)
                callbacks.onDeleteWeek(week.id)
              }}
              className="h-11 rounded-lg bg-[#b91c1c] px-3 text-[12px] font-bold text-white lg:h-7 lg:px-2.5 lg:text-[11px]"
            >
              Borrar semana
            </button>
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="h-11 rounded-lg border border-[#E5E5E5] bg-white px-3 text-[12px] font-bold text-[#525252] lg:h-7 lg:px-2.5 lg:text-[11px]"
            >
              Cancelar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            aria-label="Borrar semana"
            className="flex size-11 items-center justify-center rounded-lg text-[#737373] transition-colors hover:bg-[#fef2f2] hover:text-[#b91c1c] lg:size-7"
          >
            <IconTrash className="size-4" strokeWidth={2} />
          </button>
        )}
      </div>

      {!collapsed && (
        <div className="px-3.5 pb-3.5">
          {/* Foco de la semana: editable inline, guarda al salir del campo */}
          <input
            key={`focus-${week.id}`}
            defaultValue={week.focus ?? ''}
            onBlur={(e) => {
              if (e.target.value !== (week.focus ?? '')) callbacks.onWeekFocus(week.id, e.target.value)
            }}
            placeholder="Foco de la semana…"
            className="mt-1.5 h-11 w-full rounded-lg border border-transparent bg-transparent px-2 text-[16px] text-[#525252] outline-none transition-colors placeholder:text-[#B3BAB4] hover:border-[#E5E5E5] focus:border-[#2a6b4a] focus:bg-white lg:h-8 lg:px-1 lg:text-[12px]"
          />

          {/* Bandeja de sesiones sin día (datos previos a la migración) */}
          {unscheduled.length > 0 && (
            <div className="mb-2 mt-1 rounded-lg border border-dashed border-[#D5DAD2] bg-[#FAFAFA] p-2">
              <p className="px-1 pb-1 text-[10px] font-bold uppercase tracking-wide text-[#737373]">
                Sin día asignado
              </p>
              <div className="flex flex-wrap gap-1.5">
                {unscheduled.map((s) => (
                  <SessionCard key={s.id} session={s} routines={routines} onOpen={callbacks.onOpenSession} />
                ))}
              </div>
            </div>
          )}

          {/* Grilla de días: 7 columnas en desktop, apiladas en mobile */}
          <div className="mt-1 grid grid-cols-1 gap-1.5 lg:grid-cols-7">
            {DAYS.map((day) => (
              <DayCell
                key={day}
                day={day}
                label={agendaDayLabel(week.starts_on, day)}
                sessions={sessions.filter((s) => s.day_of_week === day)}
                routines={routines}
                onOpen={callbacks.onOpenSession}
                onAdd={() => callbacks.onAddSession(week.id, day)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Día ──────────────────────────────────────────────────────────────────────

function DayCell({
  day,
  label,
  sessions,
  routines,
  onOpen,
  onAdd,
}: {
  day: number
  label: string
  sessions: AgendaSession[]
  routines: RoutineRow[]
  onOpen: (s: AgendaSession) => void
  onAdd: () => void
}) {
  const empty = sessions.length === 0
  return (
    <div
      className={cn(
        'group flex min-h-[44px] flex-row items-center gap-1.5 rounded-lg border p-1.5 lg:min-h-[96px] lg:flex-col lg:items-stretch',
        empty ? 'border-dashed border-[#EAEDE9] bg-[#FCFDFB]' : 'border-[#E5E5E5] bg-white',
      )}
    >
      <p className="w-16 shrink-0 px-0.5 text-[10px] font-bold uppercase tracking-wide text-[#737373] lg:w-auto">
        {label}
      </p>
      <div className="flex min-w-0 flex-1 flex-row flex-wrap gap-1 lg:flex-col lg:flex-nowrap">
        {sessions.map((s) => (
          <SessionCard key={s.id} session={s} routines={routines} onOpen={onOpen} />
        ))}
      </div>
      <button
        type="button"
        onClick={onAdd}
        aria-label={`Agregar sesión el día ${day}`}
        className={cn(
          'flex h-11 shrink-0 items-center justify-center gap-1 rounded-md text-[11px] font-bold text-[#737373] transition-colors hover:bg-[#f0f9f4] hover:text-[#2a6b4a] lg:mt-auto lg:h-7',
          empty ? 'w-11 lg:w-full' : 'w-11 lg:w-full lg:opacity-0 lg:transition-opacity lg:group-hover:opacity-100',
        )}
      >
        <IconPlus className="size-3.5" strokeWidth={2.5} />
        <span className={cn('hidden', empty && 'lg:inline')}>Sesión</span>
      </button>
    </div>
  )
}

// ── Sesión ───────────────────────────────────────────────────────────────────

function SessionCard({
  session,
  routines,
  onOpen,
}: {
  session: AgendaSession
  routines: RoutineRow[]
  onOpen: (s: AgendaSession) => void
}) {
  const linked = session.routine_id
    ? routines.find((r) => r.id === session.routine_id)?.name ?? 'Rutina'
    : null
  return (
    <button
      type="button"
      onClick={() => onOpen(session)}
      className="flex min-h-11 w-full min-w-0 items-center gap-1.5 rounded-md border border-[#E5E5E5] bg-white px-2 py-1.5 text-left transition-[border-color,transform] hover:border-[#2a6b4a] active:scale-[0.99] lg:min-h-0"
    >
      <IntensityDot intensity={session.intensity} />
      <SessionTypeIcon type={session.session_type} className="size-3.5 shrink-0 text-[#2a6b4a]" />
      <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-[#0A0A0A]">
        {session.title}
      </span>
      {linked && <IconLink className="size-3 shrink-0 text-[#2a6b4a]" strokeWidth={2.25} />}
    </button>
  )
}
