/**
 * Chequeo del motor del cronómetro.
 *
 *   npx tsx scripts/check-timer-engine.ts
 *
 * El motor es lógica pura (TimerSpec → timeline → posición), y es justo el tipo
 * de cosa que se rompe en silencio: un off-by-one en las rondas de un Tabata no
 * tira ningún error, simplemente le arruina el entrenamiento a alguien.
 *
 * El caso central acá es `t=100s`: volver a la app después de tres minutos con
 * la pantalla bloqueada y que el número sea el correcto. Si eso falla, el
 * cronómetro no sirve. Ver docs/cronometros.md §2.
 */

import {
  buildTimeline, resolveAt, buildCueSheet, formatClock, describeSpec,
} from '../lib/timer/engine'
import type { TimerSpec } from '../lib/timer/types'

let failed = 0

function eq(label: string, got: unknown, want: unknown): void {
  const ok = JSON.stringify(got) === JSON.stringify(want)
  if (ok) {
    console.log(`  ✓ ${label}`)
  } else {
    failed++
    console.log(`  ✗ ${label}`)
    console.log(`      esperado: ${JSON.stringify(want)}`)
    console.log(`      obtenido: ${JSON.stringify(got)}`)
  }
}

// ── Tabata 20/10 × 8 con 10s de preparación ─────────────────────────────────
console.log('\nTabata 20/10 × 8 (prep 10s)')
const tabata: TimerSpec = { mode: 'intervals', rounds: 8, workSec: 20, restSec: 10, prepareSec: 10 }
const tl = buildTimeline(tabata)

// prep + 8 trabajos + 7 descansos (el último descanso no se agenda)
eq('cantidad de segmentos', tl.segments.length, 16)
eq('duración total', tl.totalMs, 10_000 + 8 * 20_000 + 7 * 10_000)
eq('rondas', tl.totalRounds, 8)
eq('cuenta para abajo', tl.countsUp, false)

const p0 = resolveAt(tl, 0)
eq('t=0 → preparación', p0.status, 'prepare')
eq('t=0 → muestra 10s', p0.displayMs, 10_000)

const p11 = resolveAt(tl, 11_000)
eq('t=11s → trabajo', p11.segment.kind, 'work')
eq('t=11s → ronda 1', p11.round, 1)
eq('t=11s → quedan 19s', p11.displayMs, 19_000)

const p31 = resolveAt(tl, 31_000)
eq('t=31s → descanso', p31.segment.kind, 'rest')
eq('t=31s → quedan 9s', p31.displayMs, 9_000)

// EL CASO QUE IMPORTA: volver tras 3 minutos de pantalla bloqueada.
// 10s de prep + 3 rondas completas (3 × 30s) = 100s → arranca la ronda 4.
const p100 = resolveAt(tl, 100_000)
eq('t=100s → ronda 4', p100.round, 4)
eq('t=100s → trabajo', p100.segment.kind, 'work')
eq('t=100s → quedan 20s', p100.displayMs, 20_000)

const pEnd = resolveAt(tl, 999_000)
eq('pasado el final → terminado', pEnd.status, 'done')
eq('pasado el final → 0:00', pEnd.displayMs, 0)

// ── EMOM 12 × 1:00 ──────────────────────────────────────────────────────────
console.log('\nEMOM 12 × 1:00 (prep 10s)')
const emom = buildTimeline({ mode: 'emom', rounds: 12, workSec: 60, prepareSec: 10 })
eq('segmentos', emom.segments.length, 13)
eq('duración total', emom.totalMs, 10_000 + 12 * 60_000)

const e5 = resolveAt(emom, 10_000 + 4 * 60_000 + 30_000)
eq('mitad de la ronda 5', e5.round, 5)
eq('quedan 30s', e5.displayMs, 30_000)

// ── Cronómetro libre ────────────────────────────────────────────────────────
console.log('\nCronómetro libre')
const sw = buildTimeline({ mode: 'stopwatch', prepareSec: 0 })
eq('no tiene fin', sw.totalMs, null)
eq('cuenta para arriba', sw.countsUp, true)
eq('a los 90s muestra 1:30', formatClock(resolveAt(sw, 90_000).displayMs), '1:30')
eq('a la hora sigue corriendo', resolveAt(sw, 3_600_000).status, 'running')

// ── For Time: el reloj arranca en 0 DESPUÉS de la preparación ──────────────
console.log('\nFor Time cap 12:00 (prep 10s)')
const ft = buildTimeline({ mode: 'for_time', totalSec: 720, prepareSec: 10 })
eq('durante la prep muestra la cuenta atrás', resolveAt(ft, 2_000).displayMs, 8_000)
eq('al terminar la prep arranca en 0', resolveAt(ft, 10_000).displayMs, 0)
eq('a los 30s de reloj muestra 0:20', formatClock(resolveAt(ft, 30_000).displayMs), '0:20')

// ── Specs incompletos: el coach que elige un formato y no completa nada ────
console.log('\nSpecs incompletos')
const emomVacio = buildTimeline({ mode: 'emom' })
eq('EMOM sin intervalo cae a cronómetro abierto', emomVacio.totalMs, null)
eq('y sigue siendo usable', emomVacio.segments.length >= 1, true)
eq('intervals sin nada tampoco explota', buildTimeline({ mode: 'intervals' }).segments.length >= 1, true)

// ── Death by: no tiene fin, y no debe fingir que lo tiene ──────────────────
console.log('\nDeath by')
const db = buildTimeline({
  mode: 'death_by', rounds: 999, workSec: 60, startReps: 1, repsStep: 1, prepareSec: 0,
})
eq('rondas topeadas en 60 (tope técnico)', db.segments.length, 60)
eq('la ronda 5 pide 5 reps', db.segments[4]?.targetReps, 5)
// El 60 es nuestro, no del atleta: mostrarle "ronda 1 de 60" o un total de
// 60:00 es prometerle algo que el formato no dice.
eq('no promete una cantidad de rondas', db.totalRounds, null)
eq('no promete un total', db.totalMs, null)
eq('nunca se marca como terminado', resolveAt(db, 30 * 60_000).status, 'running')
eq('en el minuto 3 va la ronda 4', resolveAt(db, 3 * 60_000).round, 4)
eq('y pide 4 reps', resolveAt(db, 3 * 60_000).segment.targetReps, 4)

// ── Hoja de sonidos ────────────────────────────────────────────────────────
console.log('\nSonidos')
const cues = buildCueSheet(tl)
eq('vienen ordenados en el tiempo',
  cues.every((c, i) => i === 0 || c.atMs >= cues[i - 1]!.atMs), true)
eq('el último es el sonido de final', cues[cues.length - 1]?.sound, 'final')
eq('el final cae a los 4:00', cues[cues.length - 1]?.atMs, tl.totalMs)
eq('cada tramo lleva 3 ticks', cues.filter((c) => c.sound === 'tick').length, 16 * 3)
eq('ningún cue en negativo', cues.every((c) => c.atMs >= 0), true)

// ── Formato ────────────────────────────────────────────────────────────────
console.log('\nFormato')
eq('4:00', formatClock(240_000), '4:00')
eq('0:09', formatClock(9_000), '0:09')
eq('pasa a horas', formatClock(3_605_000), '1:00:05')
eq('describe el Tabata', describeSpec(tabata), '20s/10s × 8')
eq('describe el AMRAP', describeSpec({ mode: 'amrap', totalSec: 1200 }), 'AMRAP 20:00')

console.log(failed === 0 ? '\n✅ Motor del cronómetro OK\n' : `\n❌ ${failed} fallas\n`)
process.exit(failed === 0 ? 0 : 1)
