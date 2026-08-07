'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { buildCueSheet, buildTimeline, resolveAt } from '@/lib/timer/engine'
import { normalizeSpec } from '@/lib/timer/presets'
import {
  clearSnapshot, elapsedFrom, loadPrefs, loadSnapshot,
  pushRecent, savePrefs, saveSnapshot,
} from '@/lib/timer/persist'
import { TimerAudio, vibrate } from '@/lib/timer/audio'
import type {
  TimerPosition, TimerSnapshot, TimerSpec, Timeline,
} from '@/lib/timer/types'

/** Granularidad del re-render. 50ms = anillo fluido sin quemar batería. */
const TICK_MS = 50

export type UseTimerResult = {
  spec: TimerSpec
  timeline: Timeline
  position: TimerPosition
  isIdle: boolean
  isRunning: boolean
  isPaused: boolean
  isDone: boolean
  rounds: number
  laps: number[]
  elapsedMs: number

  load: (spec: TimerSpec) => void
  /** Carga un spec y arranca en el mismo tick. */
  startWith: (spec: TimerSpec) => void
  start: () => void
  pause: () => void
  resume: () => void
  toggle: () => void
  reset: () => void
  skip: () => void
  addRound: () => void
  undoRound: () => void
  lap: () => void

  muted: boolean
  setMuted: (v: boolean) => void
  keepAwake: boolean
  setKeepAwake: (v: boolean) => void
}

function blankSnapshot(spec: TimerSpec): TimerSnapshot {
  return {
    spec: normalizeSpec(spec),
    startedAt: null,
    pausedAt: null,
    pausedAccumMs: 0,
    rounds: 0,
    laps: [],
  }
}

/**
 * El cronómetro entero: estado, reloj, audio y persistencia.
 *
 * El tiempo NUNCA se acumula sumando ticks. Cada frame recalcula
 * `Date.now() - startedAt - pausas`, así que la pantalla puede estar apagada
 * media hora y al volver el número es exacto.
 */
export function useTimer(initialSpec: TimerSpec): UseTimerResult {
  const [snapshot, setSnapshot] = useState<TimerSnapshot>(() => blankSnapshot(initialSpec))
  const [now, setNow] = useState(() => Date.now())
  const [prefs, setPrefs] = useState(() => ({ muted: false, keepAwake: true }))

  const audioRef = useRef<TimerAudio | null>(null)
  if (audioRef.current === null && typeof window !== 'undefined') {
    audioRef.current = new TimerAudio()
  }

  const timeline = useMemo(() => buildTimeline(snapshot.spec), [snapshot.spec])
  const cues = useMemo(() => buildCueSheet(timeline), [timeline])
  const cuesRef = useRef(cues)
  cuesRef.current = cues

  const elapsedMs = elapsedFrom(snapshot, now)
  const rawPosition = useMemo(
    () => resolveAt(timeline, elapsedMs),
    [timeline, elapsedMs],
  )

  const isIdle    = snapshot.startedAt === null
  const isPaused  = snapshot.pausedAt !== null
  const isDone    = !isIdle && rawPosition.status === 'done'
  const isRunning = !isIdle && !isPaused && !isDone

  const position: TimerPosition = useMemo(
    () => (isIdle ? { ...rawPosition, status: 'idle' } : rawPosition),
    [isIdle, rawPosition],
  )

  // ── Hidratación: preferencias + timer en curso ────────────────────────────
  // Se lee en un efecto y no en el initializer del useState para no romper la
  // hidratación (el server no tiene localStorage).
  useEffect(() => {
    setPrefs(loadPrefs())
    const saved = loadSnapshot()
    // Solo pisamos el spec pedido si hay un timer realmente en curso.
    if (saved && saved.startedAt !== null) setSnapshot(saved)
  }, [])

  // ── Persistencia ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (snapshot.startedAt === null) clearSnapshot()
    else saveSnapshot(snapshot)
  }, [snapshot])

  // ── El reloj ──────────────────────────────────────────────────────────────
  // rAF se frena solo cuando la pestaña va a background — que es justo cuando
  // no hay nada que dibujar. El tiempo real lo sigue llevando Date.now().
  useEffect(() => {
    if (!isRunning) return
    let raf = 0
    const loop = () => {
      const t = Math.floor(Date.now() / TICK_MS) * TICK_MS
      // Devolver el mismo valor hace que React saltee el re-render.
      setNow((prev) => (t === prev ? prev : t))
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [isRunning])

  // ── Audio ─────────────────────────────────────────────────────────────────

  const scheduleAudio = useCallback((fromMs: number) => {
    const audio = audioRef.current
    if (!audio) return
    void audio.unlock().then(() => {
      audio.setMuted(prefs.muted)
      audio.schedule(cuesRef.current, fromMs)
    })
  }, [prefs.muted])

  const cancelAudio = useCallback(() => {
    audioRef.current?.cancel()
  }, [])

  useEffect(() => {
    audioRef.current?.setMuted(prefs.muted)
  }, [prefs.muted])

  // Al volver de background: recalcular ya y re-agendar, porque iOS puede haber
  // interrumpido el AudioContext mientras la pantalla estaba bloqueada.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      setNow(Date.now())
      if (isRunning) scheduleAudio(elapsedFrom(snapshot))
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [isRunning, snapshot, scheduleAudio])

  // Vibración en los cambios de segmento (el sonido ya está pre-agendado).
  const lastSegRef = useRef<number>(-1)
  useEffect(() => {
    if (!isRunning) { lastSegRef.current = -1; return }
    if (lastSegRef.current === -1) { lastSegRef.current = position.segmentIndex; return }
    if (position.segmentIndex !== lastSegRef.current) {
      lastSegRef.current = position.segmentIndex
      vibrate('beep')
    }
  }, [isRunning, position.segmentIndex])

  const doneRef = useRef(false)
  useEffect(() => {
    if (isDone && !doneRef.current) {
      doneRef.current = true
      vibrate('final')
    }
    if (!isDone) doneRef.current = false
  }, [isDone])

  useEffect(() => () => { audioRef.current?.dispose() }, [])

  // ── Acciones ──────────────────────────────────────────────────────────────

  const load = useCallback((spec: TimerSpec) => {
    cancelAudio()
    setSnapshot(blankSnapshot(spec))
    setNow(Date.now())
  }, [cancelAudio])

  /**
   * Carga un spec y arranca en el mismo tick.
   *
   * Es el primitivo, y existe por una razón concreta: si hacés `load()` y
   * después `start()`, el useMemo de la timeline todavía no corrió, así que
   * `cuesRef` tiene los beeps del spec ANTERIOR y el Tabata suena como el
   * cronómetro que había antes. Acá derivamos los cues del spec que entra.
   */
  const startWith = useCallback((raw: TimerSpec) => {
    const spec = normalizeSpec(raw)
    const t = Date.now()

    pushRecent(spec)
    setSnapshot({ spec, startedAt: t, pausedAt: null, pausedAccumMs: 0, rounds: 0, laps: [] })
    setNow(t)

    const sheet = buildCueSheet(buildTimeline(spec))
    cuesRef.current = sheet

    const audio = audioRef.current
    if (audio) {
      void audio.unlock().then(() => {
        audio.setMuted(prefs.muted)
        audio.schedule(sheet, 0)
      })
    }
  }, [prefs.muted])

  const start = useCallback(() => {
    startWith(snapshot.spec)
  }, [startWith, snapshot.spec])

  const pause = useCallback(() => {
    cancelAudio()
    setSnapshot((s) => (s.pausedAt !== null ? s : { ...s, pausedAt: Date.now() }))
  }, [cancelAudio])

  const resume = useCallback(() => {
    let resumedAt = 0
    setSnapshot((s) => {
      if (s.pausedAt === null) return s
      const next = {
        ...s,
        pausedAccumMs: s.pausedAccumMs + (Date.now() - s.pausedAt),
        pausedAt: null,
      }
      resumedAt = elapsedFrom(next)
      return next
    })
    setNow(Date.now())
    // El elapsed real se recalcula en el próximo frame; agendamos con el que
    // acabamos de derivar para no perder el beep inmediato.
    scheduleAudio(resumedAt)
  }, [scheduleAudio])

  const toggle = useCallback(() => {
    if (isIdle) start()
    else if (isPaused) resume()
    else if (!isDone) pause()
  }, [isIdle, isPaused, isDone, start, resume, pause])

  const reset = useCallback(() => {
    cancelAudio()
    setSnapshot((s) => blankSnapshot(s.spec))
    setNow(Date.now())
  }, [cancelAudio])

  /** Mueve el timer a un offset concreto, respetando si está pausado. */
  const seekTo = useCallback((ms: number) => {
    const t = Date.now()
    setSnapshot((s) => ({
      ...s,
      startedAt: t - ms,
      pausedAt: s.pausedAt !== null ? t : null,
      pausedAccumMs: 0,
    }))
    setNow(t)
    cancelAudio()
    scheduleAudio(ms)
  }, [cancelAudio, scheduleAudio])

  const skip = useCallback(() => {
    const next = timeline.segments[position.segmentIndex + 1]
    if (!next) {
      // Último segmento: saltar = terminar.
      if (timeline.totalMs !== null) seekTo(timeline.totalMs)
      return
    }
    seekTo(next.startMs)
  }, [timeline, position.segmentIndex, seekTo])

  const addRound = useCallback(() => {
    setSnapshot((s) => ({ ...s, rounds: s.rounds + 1 }))
    audioRef.current?.play('tick')
    vibrate('tick')
  }, [])

  const undoRound = useCallback(() => {
    setSnapshot((s) => ({ ...s, rounds: Math.max(0, s.rounds - 1) }))
  }, [])

  const lap = useCallback(() => {
    setSnapshot((s) => ({ ...s, laps: [...s.laps, elapsedFrom(s)] }))
    audioRef.current?.play('tick')
  }, [])

  // ── Preferencias ──────────────────────────────────────────────────────────

  const setMuted = useCallback((v: boolean) => {
    setPrefs((p) => { const next = { ...p, muted: v }; savePrefs(next); return next })
  }, [])

  const setKeepAwake = useCallback((v: boolean) => {
    setPrefs((p) => { const next = { ...p, keepAwake: v }; savePrefs(next); return next })
  }, [])

  return {
    spec: snapshot.spec,
    timeline,
    position,
    isIdle, isRunning, isPaused, isDone,
    rounds: snapshot.rounds,
    laps: snapshot.laps,
    elapsedMs,
    load, startWith, start, pause, resume, toggle, reset, skip,
    addRound, undoRound, lap,
    muted: prefs.muted,
    setMuted,
    keepAwake: prefs.keepAwake,
    setKeepAwake,
  }
}
