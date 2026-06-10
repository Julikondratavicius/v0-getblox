'use client'

/**
 * Hook para persistir un borrador en localStorage.
 *
 * El coach llena un formulario largo (nuevo cliente, nueva rutina), navega
 * a otra parte del admin, y al volver pierde todo lo cargado. Este hook lo
 * arregla: el estado se auto-guarda con cada cambio y se rehidrata al montar.
 *
 * Uso:
 *   const [value, setValue, clearDraft] = useDraftStorage(
 *     'blox.draft.new-client',
 *     initialValue,
 *   )
 *   // al guardar exitosamente: clearDraft()
 *
 * Detalles:
 *   - Si la clave existe en localStorage al montar, hidrata con eso
 *     (en vez del initialValue).
 *   - Cada cambio dispara save con debounce de 400ms (evita escribir
 *     en cada keystroke).
 *   - clearDraft() limpia tanto el state como el localStorage.
 *   - SSR-safe: en server-side render, devuelve el initialValue sin
 *     intentar leer localStorage.
 */

import * as React from 'react'

const DEBOUNCE_MS = 400

export function useDraftStorage<T>(
  key: string,
  initialValue: T,
): [T, React.Dispatch<React.SetStateAction<T>>, () => void] {
  // Hydrate desde localStorage en el primer render (SSR-safe)
  const [value, setValue] = React.useState<T>(() => {
    if (typeof window === 'undefined') return initialValue
    try {
      const raw = window.localStorage.getItem(key)
      if (raw == null) return initialValue
      return JSON.parse(raw) as T
    } catch {
      return initialValue
    }
  })

  // Auto-save con debounce
  const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  React.useEffect(() => {
    if (typeof window === 'undefined') return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      try {
        window.localStorage.setItem(key, JSON.stringify(value))
      } catch {
        // Storage lleno o deshabilitado — el borrador se pierde, no es crítico
      }
    }, DEBOUNCE_MS)

    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current)
    }
  }, [key, value])

  const clearDraft = React.useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(key)
      } catch { /* noop */ }
    }
    setValue(initialValue)
  }, [key, initialValue])

  return [value, setValue, clearDraft]
}

/**
 * Indica si hay un borrador guardado para la key dada, sin hidratarlo.
 * Útil para mostrar un badge "Tenés un borrador guardado".
 */
export function hasDraft(key: string): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(key) != null
  } catch {
    return false
  }
}
