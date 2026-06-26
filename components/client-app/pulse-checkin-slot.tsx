'use client'

/**
 * PulseCheckinSlot — resuelve si hay un check-in pendiente y renderiza la card.
 * Trae los eventos recientes + check-ins del jugador, computa el bloque pendiente
 * con la lógica de ventana, y muestra la card solo si corresponde.
 */

import { useCallback, useEffect, useState } from 'react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import type { PlayerEvent } from '@/components/client-app/player-agenda-shared'
import { computePendingBlock, type CheckinState, type PulseBlock } from '@/components/client-app/pulse-logic'
import { PulseCheckinCard } from '@/components/client-app/pulse-checkin-card'

export function PulseCheckinSlot({ token }: { token: string }) {
  const [block, setBlock] = useState<PulseBlock | null>(null)

  const load = useCallback(async () => {
    const supabase = createBrowserSupabase()
    const now  = Date.now()
    // Ventana de búsqueda: últimas 48h (cubre bloques de ayer aún abiertos).
    const from = new Date(now - 48 * 60 * 60 * 1000)
    const to   = new Date(now + 60 * 60 * 1000)

    const [{ data: events }, { data: checkins }] = await Promise.all([
      supabase.rpc('get_player_calendar', {
        p_token: token, p_from: from.toISOString(), p_to: to.toISOString(),
      }),
      supabase.rpc('get_player_checkins', {
        p_token: token, p_from: from.toISOString(), p_to: to.toISOString(),
      }),
    ])

    const normalizedCheckins = ((checkins as Array<CheckinState | { last_event_id: string; status: CheckinState['status'] }> | null) ?? [])
      .map((checkin) => ({
        lastEventId: 'lastEventId' in checkin ? checkin.lastEventId : checkin.last_event_id,
        status: checkin.status,
      }))
      .filter((checkin): checkin is CheckinState => !!checkin.lastEventId)

    const pending = computePendingBlock(
      (events as PlayerEvent[] | null) ?? [],
      normalizedCheckins,
      now,
    )
    setBlock(pending)
  }, [token])

  useEffect(() => { void load() }, [load])

  if (!block) return null

  return (
    <PulseCheckinCard
      block={block}
      token={token}
      onDone={() => setBlock(null)}
    />
  )
}
