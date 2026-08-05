'use client'

/**
 * Helpers compartidos del calendario del atleta.
 * Reusa la config de tipos del panel del staff (lib/club/calendar-types) para
 * que jugador y cuerpo técnico vean los mismos colores/labels.
 */

import { IconBarbell as Dumbbell, IconTrophy as Trophy, IconBolt as Zap, IconStethoscope as Stethoscope, IconPlane as Plane, IconBuilding as Building2 } from '@tabler/icons-react'
import type { ReactNode } from 'react'
import {
  EVENT_TYPE_LABEL,
  EVENT_TYPE_COLOR,
  type AvailabilityCondition,
  type AvailabilityReason,
  type EventPlanItem,
  type EventType,
} from '@/lib/club/calendar-types'
import { localDateKey } from '@/lib/timezone'

export { EVENT_TYPE_LABEL, EVENT_TYPE_COLOR }
export type { EventType }

/** Forma que devuelve el RPC get_player_calendar. */
export interface PlayerEvent {
  id:          string
  club_id:     string
  squad_id:    string | null
  type:        EventType
  title:       string
  description: string | null
  starts_at:   string
  ends_at:     string | null
  time_tbd:    boolean
  location:      string | null
  meeting_point: string | null
  opponent:    string | null
  is_home:     boolean | null
  competition: string | null
  club_name:   string | null
  squad_name:  string | null
  plan_items:  EventPlanItem[]
  player_id:   string | null
  /** Presente solo en los partidos del flujo de convocatoria nuevo. */
  match_group_id: string | null
  availability_window_days:   number | null
  availability_opens_at:      string | null
  availability_window_opened: boolean | null
  availability_via_link:      boolean | null
  call_up_id: string | null
  availability_declared:    'disponible' | 'no_disponible' | 'duda' | null
  availability_declared_at: string | null
  availability_note:        string | null
  availability_condition:   AvailabilityCondition | null
  availability_reason:      AvailabilityReason | null
  /** Rutina que el staff colgó del evento en el editor del calendario. */
  linked_routine_id:   string | null
  linked_routine_name: string | null
  call_up_status:           'pendiente' | 'convocado' | 'no_convocado' | null
  call_up_decided_at:       string | null
  role:                     'titular' | 'suplente' | null
  status:                   'confirmado' | 'rechazado' | null
  responded_at:             string | null
}

export const EVENT_TYPE_ICON: Record<EventType, ReactNode> = {
  entrenamiento: <Dumbbell    className="size-4" strokeWidth={2} />,
  partido:       <Trophy      className="size-4" strokeWidth={2} />,
  gimnasio:      <Zap         className="size-4" strokeWidth={2} />,
  fisio:         <Stethoscope className="size-4" strokeWidth={2} />,
  viaje:         <Plane       className="size-4" strokeWidth={2} />,
  institucional: <Building2   className="size-4" strokeWidth={2} />,
}

// ── Fechas ───────────────────────────────────────────────────────────────────

const DAY_LABELS   = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const MONTH_LABELS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
}

/** "Hoy", "Mañana" o "Mié 25 jun". */
export function relativeDayLabel(iso: string): string {
  const d = new Date(iso)
  const today = new Date()
  const startOfDay = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diffDays = Math.round((startOfDay(d) - startOfDay(today)) / 86_400_000)

  if (diffDays === 0) return 'Hoy'
  if (diffDays === 1) return 'Mañana'
  if (diffDays === -1) return 'Ayer'
  return `${DAY_LABELS[d.getDay()]} ${d.getDate()} ${MONTH_LABELS[d.getMonth()]}`
}

export function isToday(iso: string): boolean {
  const d = new Date(iso)
  const n = new Date()
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate()
}

/** Agrupa eventos por día (clave YYYY-MM-DD local), preservando orden. */
export function groupByDay(events: PlayerEvent[]): { dayKey: string; iso: string; events: PlayerEvent[] }[] {
  const map = new Map<string, PlayerEvent[]>()
  for (const e of events) {
    const key = localDateKey(e.starts_at)
    const arr = map.get(key)
    if (arr) arr.push(e)
    else map.set(key, [e])
  }
  return Array.from(map.entries()).map(([dayKey, evs]) => ({
    dayKey,
    iso: evs[0]!.starts_at,
    events: evs,
  }))
}
