'use client'

/**
 * El snapshot de atención del club, una sola vez por pantalla.
 *
 * Existe porque el dashboard unificado lo necesita en dos lugares a la vez: la
 * franja de tendencia va full-width arriba y los casos van más abajo. Sin esto
 * cada bloque haría su propio fetch de lo mismo.
 *
 * `null` cuando la feature está apagada para esa cuenta o no hay acceso al
 * club: en ambos casos la pantalla simplemente no muestra la sección, sin
 * error — no es algo que el staff pueda resolver desde acá.
 */

import * as React from 'react'
import type { IntelligenceSnapshot } from '@/lib/intelligence/types'

/** Lo que decide qué acciones se ofrecen. Lo resuelve el servidor. */
export type AttentionContext = { canEditRoster: boolean; notasEnabled: boolean }

export function useClubIntelligence(clubId: string | null, token: string | null) {
  const [snapshot, setSnapshot] = React.useState<IntelligenceSnapshot | null>(null)
  const [ctx, setCtx] = React.useState<AttentionContext>({
    canEditRoster: false,
    notasEnabled: false,
  })
  const [loading, setLoading] = React.useState(true)

  React.useEffect(() => {
    if (!clubId || !token) { setLoading(false); return }

    let alive = true
    setLoading(true)

    void (async () => {
      try {
        const res = await fetch(`/api/club/intelligence?club_id=${clubId}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!alive) return

        if (!res.ok) { setSnapshot(null); return }

        const json = await res.json() as {
          snapshot: IntelligenceSnapshot
          context?: AttentionContext
        }
        if (!alive) return

        setSnapshot(json.snapshot)
        if (json.context) setCtx(json.context)
      } catch {
        if (alive) setSnapshot(null)
      } finally {
        if (alive) setLoading(false)
      }
    })()

    return () => { alive = false }
  }, [clubId, token])

  return { snapshot, ctx, loading }
}
