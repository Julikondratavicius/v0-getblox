// ════════════════════════════════════════════════════════════════════════════
// Cronómetro — persistencia local.
//
// Guardamos `startedAt` en epoch, nunca "segundos transcurridos". Con eso el
// timer se reconstruye exacto después de bloquear la pantalla, navegar a otra
// parte de la app o cerrarla y volver 8 minutos más tarde.
//
// Todo local: nada de esto pega a la base. Mismo criterio offline-first que
// usamos en Notas.
// ════════════════════════════════════════════════════════════════════════════

import type { TimerSnapshot, TimerSpec } from './types'
import { normalizeSpec } from './presets'

const SNAPSHOT_KEY = 'blox:timer:snapshot'
const PREFS_KEY    = 'blox:timer:prefs'

/** Snapshots más viejos que esto se descartan: es un timer olvidado. */
const SNAPSHOT_TTL_MS = 6 * 60 * 60 * 1000

function read<T>(key: string): T | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function write(key: string, value: unknown): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch { /* modo privado o cuota llena: el timer anda igual, sin memoria */ }
}

function remove(key: string): void {
  if (typeof window === 'undefined') return
  try { window.localStorage.removeItem(key) } catch { /* noop */ }
}

// ── Snapshot del timer en curso ─────────────────────────────────────────────

export function loadSnapshot(): TimerSnapshot | null {
  const snap = read<TimerSnapshot>(SNAPSHOT_KEY)
  if (!snap || !snap.spec?.mode) return null

  // Un timer que arrancó hace horas no es un timer, es basura.
  if (snap.startedAt && Date.now() - snap.startedAt > SNAPSHOT_TTL_MS) {
    remove(SNAPSHOT_KEY)
    return null
  }

  return {
    ...snap,
    spec: normalizeSpec(snap.spec),
    pausedAccumMs: snap.pausedAccumMs ?? 0,
    rounds: snap.rounds ?? 0,
    laps: Array.isArray(snap.laps) ? snap.laps : [],
  }
}

export function saveSnapshot(snap: TimerSnapshot): void {
  write(SNAPSHOT_KEY, snap)
}

export function clearSnapshot(): void {
  remove(SNAPSHOT_KEY)
}

// ── Preferencias ────────────────────────────────────────────────────────────

export type TimerPrefs = {
  muted: boolean
  /** Mantener la pantalla encendida mientras corre. Consume batería. */
  keepAwake: boolean
}

const DEFAULT_PREFS: TimerPrefs = { muted: false, keepAwake: true }

export function loadPrefs(): TimerPrefs {
  return { ...DEFAULT_PREFS, ...(read<Partial<TimerPrefs>>(PREFS_KEY) ?? {}) }
}

export function savePrefs(prefs: TimerPrefs): void {
  write(PREFS_KEY, prefs)
}

// ── Cálculo del elapsed ─────────────────────────────────────────────────────

/**
 * Cuánto lleva corriendo el timer, en ms, según el snapshot.
 *
 * Esta es LA función que hace que el cronómetro sobreviva a la pantalla
 * bloqueada: no depende de haber estado despierto, solo de dos timestamps.
 */
export function elapsedFrom(snap: TimerSnapshot, now: number = Date.now()): number {
  if (snap.startedAt === null) return 0
  const end = snap.pausedAt ?? now
  return Math.max(0, end - snap.startedAt - snap.pausedAccumMs)
}
