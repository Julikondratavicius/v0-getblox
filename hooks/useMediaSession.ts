'use client'

import { useEffect, useRef } from 'react'

type MediaSessionArgs = {
  active: boolean
  title: string
  /** Segunda línea del widget: "Ronda 4 de 12". */
  subtitle: string
  playing: boolean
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
 * poner una tarjeta con el estado y botones de play/pausa que controlan el
 * timer de verdad. Se actualiza en cada cambio de segmento, no cada segundo —
 * que es lo que el sistema permite y lo único que hace falta.
 *
 * Requiere que haya audio reproduciéndose (el keep-alive silencioso de
 * TimerAudio). Sin eso, el sistema no muestra nada.
 */
export function useMediaSession({
  active, title, subtitle, playing, onPlay, onPause, onStop, onNext,
}: MediaSessionArgs): void {
  // Los handlers se leen por ref para no re-registrarlos en cada render.
  const handlers = useRef({ onPlay, onPause, onStop, onNext })
  handlers.current = { onPlay, onPause, onStop, onNext }

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
    const ms = navigator.mediaSession

    if (!active) {
      ms.playbackState = 'none'
      try { ms.metadata = null } catch { /* noop */ }
      for (const a of ['play', 'pause', 'stop', 'nexttrack'] as const) {
        try { ms.setActionHandler(a, null) } catch { /* no soportada */ }
      }
      return
    }

    try {
      ms.metadata = new MediaMetadata({
        title,
        artist: subtitle,
        album: 'BLOX',
        artwork: [
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
        ],
      })
    } catch { /* algunos navegadores no dejan setear metadata */ }

    ms.playbackState = playing ? 'playing' : 'paused'

    const set = (
      action: MediaSessionAction,
      fn: (() => void) | undefined,
    ) => {
      try { ms.setActionHandler(action, fn ? () => fn() : null) } catch { /* no soportada */ }
    }

    set('play',  () => handlers.current.onPlay())
    set('pause', () => handlers.current.onPause())
    set('stop',  () => handlers.current.onStop())
    set('nexttrack', handlers.current.onNext ? () => handlers.current.onNext?.() : undefined)

    return () => {
      for (const a of ['play', 'pause', 'stop', 'nexttrack'] as const) {
        try { ms.setActionHandler(a, null) } catch { /* noop */ }
      }
    }
  }, [active, title, subtitle, playing])
}
