'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'

export type ClubActivityItem = {
  id: string
  kind: 'callup_response' | 'training'
  at: string
  player_name: string
  event_title?: string
  event_type?: string
  response?: 'disponible' | 'no_disponible' | 'duda' | 'confirmado' | 'rechazado'
  availability_note?: string | null
  rpe?: number | null
  /** Lo que el atleta escribió al cerrar la sesión o en el Pulse del evento. */
  comment?: string | null
  /** Bienestar declarado (1–5). Solo lo trae el Pulse del calendario. */
  feeling?: number | null
  event_source?: 'routine' | 'calendar'
}

function seenKey(slug: string | null) {
  return `club_notifs_seen:${slug ?? 'default'}`
}

function readLastSeen(slug: string | null): number {
  if (typeof window === 'undefined') return 0
  const raw = window.localStorage.getItem(seenKey(slug))
  const n = raw ? Number(raw) : 0
  return Number.isFinite(n) ? n : 0
}

type UseClubNotificationsReturn = {
  items: ClubActivityItem[]
  unreadCount: number
  loading: boolean
  /** ms epoch de la última vez que se abrió la campana (para marcar no-leídos). */
  lastSeen: number
  refresh: () => Promise<void>
  markAllSeen: () => void
}

/**
 * Feed de actividad del club para la campana del panel. Sin tabla de
 * notificaciones: lee /api/club/activity y calcula "no leído" con un
 * "última vez visto" guardado en localStorage por club.
 */
export function useClubNotifications({
  supabase,
  slug,
}: {
  supabase: SupabaseClient
  slug: string | null
}): UseClubNotificationsReturn {
  const [items, setItems] = useState<ClubActivityItem[]>([])
  const [loading, setLoading] = useState(true)
  const [lastSeen, setLastSeen] = useState<number>(() => readLastSeen(slug))
  const clubIdRef = useRef<string | null>(null)

  const resolveClubId = useCallback(async (): Promise<string | null> => {
    if (clubIdRef.current) return clubIdRef.current
    if (!slug) return null
    const { data: rpcId } = await supabase.rpc('get_club_id_by_slug', { p_slug: slug })
    let id = typeof rpcId === 'string' ? rpcId : null
    if (!id) {
      const { data: row } = await supabase.from('clubs').select('id').eq('slug', slug).maybeSingle()
      id = (row as { id?: string } | null)?.id ?? null
    }
    clubIdRef.current = id
    return id
  }, [supabase, slug])

  const refresh = useCallback(async () => {
    try {
      const clubId = await resolveClubId()
      if (!clubId) { setLoading(false); return }
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) { setLoading(false); return }
      const res = await fetch(`/api/club/activity?club_id=${clubId}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) { setLoading(false); return }
      const json = await res.json() as { items?: ClubActivityItem[] }
      setItems(json.items ?? [])
    } catch (e) {
      console.error('[useClubNotifications]', e)
    } finally {
      setLoading(false)
    }
  }, [supabase, resolveClubId])

  useEffect(() => {
    setLastSeen(readLastSeen(slug))
    void refresh()
    // Refrescar al volver a la pestaña (barato y sin realtime sobre RLS).
    const onFocus = () => void refresh()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [refresh, slug])

  const markAllSeen = useCallback(() => {
    const now = Date.now()
    setLastSeen(now)
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(seenKey(slug), String(now))
    }
  }, [slug])

  const unreadCount = items.reduce(
    (acc, it) => (new Date(it.at).getTime() > lastSeen ? acc + 1 : acc),
    0,
  )

  return { items, unreadCount, loading, lastSeen, refresh, markAllSeen }
}
