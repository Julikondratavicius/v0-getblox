'use client'

import { useEffect } from 'react'
import { createBrowserSupabase } from '@/lib/supabase/browser'

const PENDING_SHARE_KEY = 'blox_pending_share'

/**
 * Si el atleta llegó con un link de rutina compartida pendiente (guardado en
 * /r/[token] antes del login), la toma ahora que ya tiene sesión. Cubre los
 * caminos de auth que redirigen solos a /c/[token] (registro por DNI, OTP,
 * Google). Idempotente: si no hay nada pendiente, no hace nada.
 *
 * Al asignar, rutea a la rutina para que arranque a entrenar.
 */
export function usePendingShareClaim() {
  useEffect(() => {
    let pending: string | null = null
    try { pending = localStorage.getItem(PENDING_SHARE_KEY) } catch { pending = null }
    if (!pending) return

    let cancelled = false
    void (async () => {
      const supabase = createBrowserSupabase()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session || cancelled) return
      try {
        const res = await fetch('/api/routine/share-claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ share_token: pending }),
        })
        const data = await res.json() as { ok?: boolean; client_token?: string }
        // Consumido: nunca reintentar (evita loops de recarga).
        try { localStorage.removeItem(PENDING_SHARE_KEY) } catch { /* ignore */ }
        if (cancelled) return
        if (data.ok && data.client_token) {
          window.location.replace(`/c/${data.client_token}/rutina`)
        }
      } catch {
        try { localStorage.removeItem(PENDING_SHARE_KEY) } catch { /* ignore */ }
      }
    })()
    return () => { cancelled = true }
  }, [])
}
