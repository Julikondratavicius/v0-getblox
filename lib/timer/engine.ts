// ════════════════════════════════════════════════════════════════════════════
// Cronómetro — el motor.
//
// Funciones puras: TimerSpec → Timeline, y (Timeline, elapsedMs) → posición.
// Sin React, sin DOM, sin `Date.now()` adentro. Todo lo que entra es explícito,
// así que esto se testea sin montar nada y se puede correr en el server.
//
// REGLA DE ORO: el tiempo transcurrido SIEMPRE se recibe de afuera, calculado
// contra un `startedAt` absoluto. Nunca acumulamos ticks — un setInterval que
// suma 1s por vuelta se atrasa con el throttling del navegador y se congela con
// la pantalla bloqueada. Ver docs/cronometros.md §2.
// ════════════════════════════════════════════════════════════════════════════

import type {
  Cue,
  TimerPosition,
  TimerSegment,
  TimerSpec,
  Timeline,
} from './types'

/** Tope duro de rondas para modos abiertos (death by no tiene fin teórico). */
const MAX_ROUNDS = 60

/** Segmentos más cortos que esto no reciben tick-tick de los últimos 3s. */
const MIN_SEC_FOR_COUNT_IN = 5

const COUNT_IN_MS = 3_000

// ── Construcción de la línea de tiempo ──────────────────────────────────────

type SegmentDraft = Omit<TimerSegment, 'index' | 'startMs'>

/**
 * Expande un spec a la lista de segmentos concretos.
 *
 * El resultado es lo que dibuja la pantalla, lo que suena y lo que ve el coach
 * en el preview del builder. Una sola fuente de verdad para los tres.
 */
export function buildTimeline(spec: TimerSpec): Timeline {
  const drafts: SegmentDraft[] = []

  const prepareSec = Math.max(0, spec.prepareSec ?? 0)
  // El descanso entre series arranca al toque: nadie quiere una cuenta atrás
  // antes de descansar.
  if (prepareSec > 0 && spec.mode !== 'rest') {
    drafts.push({
      kind: 'prepare',
      round: null,
      durationMs: prepareSec * 1000,
      label: 'Preparate',
    })
  }

  const rounds = clampRounds(spec.rounds)
  const workMs = Math.max(0, spec.workSec ?? 0) * 1000
  const restMs = Math.max(0, spec.restSec ?? 0) * 1000
  const totalMs = Math.max(0, spec.totalSec ?? 0) * 1000

  switch (spec.mode) {
    case 'stopwatch':
      drafts.push({ kind: 'open', round: null, durationMs: null, label: 'En marcha' })
      break

    case 'for_time':
      // Sin cap, corre abierto hasta que el atleta lo corta.
      drafts.push({
        kind: totalMs > 0 ? 'work' : 'open',
        round: null,
        durationMs: totalMs > 0 ? totalMs : null,
        label: 'En marcha',
      })
      break

    case 'countdown':
    case 'amrap':
      drafts.push({ kind: 'work', round: null, durationMs: totalMs, label: 'Trabajo' })
      break

    case 'rest':
      drafts.push({ kind: 'rest', round: null, durationMs: totalMs, label: 'Descanso' })
      break

    case 'emom':
      for (let r = 1; r <= rounds; r++) {
        drafts.push({ kind: 'work', round: r, durationMs: workMs, label: 'Trabajo' })
      }
      break

    case 'intervals':
      for (let r = 1; r <= rounds; r++) {
        drafts.push({ kind: 'work', round: r, durationMs: workMs, label: 'Trabajo' })
        // El descanso de la última ronda no se agenda: cuando terminás la
        // última serie, terminaste. Descansar 10s mirando la pantalla es ruido.
        if (restMs > 0 && r < rounds) {
          drafts.push({ kind: 'rest', round: r, durationMs: restMs, label: 'Descanso' })
        }
      }
      break

    case 'death_by': {
      const startReps = Math.max(1, spec.startReps ?? 1)
      const step = Math.max(1, spec.repsStep ?? 1)
      for (let r = 1; r <= rounds; r++) {
        drafts.push({
          kind: 'work',
          round: r,
          durationMs: workMs,
          label: 'Trabajo',
          targetReps: startReps + (r - 1) * step,
        })
      }
      break
    }
  }

  // Un spec incompleto (ej: EMOM sin intervalo) no puede producir una timeline
  // vacía o de duración cero: la pantalla quedaría trabada en 0:00 sin explicar
  // nada. Caemos a cronómetro libre, que siempre es usable.
  const usable = drafts.filter((d) => d.durationMs === null || d.durationMs > 0)
  if (usable.length === 0) {
    usable.push({ kind: 'open', round: null, durationMs: null, label: 'En marcha' })
  }

  const segments = indexSegments(usable)
  const last = segments[segments.length - 1]!

  // Death by no tiene final: seguís hasta que no llegás. Las 60 rondas son un
  // tope técnico para no armar un array infinito, NO una promesa que le
  // hacemos al atleta. Por eso no mostramos ni "de 60" ni un total de 60:10 —
  // decirle eso es mentirle sobre lo que va a hacer.
  const boundless = spec.mode === 'death_by'
  const openEnded = boundless || segments.some((s) => s.durationMs === null)

  return {
    spec,
    segments,
    totalMs: openEnded ? null : last.startMs + (last.durationMs ?? 0),
    totalRounds: !boundless && rounds > 0 && hasRounds(spec.mode) ? rounds : null,
    countsUp: spec.mode === 'stopwatch' || spec.mode === 'for_time',
    countsRounds:
      spec.mode === 'amrap' || spec.mode === 'for_time' || spec.mode === 'stopwatch',
  }
}

function indexSegments(drafts: SegmentDraft[]): TimerSegment[] {
  let cursor = 0
  return drafts.map((d, index) => {
    const seg: TimerSegment = { ...d, index, startMs: cursor }
    cursor += d.durationMs ?? 0
    return seg
  })
}

function hasRounds(mode: TimerSpec['mode']): boolean {
  return mode === 'emom' || mode === 'intervals' || mode === 'death_by'
}

function clampRounds(rounds: number | undefined): number {
  if (!rounds || rounds < 1) return 1
  return Math.min(Math.floor(rounds), MAX_ROUNDS)
}

// ── Resolución de la posición ───────────────────────────────────────────────

/**
 * Dónde está el timer a los `elapsedMs` de haber arrancado.
 *
 * Se llama en cada frame con el elapsed recalculado desde `startedAt`. Es una
 * función pura: el mismo elapsed devuelve siempre lo mismo, así que sobrevive
 * sin problema a que la pantalla haya estado apagada 8 minutos.
 */
export function resolveAt(timeline: Timeline, elapsedMs: number): TimerPosition {
  const { segments, totalMs, totalRounds, countsUp } = timeline
  const elapsed = Math.max(0, elapsedMs)

  // Terminado: nos quedamos anclados al último segmento, mostrando su final.
  if (totalMs !== null && elapsed >= totalMs) {
    const last = segments[segments.length - 1]!
    return {
      status: 'done',
      segment: last,
      segmentIndex: last.index,
      segmentElapsedMs: last.durationMs ?? 0,
      segmentRemainingMs: 0,
      totalElapsedMs: totalMs,
      totalRemainingMs: 0,
      displayMs: countsUp ? totalMs : 0,
      round: last.round,
      totalRounds,
      isCountingIn: false,
    }
  }

  const segment = segmentAt(segments, elapsed)
  const segmentElapsedMs = elapsed - segment.startMs
  const segmentRemainingMs =
    segment.durationMs === null ? null : segment.durationMs - segmentElapsedMs

  const inPrepare = segment.kind === 'prepare'

  // Durante la preparación el número siempre es la cuenta atrás, sin importar
  // el modo. Después manda `countsUp`.
  let displayMs: number
  if (inPrepare) {
    displayMs = segmentRemainingMs ?? 0
  } else if (countsUp) {
    // El cronómetro arranca en cero cuando termina la preparación, no antes.
    displayMs = elapsed - firstNonPrepareStart(segments)
  } else {
    displayMs = segmentRemainingMs ?? segmentElapsedMs
  }

  const isCountingIn =
    segmentRemainingMs !== null &&
    segmentRemainingMs <= COUNT_IN_MS &&
    (segment.durationMs ?? 0) >= MIN_SEC_FOR_COUNT_IN * 1000

  return {
    status: inPrepare ? 'prepare' : 'running',
    segment,
    segmentIndex: segment.index,
    segmentElapsedMs,
    segmentRemainingMs,
    totalElapsedMs: elapsed,
    totalRemainingMs: totalMs === null ? null : totalMs - elapsed,
    displayMs: Math.max(0, displayMs),
    round: segment.round,
    totalRounds,
    isCountingIn,
  }
}

function segmentAt(segments: TimerSegment[], elapsed: number): TimerSegment {
  for (const seg of segments) {
    if (seg.durationMs === null) return seg
    if (elapsed < seg.startMs + seg.durationMs) return seg
  }
  return segments[segments.length - 1]!
}

function firstNonPrepareStart(segments: TimerSegment[]): number {
  const seg = segments.find((s) => s.kind !== 'prepare')
  return seg ? seg.startMs : 0
}

/** El offset donde arranca una ronda, para el botón de "saltar". */
export function nextSegmentStart(
  timeline: Timeline,
  fromIndex: number,
): number | null {
  const next = timeline.segments[fromIndex + 1]
  return next ? next.startMs : null
}

// ── Sonidos ─────────────────────────────────────────────────────────────────

/**
 * Todos los beeps del timer, con su offset exacto desde el arranque.
 *
 * Esto es lo que el scheduler pre-agenda en el reloj del AudioContext. Como los
 * cues salen de la timeline (no de un setTimeout), suenan aunque el JavaScript
 * esté congelado con el celular en el bolsillo.
 */
export function buildCueSheet(timeline: Timeline): Cue[] {
  const cues: Cue[] = []

  for (const seg of timeline.segments) {
    if (seg.durationMs === null) continue

    // Tick en los últimos 3 segundos del tramo (solo si el tramo da para eso:
    // en un 10s de Tabata, tres ticks encima del beep es puro ruido).
    if (seg.durationMs >= MIN_SEC_FOR_COUNT_IN * 1000) {
      for (let i = 3; i >= 1; i--) {
        cues.push({ atMs: seg.startMs + seg.durationMs - i * 1000, sound: 'tick' })
      }
    }

    const end = seg.startMs + seg.durationMs
    const isLast = seg.index === timeline.segments.length - 1
    cues.push({ atMs: end, sound: isLast ? 'final' : 'beep' })
  }

  return cues
    .filter((c) => c.atMs >= 0)
    .sort((a, b) => a.atMs - b.atMs)
}

// ── Formato ─────────────────────────────────────────────────────────────────

/** "12:04" · "1:02:33" cuando pasa la hora. Siempre con dos dígitos de segundos. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m)
  return h > 0
    ? `${h}:${mm}:${String(s).padStart(2, '0')}`
    : `${mm}:${String(s).padStart(2, '0')}`
}

/** "20s" · "1:30" · "12 min" — para resúmenes cortos, no para el número grande. */
export function formatDuration(sec: number): string {
  if (sec < 60) return `${sec}s`
  if (sec % 60 === 0) return `${sec / 60} min`
  return formatClock(sec * 1000)
}

/**
 * Resumen de una línea del spec, para el encabezado del reloj y para el widget
 * de la pantalla de bloqueo.
 * Ej: "Tabata · 20s/10s × 8" · "AMRAP 20:00" · "EMOM 12 × 1:00".
 */
export function describeSpec(spec: TimerSpec): string {
  const rounds = clampRounds(spec.rounds)
  switch (spec.mode) {
    case 'stopwatch':
      return 'Cronómetro'
    case 'countdown':
      return `Cuenta atrás ${formatClock((spec.totalSec ?? 0) * 1000)}`
    case 'for_time':
      return spec.totalSec
        ? `For Time · cap ${formatClock(spec.totalSec * 1000)}`
        : 'For Time'
    case 'amrap':
      return `AMRAP ${formatClock((spec.totalSec ?? 0) * 1000)}`
    case 'emom':
      return `EMOM ${rounds} × ${formatDuration(spec.workSec ?? 60)}`
    case 'intervals':
      // Sin pausa no hay barra que poner: "5s × 1", no "5s/0s × 1".
      return spec.restSec
        ? `${formatDuration(spec.workSec ?? 0)}/${formatDuration(spec.restSec)} × ${rounds}`
        : `${formatDuration(spec.workSec ?? 0)} × ${rounds}`
    case 'death_by':
      return `Death by · ${formatDuration(spec.workSec ?? 60)}`
    case 'rest':
      return `Descanso ${formatDuration(spec.totalSec ?? 0)}`
  }
}
