// BLOX — Programas · motor de plantillas (capa pura, sin React)
//
// Define las verticales, la gramática de fases (base → build → peak → deload →
// taper → race) y genera el esqueleto semanal que el coach ajusta después.
// Lo consumen tanto el repo (para persistir semanas/sesiones al crear) como el
// wizard (para previsualizar la estructura antes de confirmar).

export type ProgramVertical =
  | 'hybrid_performance'
  | 'hyrox'
  | 'crossfit'
  | 'running'
  | 'strength'
  | 'return_to_play'
  | 'gym_challenge'

export type ProgramStatus = 'draft' | 'active' | 'completed' | 'archived'
export type Readiness = 'green' | 'yellow' | 'red'

export type SessionType =
  | 'strength'
  | 'running'
  | 'hybrid'
  | 'skill'
  | 'recovery'
  | 'test'
  | 'competition'
  | 'rest'

export type Intensity = 'low' | 'medium' | 'high' | 'taper'
export type Phase = 'base' | 'build' | 'peak' | 'deload' | 'taper' | 'race'

export type VerticalDefinition = {
  id: ProgramVertical
  label: string
  shortLabel: string
  description: string
  defaultWeeks: number
  /** Rango sugerido de duración para el wizard. */
  weekOptions: number[]
  /** Sesiones semanales base (se ajustan por fase). */
  weeklyPattern: { title: string; session_type: SessionType; intensity: Intensity }[]
}

export const VERTICALS: VerticalDefinition[] = [
  {
    id: 'hybrid_performance',
    label: 'Hybrid Performance',
    shortLabel: 'Hybrid',
    description: 'Fuerza, running y estaciones con foco en el cuello de botella.',
    defaultWeeks: 12,
    weekOptions: [8, 10, 12, 16],
    weeklyPattern: [
      { title: 'Running Z2', session_type: 'running', intensity: 'medium' },
      { title: 'Fuerza full-body', session_type: 'strength', intensity: 'high' },
      { title: 'Estaciones + compromised running', session_type: 'hybrid', intensity: 'high' },
      { title: 'Intervalos', session_type: 'running', intensity: 'high' },
      { title: 'Recovery + movilidad', session_type: 'recovery', intensity: 'low' },
    ],
  },
  {
    id: 'hyrox',
    label: 'HYROX',
    shortLabel: 'HYROX',
    description: 'Preparación específica por evento, categoría y pacing.',
    defaultWeeks: 12,
    weekOptions: [8, 10, 12, 16],
    weeklyPattern: [
      { title: 'Running Z2', session_type: 'running', intensity: 'medium' },
      { title: 'Fuerza + trineo', session_type: 'strength', intensity: 'high' },
      { title: 'Simulación de estaciones', session_type: 'hybrid', intensity: 'high' },
      { title: 'Compromised running', session_type: 'running', intensity: 'high' },
      { title: 'Recovery + técnica', session_type: 'recovery', intensity: 'low' },
    ],
  },
  {
    id: 'crossfit',
    label: 'CrossFit',
    shortLabel: 'CrossFit',
    description: 'Bloques para Open, competencias internas y benchmarks.',
    defaultWeeks: 8,
    weekOptions: [6, 8, 12],
    weeklyPattern: [
      { title: 'Fuerza', session_type: 'strength', intensity: 'high' },
      { title: 'MetCon', session_type: 'hybrid', intensity: 'high' },
      { title: 'Gimnásticos / skill', session_type: 'skill', intensity: 'medium' },
      { title: 'MetCon largo', session_type: 'hybrid', intensity: 'high' },
      { title: 'Recovery', session_type: 'recovery', intensity: 'low' },
    ],
  },
  {
    id: 'running',
    label: 'Running 10K / 21K',
    shortLabel: 'Running',
    description: 'Volumen, intensidad, taper y estrategia de carrera.',
    defaultWeeks: 10,
    weekOptions: [8, 10, 12, 16],
    weeklyPattern: [
      { title: 'Rodaje Z2', session_type: 'running', intensity: 'medium' },
      { title: 'Series / VO2', session_type: 'running', intensity: 'high' },
      { title: 'Tempo', session_type: 'running', intensity: 'high' },
      { title: 'Fondo largo', session_type: 'running', intensity: 'medium' },
      { title: 'Recovery + fuerza', session_type: 'recovery', intensity: 'low' },
    ],
  },
  {
    id: 'strength',
    label: 'Fuerza / hipertrofia',
    shortLabel: 'Fuerza',
    description: 'Mesociclos con volumen, cargas y control de adherencia.',
    defaultWeeks: 8,
    weekOptions: [6, 8, 10, 12],
    weeklyPattern: [
      { title: 'Tren superior', session_type: 'strength', intensity: 'high' },
      { title: 'Tren inferior', session_type: 'strength', intensity: 'high' },
      { title: 'Full-body + accesorios', session_type: 'strength', intensity: 'medium' },
      { title: 'Recovery', session_type: 'recovery', intensity: 'low' },
    ],
  },
  {
    id: 'return_to_play',
    label: 'Vuelta de lesión',
    shortLabel: 'Vuelta',
    description: 'Progresión simple con alertas de dolor y tolerancia.',
    defaultWeeks: 6,
    weekOptions: [4, 6, 8],
    weeklyPattern: [
      { title: 'Movilidad + activación', session_type: 'recovery', intensity: 'low' },
      { title: 'Fuerza controlada', session_type: 'strength', intensity: 'medium' },
      { title: 'Tolerancia de carga', session_type: 'hybrid', intensity: 'medium' },
      { title: 'Recovery', session_type: 'recovery', intensity: 'low' },
    ],
  },
  {
    id: 'gym_challenge',
    label: 'Desafío de gimnasio',
    shortLabel: 'Desafío',
    description: 'Cohortes internas para retención y comunidad.',
    defaultWeeks: 4,
    weekOptions: [3, 4, 6],
    weeklyPattern: [
      { title: 'Desafío A', session_type: 'hybrid', intensity: 'medium' },
      { title: 'Desafío B', session_type: 'hybrid', intensity: 'medium' },
      { title: 'Desafío C', session_type: 'hybrid', intensity: 'high' },
    ],
  },
]

export function verticalFor(id: ProgramVertical): VerticalDefinition {
  return VERTICALS.find((v) => v.id === id) ?? VERTICALS[0]!
}

// ── Etiquetas ────────────────────────────────────────────────────────────────

export function verticalLabel(id: ProgramVertical): string {
  return verticalFor(id).label
}

export function sessionTypeLabel(type: SessionType): string {
  const map: Record<SessionType, string> = {
    strength: 'Fuerza',
    running: 'Running',
    hybrid: 'Hybrid',
    skill: 'Skill',
    recovery: 'Recovery',
    test: 'Test',
    competition: 'Competencia',
    rest: 'Descanso',
  }
  return map[type]
}

export function statusLabel(status: ProgramStatus): string {
  const map: Record<ProgramStatus, string> = {
    draft: 'Borrador',
    active: 'En curso',
    completed: 'Finalizado',
    archived: 'Archivado',
  }
  return map[status]
}

export function phaseLabel(phase: Phase): string {
  const map: Record<Phase, string> = {
    base: 'Base',
    build: 'Construcción',
    peak: 'Pico',
    deload: 'Descarga',
    taper: 'Taper',
    race: 'Semana de evento',
  }
  return map[phase]
}

// ── Fechas ───────────────────────────────────────────────────────────────────

export function dateLabel(date: string | null): string {
  if (!date) return '—'
  return new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'short' }).format(
    new Date(`${date}T12:00:00`),
  )
}

export function daysUntil(date: string | null): number {
  if (!date) return 0
  const today = new Date()
  const target = new Date(`${date}T12:00:00`)
  today.setHours(0, 0, 0, 0)
  target.setHours(0, 0, 0, 0)
  return Math.ceil((target.getTime() - today.getTime()) / 86_400_000)
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00`)
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * Semana en curso (1-based) dado el inicio y la duración. Antes del inicio → 0.
 * Después del final → duration_weeks.
 */
export function currentWeekOf(startDate: string | null, durationWeeks: number): number {
  if (!startDate) return 0
  const start = new Date(`${startDate}T12:00:00`)
  const today = new Date()
  start.setHours(0, 0, 0, 0)
  today.setHours(0, 0, 0, 0)
  const diffDays = Math.floor((today.getTime() - start.getTime()) / 86_400_000)
  if (diffDays < 0) return 0
  return Math.min(durationWeeks, Math.floor(diffDays / 7) + 1)
}

/**
 * Semanas restantes entre hoy y la fecha objetivo, redondeado hacia arriba.
 * Sirve para el Camino A (evento) donde la duración la fija el calendario.
 */
export function weeksUntil(date: string): number {
  const d = daysUntil(date)
  return Math.max(1, Math.ceil(d / 7))
}

// ── Generador de plan semanal ────────────────────────────────────────────────

export type PlannedSession = {
  title: string
  session_type: SessionType
  intensity: Intensity
  order_index: number
  /** Día 1..7 relativo al inicio de la semana del programa. */
  day_of_week: number
}

/**
 * Distribuye N sesiones en la semana (días 1..7) dejando aire entre estímulos:
 * hasta 5 sesiones queda al menos un día libre hacia el fin de semana.
 */
export function spreadDays(count: number): number[] {
  const presets: Record<number, number[]> = {
    1: [1],
    2: [1, 4],
    3: [1, 3, 5],
    4: [1, 3, 5, 7],
    5: [1, 2, 4, 5, 7],
    6: [1, 2, 3, 4, 5, 6],
    7: [1, 2, 3, 4, 5, 6, 7],
  }
  return presets[Math.min(Math.max(count, 1), 7)] ?? presets[7]!
}

export type PlannedWeek = {
  week_index: number
  phase: Phase
  focus: string
  sessions: PlannedSession[]
}

/**
 * Arma el esqueleto de un programa: N semanas con fase, foco y sesiones tipadas.
 * Reglas:
 *  - Última semana: taper (o race si el programa apunta a un evento).
 *  - Anteúltima en programas ≥ 8 semanas: taper.
 *  - Cada 4ª semana (fuera de taper): deload → baja la intensidad.
 *  - Primer ~35%: base. Las 2 previas al taper: peak. El resto: build.
 */
export function buildProgramPlan(
  vertical: ProgramVertical,
  durationWeeks: number,
  hasEvent: boolean,
): PlannedWeek[] {
  const def = verticalFor(vertical)
  const baseWeeks = Math.max(1, Math.ceil(durationWeeks * 0.35))
  const taperStart = durationWeeks >= 8 ? durationWeeks - 1 : durationWeeks
  const weeks: PlannedWeek[] = []

  for (let week = 1; week <= durationWeeks; week++) {
    let phase: Phase
    if (week === durationWeeks) phase = hasEvent ? 'race' : 'taper'
    else if (week >= taperStart) phase = 'taper'
    else if (week % 4 === 0) phase = 'deload'
    else if (week <= baseWeeks) phase = 'base'
    else if (week >= taperStart - 2) phase = 'peak'
    else phase = 'build'

    weeks.push({
      week_index: week,
      phase,
      focus: focusFor(vertical, phase),
      sessions: sessionsFor(def, phase, hasEvent),
    })
  }
  return weeks
}

function focusFor(vertical: ProgramVertical, phase: Phase): string {
  const generic: Record<Phase, string> = {
    base: 'Construir base aeróbica y patrones de fuerza.',
    build: 'Subir volumen e intensidad específica.',
    peak: 'Máxima carga específica antes de bajar.',
    deload: 'Semana de descarga: recuperar y consolidar.',
    taper: 'Bajar volumen, mantener frescura y afilar.',
    race: 'Activación, logística y descanso hacia el evento.',
  }
  return generic[phase]
}

function sessionsFor(
  def: VerticalDefinition,
  phase: Phase,
  hasEvent: boolean,
): PlannedSession[] {
  if (phase === 'race') {
    const activation: PlannedSession = {
      title: 'Activación pre-evento',
      session_type: 'recovery',
      intensity: 'taper',
      order_index: 0,
      day_of_week: 5,
    }
    const race: PlannedSession = {
      title: hasEvent ? 'Evento' : 'Test de cierre',
      session_type: hasEvent ? 'competition' : 'test',
      intensity: 'high',
      order_index: 1,
      day_of_week: 6,
    }
    return [activation, race]
  }

  // Taper: nos quedamos con las 2-3 sesiones más específicas, intensidad taper.
  if (phase === 'taper') {
    const kept = def.weeklyPattern.filter((s) => s.session_type !== 'recovery').slice(0, 3)
    const days = spreadDays(kept.length)
    return kept.map((s, i) => ({
      ...s,
      intensity: 'taper' as Intensity,
      order_index: i,
      day_of_week: days[i]!,
    }))
  }

  const days = spreadDays(def.weeklyPattern.length)
  return def.weeklyPattern.map((s, i) => {
    let intensity = s.intensity
    // En deload, cualquier estímulo alto baja a medio.
    if (phase === 'deload' && intensity === 'high') intensity = 'medium'
    return { ...s, intensity, order_index: i, day_of_week: days[i]! }
  })
}
