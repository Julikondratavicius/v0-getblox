import type { SupabaseClient } from '@supabase/supabase-js'

// ── Tipos ────────────────────────────────────────────────────────────────────

export type NotificationType = 'routine_expiring' | 'routine_expired' | 'session_logged' | 'routine_kickoff'
export type NotificationStatus = 'unread' | 'read'
export type NotificationSeverity = 'warning' | 'danger' | 'info'

export type NotificationRow = {
  id: string
  trainer_id: string
  client_id: string
  routine_assignment_id: string | null
  message: string
  type: NotificationType
  status: NotificationStatus
  severity: NotificationSeverity
  created_at: string
}

export type NotificationWithDetails = NotificationRow & {
  client_name: string
  routine_name: string
  end_date: string | null
}

// ── Queries ──────────────────────────────────────────────────────────────────

export async function listNotifications(
  supabase: SupabaseClient,
  trainerId: string,
  opts?: { status?: NotificationStatus; limit?: number },
): Promise<NotificationWithDetails[]> {
  let query = supabase
    .from('notifications')
    .select(`
      *,
      clients!inner(name),
      routine_assignments(
        end_date,
        routines(name)
      )
    `)
    .eq('trainer_id', trainerId)
    .order('created_at', { ascending: false })
    .limit(opts?.limit ?? 50)

  if (opts?.status) {
    query = query.eq('status', opts.status)
  }

  const { data, error } = await query

  if (error) {
    console.error('[notificationsRepo:listNotifications]', error)
    return []
  }

  return (data ?? []).map((row: Record<string, unknown>) => {
    const clients = row.clients as { name: string } | null
    const ra = row.routine_assignments as { end_date: string | null; routines: { name: string } | null } | null
    return {
      id: row.id as string,
      trainer_id: row.trainer_id as string,
      client_id: row.client_id as string,
      routine_assignment_id: row.routine_assignment_id as string,
      message: row.message as string,
      type: row.type as NotificationType,
      status: row.status as NotificationStatus,
      severity: row.severity as NotificationSeverity,
      created_at: row.created_at as string,
      client_name: clients?.name ?? '',
      routine_name: ra?.routines?.name ?? '',
      end_date: ra?.end_date ?? null,
    }
  })
}

export async function countUnreadNotifications(
  supabase: SupabaseClient,
  trainerId: string,
): Promise<number> {
  const { count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('trainer_id', trainerId)
    .eq('status', 'unread')

  if (error) {
    console.error('[notificationsRepo:countUnread]', error)
    return 0
  }
  return count ?? 0
}

export async function markNotificationRead(
  supabase: SupabaseClient,
  notificationId: string,
): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ status: 'read' })
    .eq('id', notificationId)

  if (error) console.error('[notificationsRepo:markRead]', error)
}

export async function markAllNotificationsRead(
  supabase: SupabaseClient,
  trainerId: string,
): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ status: 'read' })
    .eq('trainer_id', trainerId)
    .eq('status', 'unread')

  if (error) console.error('[notificationsRepo:markAllRead]', error)
}

export async function deleteNotification(
  supabase: SupabaseClient,
  notificationId: string,
): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .delete()
    .eq('id', notificationId)

  if (error) console.error('[notificationsRepo:delete]', error)
}

// ── Generación automática ────────────────────────────────────────────────────

const DAY_MS = 24 * 60 * 60 * 1000

export async function checkAndCreateNotifications(
  supabase: SupabaseClient,
  trainerId: string,
): Promise<number> {
  // 1. Obtener asignaciones activas con end_date
  const { data: assignments, error: aErr } = await supabase
    .from('routine_assignments')
    .select(`
      id,
      client_id,
      end_date,
      routine_id,
      clients!inner(name, trainer_id),
      routines!inner(name)
    `)
    .is('unassigned_at', null)
    .not('end_date', 'is', null)
    .eq('clients.trainer_id', trainerId)

  if (aErr || !assignments) {
    console.error('[notificationsRepo:check]', aErr)
    return 0
  }

  // 2. Obtener notificaciones existentes para dedup
  const assignmentIds = assignments.map((a: Record<string, unknown>) => a.id as string)
  if (assignmentIds.length === 0) return 0

  const { data: existing } = await supabase
    .from('notifications')
    .select('routine_assignment_id, type')
    .in('routine_assignment_id', assignmentIds)

  const existingSet = new Set(
    (existing ?? []).map((e: Record<string, unknown>) => `${e.routine_assignment_id}:${e.type}`),
  )

  // 3. Generar notificaciones nuevas
  const now = Date.now()
  const toInsert: Array<{
    trainer_id: string
    client_id: string
    routine_assignment_id: string | null
    message: string
    type: NotificationType
    status: NotificationStatus
    severity: NotificationSeverity
  }> = []

  for (const a of assignments) {
    const row = a as Record<string, unknown>
    const endDate = new Date(row.end_date as string).getTime()
    const daysLeft = Math.ceil((endDate - now) / DAY_MS)
    const clientName = (row.clients as { name: string })?.name ?? ''
    const routineName = (row.routines as { name: string })?.name ?? ''
    const assignmentId = row.id as string
    const clientId = row.client_id as string

    if (daysLeft <= 0) {
      const key = `${assignmentId}:routine_expired`
      if (!existingSet.has(key)) {
        const absDays = Math.abs(daysLeft)
        toInsert.push({
          trainer_id: trainerId,
          client_id: clientId,
          routine_assignment_id: assignmentId,
          message: `La rutina "${routineName}" de ${clientName} venció hace ${absDays} día${absDays !== 1 ? 's' : ''}`,
          type: 'routine_expired',
          status: 'unread',
          severity: 'danger',
        })
      }
    } else if (daysLeft <= 3) {
      const key = `${assignmentId}:routine_expiring`
      if (!existingSet.has(key)) {
        toInsert.push({
          trainer_id: trainerId,
          client_id: clientId,
          routine_assignment_id: assignmentId,
          message: `La rutina "${routineName}" de ${clientName} vence en ${daysLeft} día${daysLeft !== 1 ? 's' : ''}`,
          type: 'routine_expiring',
          status: 'unread',
          severity: 'warning',
        })
      }
    }
  }

  if (toInsert.length === 0) return 0

  const { error: iErr } = await supabase.from('notifications').insert(toInsert)
  if (iErr) {
    console.error('[notificationsRepo:insert]', iErr)
    return 0
  }

  return toInsert.length
}
