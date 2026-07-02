'use client'

/**
 * Modo noche de la app del jugador (/c/[token]).
 *
 * Aplica la clase `app-dark` sobre <html> (donde viven los tokens --app-* de
 * modo noche en globals.css). Es un scope PROPIO, independiente del dark global
 * de next-themes: la app del jugador arranca SIEMPRE en light (como se diseñó)
 * y no sigue al sistema — solo se oscurece si el usuario activó el toggle antes.
 * Al salir de la app (unmount) limpia la clase para no dejar rastro.
 *
 * El flash inicial lo evita el script bloqueante del layout (setea la clase
 * antes del primer paint).
 */

import { createContext, useCallback, useContext, useEffect, useState } from 'react'

export type AppTheme = 'light' | 'dark'
export const APP_THEME_KEY = 'blox_app_theme'

const ThemeCtx = createContext<{
  theme: AppTheme
  toggle: () => void
  setTheme: (t: AppTheme) => void
}>({ theme: 'light', toggle: () => {}, setTheme: () => {} })

export function useAppTheme() {
  return useContext(ThemeCtx)
}

function apply(t: AppTheme) {
  document.documentElement.classList.toggle('app-dark', t === 'dark')
}

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<AppTheme>('light')

  useEffect(() => {
    // Default SIEMPRE light (como se diseñó la app). Solo se oscurece si el
    // usuario lo eligió explícitamente antes. No seguimos el modo del sistema.
    const stored = localStorage.getItem(APP_THEME_KEY) as AppTheme | null
    const initial: AppTheme = stored === 'dark' ? 'dark' : 'light'
    setThemeState(initial)
    apply(initial)
    // Al desmontar (salir de la app del jugador) sacamos la clase para no
    // afectar la landing / otros paneles.
    return () => document.documentElement.classList.remove('app-dark')
  }, [])

  const setTheme = useCallback((t: AppTheme) => {
    setThemeState(t)
    localStorage.setItem(APP_THEME_KEY, t)
    apply(t)
  }, [])

  const toggle = useCallback(() => {
    setThemeState((prev) => {
      const next: AppTheme = prev === 'dark' ? 'light' : 'dark'
      localStorage.setItem(APP_THEME_KEY, next)
      apply(next)
      return next
    })
  }, [])

  return (
    <ThemeCtx.Provider value={{ theme, toggle, setTheme }}>
      {/* color-scheme local: los controles/scrollbars nativos de la app siguen
          el tema del jugador, no el color-scheme global de next-themes. */}
      <div style={{ colorScheme: theme }}>{children}</div>
    </ThemeCtx.Provider>
  )
}
