'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Mantiene la pantalla encendida mientras el timer corre (Screen Wake Lock).
 *
 * Es la defensa principal contra el bloqueo de pantalla: si la pantalla no se
 * apaga, el JavaScript no se congela y todo funciona normal.
 *
 * TRAMPA: el sistema suelta el lock solo cuando la pestaña se va a background.
 * Hay que re-pedirlo en `visibilitychange`, si no volvés de mirar un mensaje y
 * la pantalla se empieza a apagar sin que nadie entienda por qué.
 *
 * Soporte: Chrome/Android ✅ · Safari iOS 16.4+ ✅. Donde no existe, devuelve
 * `supported: false` y la pantalla se apaga — el timer igual sigue exacto
 * gracias al reloj absoluto.
 */
export function useWakeLock(active: boolean): { supported: boolean; held: boolean } {
  const sentinelRef = useRef<WakeLockSentinel | null>(null)
  const [held, setHeld] = useState(false)

  const supported =
    typeof navigator !== 'undefined' && 'wakeLock' in navigator

  const release = useCallback(async () => {
    const s = sentinelRef.current
    sentinelRef.current = null
    setHeld(false)
    if (s) {
      try { await s.release() } catch { /* ya lo soltó el sistema */ }
    }
  }, [])

  const acquire = useCallback(async () => {
    if (!supported || sentinelRef.current) return
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return
    try {
      const s = await navigator.wakeLock.request('screen')
      sentinelRef.current = s
      setHeld(true)
      // El sistema puede soltarlo por su cuenta (batería baja, background).
      s.addEventListener('release', () => {
        if (sentinelRef.current === s) sentinelRef.current = null
        setHeld(false)
      })
    } catch {
      // Puede fallar por política del navegador. No es un error del usuario.
      setHeld(false)
    }
  }, [supported])

  useEffect(() => {
    if (active) void acquire()
    else void release()
  }, [active, acquire, release])

  // Re-adquirir al volver de background.
  useEffect(() => {
    if (!active) return
    const onVisible = () => {
      if (document.visibilityState === 'visible') void acquire()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [active, acquire])

  // Soltar siempre al desmontar: dejar la pantalla clavada es peor que un bug.
  useEffect(() => () => { void release() }, [release])

  return { supported, held }
}
