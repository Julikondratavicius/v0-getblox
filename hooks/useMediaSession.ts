'use client'

import { useEffect, useRef } from 'react'

type Position = {
  /** Duración total del timer, en segundos. */
  durationSec: number
  /** Cuánto lleva corrido, en segundos. */
  positionSec: number
}

type MediaSessionArgs = {
  active: boolean
  title: string
  /** Segunda línea del widget: "Ronda 4 de 12". */
  subtitle: string
  playing: boolean
  /**
   * Posición para la barra de la pantalla de bloqueo. `null` en los timers
   * abiertos (cronómetro libre, death by), donde no hay contra qué medir.
   */
  position: Position | null
  /**
   * Cambia cuando hay que re-sincronizar la posición con el sistema: cambio de
   * tramo, play, pausa, salto. Entre medio NO hace falta actualizar nada — el
   * sistema extrapola solo con el playbackRate, que es justamente lo que hace
   * que el tiempo avance en la pantalla de bloqueo sin que corra JavaScript.
   */
  syncKey: string
  onPlay: () => void
  onPause: () => void
  onStop: () => void
  onNext?: () => void
}

/**
 * Widget del cronómetro en la pantalla de bloqueo / centro de control.
 *
 * Es la respuesta honesta a "quiero ver el timer con la pantalla bloqueada":
 * la web NO puede actualizar una notificación cada segundo, pero SÍ puede
 * publicar una sesión de medios con título, subtítulo, botones que controlan el
 * timer de verdad y —lo importante— una posición que el sistema operativo hace
 * avanzar por su cuenta.
 *
 * Requisitos para que el sistema lo muestre (los tres, no dos):
 *  1. audio efectivamente reproduciéndose → el keep-alive de TimerAudio
 *  2. que ese medio dure más de 5 segundos → por eso el WAV es de 10s
 *  3. que no esté silenciado → por eso va a volumen 1 sobre silencio real
 */
export function useMediaSession({
  active, title, subtitle, playing, position, syncKey,
  onPlay, onPause, onStop, onNext,
}: MediaSessionArgs): void {
  // Handlers y posición por ref: no queremos re-registrar en cada frame.
  const handlers = useRef({ onPlay, onPause, onStop, onNext })
  handlers.current = { onPlay, onPause, onStop, onNext }

  const positionRef = useRef(position)
  positionRef.current = position

  // ── Metadata + botones ────────────────────────────────────────────────────
  useEffect(() => {
    const ms = getMediaSession()
    if (!ms) return

    if (!active) {
      ms.playbackState = 'none'
      try { ms.metadata = null } catch { /* noop */ }
      clearHandlers(ms)
      return
    }

    try {
      ms.metadata = new MediaMetadata({
        title,
        artist: subtitle,
        album: 'BLOX',
        artwork: [{ src: '/pwa-512.png', sizes: '512x512', type: 'image/png' }],
      })
    } catch { /* algunos navegadores no dejan setear metadata */ }

    const set = (action: MediaSessionAction, fn: (() => void) | undefined) => {
      try { ms.setActionHandler(action, fn ? () => fn() : null) } catch { /* no soportada */ }
    }

    set('play',  () => handlers.current.onPlay())
    set('pause', () => handlers.current.onPause())
    set('stop',  () => handlers.current.onStop())
    set('nexttrack', handlers.current.onNext ? () => handlers.current.onNext?.() : undefined)
    // El scrub en un cronómetro no tiene sentido: lo desactivamos explícitamente
    // para que el sistema no muestre controles que no hacen nada.
    set('seekto', undefined)
    set('seekbackward', undefined)
    set('seekforward', undefined)

    return () => clearHandlers(ms)
  }, [active, title, subtitle])

  // ── Estado y posición ─────────────────────────────────────────────────────
  // Se re-sincroniza solo en los momentos que importan (syncKey). El resto del
  // tiempo lo cuenta el sistema operativo: por eso el número de la pantalla de
  // bloqueo avanza aunque el JavaScript esté congelado.
  useEffect(() => {
    const ms = getMediaSession()
    if (!ms || !active) return

    ms.playbackState = playing ? 'playing' : 'paused'

    const pos = positionRef.current
    if (!pos || !Number.isFinite(pos.durationSec) || pos.durationSec <= 0) {
      // Timer abierto: sin barra, pero el widget sigue con título y botones.
      try { ms.setPositionState?.() } catch { /* no soportada */ }
      return
    }

    try {
      ms.setPositionState?.({
        duration: pos.durationSec,
        position: Math.min(Math.max(0, pos.positionSec), pos.durationSec),
        playbackRate: playing ? 1 : 0,
      })
    } catch { /* Safari viejo tira si los números no le cierran */ }
  }, [active, playing, syncKey])
}

function getMediaSession(): MediaSession | null {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return null
  return navigator.mediaSession
}

function clearHandlers(ms: MediaSession): void {
  for (const a of ['play', 'pause', 'stop', 'nexttrack', 'seekto', 'seekbackward', 'seekforward'] as const) {
    try { ms.setActionHandler(a, null) } catch { /* noop */ }
  }
}
