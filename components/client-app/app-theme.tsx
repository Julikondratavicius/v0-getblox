'use client'

/**
 * Modo noche de la app del jugador (/c/[token]).
 *
 * Aplica la clase `dark` sobre <html> (donde viven los tokens --app-* en
 * .dark de globals.css), persiste la preferencia en localStorage y, si el
 * usuario nunca eligió, respeta el modo del sistema. Al salir de la app del
 * jugador (unmount del provider) limpia la clase para no teñir el resto del
 * sitio.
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
  document.documentElement.classList.toggle('dark', t === 'dark')
}

export function AppThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<AppTheme>('light')

  useEffect(() => {
    const stored = localStorage.getItem(APP_THEME_KEY) as AppTheme | null
    const initial: AppTheme =
      stored ?? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    setThemeState(initial)
    apply(initial)
    // Al desmontar (salir de la app del jugador) sacamos la clase para no
    // afectar la landing / otros paneles.
    return () => document.documentElement.classList.remove('dark')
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

  return <ThemeCtx.Provider value={{ theme, toggle, setTheme }}>{children}</ThemeCtx.Provider>
}
