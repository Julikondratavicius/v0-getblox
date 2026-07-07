'use client'

/**
 * Muestra el ClientAppShell (con navbar) solo si el alumno ya inició sesión.
 * Antes del login, los children se renderizan sin navbar.
 *
 * También detecta links vencidos de Supabase:
 *   Cuando un invite/magic-link expira, Supabase redirige a la URL original
 *   con el hash #error=access_denied&error_code=otp_expired.
 *   En ese caso mostramos una pantalla explicativa en vez del login normal.
 */

import { useEffect, useState } from 'react'
import { IconClock } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { ClientAppShell } from './client-app-shell'

const FONT: React.CSSProperties = {
  fontFamily: "'DM Sans', system-ui, sans-serif",
}

export function ConditionalShell({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ token: string }>
}) {
  const [authenticated, setAuthenticated] = useState(false)
  const [expiredLink, setExpiredLink] = useState(false)
  const supabase = createBrowserSupabase()

  useEffect(() => {
    // Detectar link vencido en el hash (Supabase redirige con #error=access_denied)
    const hash = window.location.hash
    if (hash.includes('error=access_denied') || hash.includes('otp_expired')) {
      setExpiredLink(true)
    }

    // Verificar sesión existente al montar
    void supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthenticated(!!session)
    })

    // Actualizar en tiempo real cuando cambia el estado de auth
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_, session) => {
      setAuthenticated(!!session)
    })

    return () => subscription.unsubscribe()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Link vencido ────────────────────────────────────────────────────────────
  if (expiredLink) {
    return (
      <div
        className="min-h-screen bg-(--app-bg) flex items-center justify-center p-6"
        style={FONT}
      >
        <div className="max-w-sm w-full text-center">
          {/* Icono */}
          <div className="w-16 h-16 rounded-full bg-amber-50 border-2 border-amber-200 flex items-center justify-center mx-auto mb-5">
            <IconClock className="size-8 text-amber-500" stroke={1.75} />
          </div>

          <h1 className="text-xl font-bold text-[#1a1a1a] mb-3">
            Tu link de acceso venció
          </h1>

          {authenticated ? (
            /* Usuario existente con sesión activa → puede entrar sin el link */
            <>
              <p className="text-[#6b7280] text-sm mb-6 leading-relaxed">
                Ya tenés cuenta en BLOX. Podés entrar directamente
                sin necesitar el link.
              </p>
              <button
                onClick={() => {
                  // Limpiar el hash de error y recargar la página limpia
                  window.location.replace(
                    window.location.pathname + window.location.search,
                  )
                }}
                className="inline-block rounded-xl px-8 py-3 text-sm font-semibold text-(color:--app-btn-fg) transition-opacity hover:opacity-90"
                style={{ background: 'var(--app-btn)' }}
              >
                Ir a mi rutina →
              </button>
            </>
          ) : (
            /* Usuario nuevo sin sesión → necesita nuevo link del coach */
            <>
              <p className="text-[#6b7280] text-sm mb-3 leading-relaxed">
                El link de invitación solo es válido por 24 horas.
              </p>
              <p className="text-[#6b7280] text-sm mb-6 leading-relaxed">
                Pedile a tu entrenador que te reenvíe la invitación
                desde su panel de BLOX.
              </p>
              <button
                onClick={() => {
                  // Ir a la misma página sin el hash → se muestra el login del atleta
                  window.location.replace(
                    window.location.pathname + window.location.search,
                  )
                }}
                className="text-[#9ca3af] text-xs underline hover:no-underline"
              >
                ¿Ya tenés cuenta? Iniciá sesión
              </button>
            </>
          )}
        </div>
      </div>
    )
  }

  // ── Sin sesión → sin navbar, fondo limpio ──────────────────────────────────
  if (!authenticated) {
    return (
      <div className="min-h-screen bg-(--app-bg)" style={FONT}>
        {children}
      </div>
    )
  }

  // ── Con sesión → layout completo con navbar ────────────────────────────────
  return <ClientAppShell params={params}>{children}</ClientAppShell>
}
