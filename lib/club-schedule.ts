/**
 * Lógica del calendario del club.
 * Días de entrenamiento: lunes, martes, jueves
 * Días de partido: sábado
 */

import type { SessionLogRow } from '@/lib/supabase/sessionLogsRepo'

export type ActivityType = 'training' | 'game'

export type ClubActivityDay = {
  dateStr: string      // 'YYYY-MM-DD' en hora Argentina
  dayOfWeek: number    // 0=dom, 1=lun, 2=mar, 3=mié, 4=jue, 5=vie, 6=sáb
  dayName: string      // 'lunes', 'martes', etc.
  type: ActivityType
  daysAgo: number      // 0 = hoy, 1 = ayer, etc.
}

const TRAINING_DAYS = new Set([1, 2, 4]) // lunes, martes, jueves
const GAME_DAYS = new Set([6])            // sábado

const DAY_NAMES: Record<number, string> = {
  0: 'domingo',
  1: 'lunes',
  2: 'martes',
  3: 'miércoles',
  4: 'jueves',
  5: 'viernes',
  6: 'sábado',
}

/** Fecha/hora actual en GMT-3 (Argentina) */
function getArgentinaDate(): Date {
  const now = new Date()
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000
  return new Date(utcMs - 3 * 60 * 60_000)
}

/** 'YYYY-MM-DD' a partir de un Date en Argentina */
function toDateStr(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function subtractDays(date: Date, n: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() - n)
  return result
}

/**
 * Retorna el día de actividad más reciente del club (hoy o hacia atrás).
 * Busca hasta 5 días para cubrir el caso lunes → jueves previo (4 días de diferencia).
 */
export function getLastClubActivityDay(): ClubActivityDay | null {
  const now = getArgentinaDate()

  for (let daysBack = 0; daysBack <= 5; daysBack++) {
    const date = subtractDays(now, daysBack)
    const dow = date.getDay()

    if (TRAINING_DAYS.has(dow) || GAME_DAYS.has(dow)) {
      return {
        dateStr: toDateStr(date),
        dayOfWeek: dow,
        dayName: DAY_NAMES[dow],
        type: GAME_DAYS.has(dow) ? 'game' : 'training',
        daysAgo: daysBack,
      }
    }
  }
  return null
}

/**
 * Retorna el dateStr en Argentina de un ISO timestamp de Supabase.
 */
function toArgDateStr(isoStr: string): string {
  const utcMs = new Date(isoStr).getTime()
  const argDate = new Date(utcMs - 3 * 60 * 60_000)
  return toDateStr(argDate)
}

/**
 * Verifica si ya hay un RPE registrado para la fecha dada.
 */
export function hasRpeForDate(sessions: SessionLogRow[], dateStr: string): boolean {
  return sessions.some(
    (s) => s.rpe !== null && toArgDateStr(s.logged_at) === dateStr,
  )
}

/**
 * Texto principal de la card RPE según el contexto.
 */
export function getRpeCardTitle(activity: ClubActivityDay): string {
  const { daysAgo, type, dayName } = activity
  if (daysAgo === 0) {
    return type === 'game'
      ? '¿Cómo estuvo el partido de hoy?'
      : '¿Cómo te sentiste en el entrenamiento de hoy?'
  }
  return type === 'game'
    ? `Cargá tu RPE del partido del ${dayName}`
    : `Cargá tu RPE del entrenamiento del ${dayName}`
}
