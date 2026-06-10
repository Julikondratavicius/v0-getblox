'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useCoach } from '@/components/blox-admin/coach-context'
import {
  checkAndCreateNotifications,
  listNotifications,
  countUnreadNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  type NotificationWithDetails,
} from '@/lib/supabase/notificationsRepo'

type UseNotificationsReturn = {
  notifications: NotificationWithDetails[]
  unreadCount: number
  loading: boolean
  markRead: (id: string) => Promise<void>
  markAllRead: () => Promise<void>
  dismiss: (id: string) => Promise<void>
  refresh: () => Promise<void>
}

export function useNotifications(): UseNotificationsReturn {
  const { supabase, trainerId } = useCoach()
  const [notifications, setNotifications] = useState<NotificationWithDetails[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const checkedRef = useRef(false)

  const fetchAll = useCallback(async () => {
    const [notifs, count] = await Promise.all([
      listNotifications(supabase, trainerId),
      countUnreadNotifications(supabase, trainerId),
    ])
    setNotifications(notifs)
    setUnreadCount(count)
    setLoading(false)
  }, [supabase, trainerId])

  useEffect(() => {
    if (checkedRef.current) return
    checkedRef.current = true

    void checkAndCreateNotifications(supabase, trainerId).then(() => fetchAll())
  }, [supabase, trainerId, fetchAll])

  // Realtime: nuevas notificaciones
  // fetchAllRef evita que el canal se re-suscriba cada vez que fetchAll cambia de referencia.
  const fetchAllRef = useRef(fetchAll)
  useEffect(() => { fetchAllRef.current = fetchAll }, [fetchAll])

  useEffect(() => {
    const channel = supabase
      .channel(`realtime:notifications:${trainerId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `trainer_id=eq.${trainerId}`,
      }, () => {
        void fetchAllRef.current()
      })
      .subscribe()

    return () => { void supabase.removeChannel(channel) }
  }, [supabase, trainerId])

  const markRead = useCallback(async (id: string) => {
    await markNotificationRead(supabase, id)
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, status: 'read' as const } : n)),
    )
    setUnreadCount((c) => Math.max(0, c - 1))
  }, [supabase])

  const markAllRead = useCallback(async () => {
    await markAllNotificationsRead(supabase, trainerId)
    setNotifications((prev) => prev.map((n) => ({ ...n, status: 'read' as const })))
    setUnreadCount(0)
  }, [supabase, trainerId])

  const dismiss = useCallback(async (id: string) => {
    const n = notifications.find((x) => x.id === id)
    await deleteNotification(supabase, id)
    setNotifications((prev) => prev.filter((x) => x.id !== id))
    if (n?.status === 'unread') setUnreadCount((c) => Math.max(0, c - 1))
  }, [supabase, notifications])

  return { notifications, unreadCount, loading, markRead, markAllRead, dismiss, refresh: fetchAll }
}
