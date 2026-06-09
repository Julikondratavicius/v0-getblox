'use client'

/**
 * Maneja el caso en que Supabase redirige al root con tokens en el hash
 * (#access_token=...) en lugar de a /auth/confirm.
 *
 * Esto sucede cuando la URL de confirmación no está en el allowlist del
 * Supabase Dashboard. Este componente actúa como safety net global.
 *
 * Flujo:
 * 1. Alumno se registra en /c/[token] → guardamos ese path en localStorage
 * 2. Supabase redirige al root con el hash
 * 3. Este componente detecta el hash, deja que Supabase procese los tokens,
 *    y redirige al alumno a su /c/[token] ya logueado
 */

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserSupabase } from '@/lib/supabase/browser'

export const AUTH_NEXT_KEY = 'blox_auth_next'

export function AuthHashHandler() {
  const router = useRouter()

  useEffect(() => {
    // Solo actuar si hay tokens de Supabase en el hash
    if (!window.location.hash.includes('access_token')) return

    // Las páginas /auth/* manejan su propio flujo (set-password, confirm).
    // Si AuthHashHandler corre ahí, gana la race y redirige a la home antes
    // de que la página pueda procesar los tokens y mostrar el formulario.
    if (window.location.pathname.startsWith('/auth/')) return

    const supabase = createBrowserSupabase()
    const next = localStorage.getItem(AUTH_NEXT_KEY) ?? '/'

    // Supabase detecta automáticamente los tokens del hash (detectSessionInUrl: true por default)
    // Escuchamos hasta que establezca la sesión
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session) {
        localStorage.removeItem(AUTH_NEXT_KEY)
        router.replace(next)
      }
    })

    // También verificar sesión ya establecida (si el hash ya fue procesado)
    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        localStorage.removeItem(AUTH_NEXT_KEY)
        router.replace(next)
      }
    })

    return () => subscription.unsubscribe()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return null
}
