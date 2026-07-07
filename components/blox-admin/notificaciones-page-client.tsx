'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { IconAlertTriangle as AlertTriangle, IconBell as Bell, IconChecks as CheckCheck, IconClock as Clock, IconBarbell as Dumbbell, IconSearch as Search, IconTrash as Trash2 } from '@tabler/icons-react'
import { toast } from 'sonner'
import { useNotifications } from '@/hooks/useNotifications'
import { cn } from '@/lib/utils'
import type { NotificationWithDetails } from '@/lib/supabase/notificationsRepo'

const FONT = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" } as const

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatRelativeDate(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const diffMins = Math.floor(diffMs / 60_000)
  if (diffMins < 1) return 'Ahora'
  if (diffMins < 60) return `Hace ${diffMins} min`
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `Hace ${diffHours}h`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays === 1) return 'Ayer'
  if (diffDays < 7) return `Hace ${diffDays} días`
  if (diffDays < 30) return `Hace ${Math.floor(diffDays / 7)} sem.`
  return `Hace ${Math.floor(diffDays / 30)} mes${Math.floor(diffDays / 30) > 1 ? 'es' : ''}`
}

function daysRemaining(endDate: string | null): number | null {
  if (!endDate) return null
  return Math.ceil((new Date(endDate).getTime() - Date.now()) / (24 * 60 * 60 * 1000))
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
}

// ── Tipos ────────────────────────────────────────────────────────────────────

type FilterTab = 'todas' | 'sin_leer' | 'sesiones' | 'por_vencer' | 'vencidas'

const TABS: { key: FilterTab; label: string }[] = [
  { key: 'todas',     label: 'Todas' },
  { key: 'sin_leer',  label: 'Sin leer' },
  { key: 'sesiones',  label: 'Sesiones' },
  { key: 'por_vencer', label: 'Por vencer' },
  { key: 'vencidas',  label: 'Vencidas' },
]

// ── Componente principal ─────────────────────────────────────────────────────

export function NotificacionesPageClient() {
  const { notifications, unreadCount, loading, markRead, markAllRead, dismiss } = useNotifications()
  const [activeTab, setActiveTab] = useState<FilterTab>('todas')
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    let list = notifications

    switch (activeTab) {
      case 'sin_leer':
        list = list.filter((n) => n.status === 'unread')
        break
      case 'sesiones':
        list = list.filter((n) => n.type === 'session_logged')
        break
      case 'por_vencer':
        list = list.filter((n) => n.type === 'routine_expiring')
        break
      case 'vencidas':
        list = list.filter((n) => n.type === 'routine_expired')
        break
    }

    if (search.trim()) {
      const q = search.toLowerCase()
      list = list.filter(
        (n) =>
          n.client_name.toLowerCase().includes(q) ||
          n.routine_name.toLowerCase().includes(q),
      )
    }

    return list
  }, [notifications, activeTab, search])

  const tabCounts = useMemo(() => ({
    todas:      notifications.length,
    sin_leer:   notifications.filter((n) => n.status === 'unread').length,
    sesiones:   notifications.filter((n) => n.type === 'session_logged').length,
    por_vencer: notifications.filter((n) => n.type === 'routine_expiring').length,
    vencidas:   notifications.filter((n) => n.type === 'routine_expired').length,
  }), [notifications])

  return (
    <div className="mx-auto w-full max-w-[860px] px-4 py-6 sm:px-6" style={FONT}>
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold text-[#0C0E0C]">Notificaciones</h1>
          <p className="mt-0.5 text-[13px] text-[#9ca3af]">
            {unreadCount > 0
              ? `${unreadCount} sin leer`
              : 'Todas leídas'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => {
              void markAllRead()
              toast.success('Todas las notificaciones marcadas como leídas')
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#2a6b4a] px-3 text-[12px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
          >
            <CheckCheck className="size-3.5" strokeWidth={2} />
            Marcar todas como leídas
          </button>
        )}
      </div>

      {/* Search + Tabs */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#9ca3af]" strokeWidth={2} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre de cliente..."
            className="h-9 w-full rounded-lg border border-[#e5e7eb] bg-white pl-9 pr-3 text-[13px] text-[#0C0E0C] placeholder:text-[#8A928C] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]/25 sm:w-[280px]"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12px] font-medium transition-colors',
                activeTab === tab.key
                  ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                  : 'bg-[#f3f4f6] text-[#6b7280] hover:bg-[#e5e7eb]',
              )}
            >
              {tab.label}
              {tabCounts[tab.key] > 0 && (
                <span className={cn(
                  'ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                  activeTab === tab.key
                    ? 'bg-white/20 text-white'
                    : 'bg-[#e5e7eb] text-[#6b7280]',
                )}>
                  {tabCounts[tab.key]}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Notification cards */}
      <div className="mt-5 space-y-3">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="size-6 animate-spin rounded-full border-2 border-[#E7EAE6] border-t-[#2a6b4a]" />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState tab={activeTab} hasSearch={search.trim().length > 0} />
        ) : (
          filtered.map((n) => (
            <NotificationCard
              key={n.id}
              notification={n}
              onMarkRead={markRead}
              onDismiss={dismiss}
            />
          ))
        )}
      </div>
    </div>
  )
}

// ── Notification Card ────────────────────────────────────────────────────────

function NotificationCard({
  notification: n,
  onMarkRead,
  onDismiss,
}: {
  notification: NotificationWithDetails
  onMarkRead: (id: string) => Promise<void>
  onDismiss: (id: string) => Promise<void>
}) {
  const days = daysRemaining(n.end_date)

  // ── Configuración visual según tipo ──────────────────────────────────────────
  const isSession = n.type === 'session_logged'
  const isWarning = n.severity === 'warning'

  const borderColor  = isSession ? '#2a6b4a' : isWarning ? '#f59e0b' : '#ef4444'
  const iconBg       = isSession ? '#f0f9f4'  : isWarning ? '#fffbeb' : '#fff1f2'
  const IconEl       = isSession ? Dumbbell   : isWarning ? Clock     : AlertTriangle
  const iconColor    = isSession ? '#2a6b4a'  : isWarning ? '#f59e0b' : '#ef4444'

  return (
    <div
      className={cn(
        'flex items-start gap-4 rounded-xl border border-[#e5e7eb] p-4 transition-all',
        n.status === 'unread' ? 'bg-[#FAFBF8]' : 'bg-white',
      )}
      style={{ borderLeft: `4px solid ${borderColor}` }}
    >
      {/* Ícono */}
      <div
        className="flex size-10 shrink-0 items-center justify-center rounded-full"
        style={{ background: iconBg }}
      >
        <IconEl className="size-5" strokeWidth={2} style={{ color: iconColor }} />
      </div>

      {/* Contenido */}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            {isSession ? (
              <p className={cn(
                'text-[14px] leading-snug text-[#0C0E0C]',
                n.status === 'unread' && 'font-semibold',
              )}>
                {n.message}
              </p>
            ) : (
              <>
                <p className={cn(
                  'text-[14px] leading-snug text-[#0C0E0C]',
                  n.status === 'unread' && 'font-semibold',
                )}>
                  {n.client_name}
                </p>
                <p className="mt-0.5 text-[13px] text-[#667069]">
                  {n.routine_name}
                </p>
              </>
            )}
          </div>
          {n.status === 'unread' && (
            <span className="mt-1 size-2.5 shrink-0 rounded-full bg-[var(--admin-btn)]" />
          )}
        </div>

        {/* Días restantes + fechas (solo para rutinas) */}
        {!isSession && (
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            {days !== null && (
              <span className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-bold',
                isWarning
                  ? 'bg-[#fffbeb] text-[#b45309]'
                  : 'bg-[#fff1f2] text-[#dc2626]',
              )}>
                {isWarning ? (
                  <Clock className="size-3" strokeWidth={2.5} />
                ) : (
                  <AlertTriangle className="size-3" strokeWidth={2.5} />
                )}
                {days <= 0 ? 'Vencida' : `Vence en ${days} día${days !== 1 ? 's' : ''}`}
              </span>
            )}
            {n.end_date && (
              <span className="text-[12px] text-[#8A928C]">
                Fin: {formatDate(n.end_date)}
              </span>
            )}
            <span className="text-[12px] text-[#8A928C]">
              {formatRelativeDate(n.created_at)}
            </span>
          </div>
        )}

        {/* Timestamp para sesiones */}
        {isSession && (
          <p className="mt-1 text-[12px] text-[#8A928C]">
            {formatRelativeDate(n.created_at)}
          </p>
        )}

        {/* Acciones */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Link
            href={`/blox/admin/clientes/${n.client_id}`}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#2a6b4a] px-2.5 text-[12px] font-semibold text-[#2a6b4a] transition-colors hover:bg-[#f0f9f4]"
          >
            Ver cliente
          </Link>
          {n.status === 'unread' && (
            <button
              type="button"
              onClick={() => {
                void onMarkRead(n.id)
                toast.success('Notificación marcada como leída')
              }}
              className="inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[12px] font-medium text-[#9ca3af] transition-colors hover:bg-[#f3f4f6] hover:text-[#6b7280]"
            >
              <CheckCheck className="size-3.5" strokeWidth={2} />
              Marcar como leída
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              void onDismiss(n.id)
              toast.success('Notificación descartada')
            }}
            className="inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[12px] font-medium text-[#9ca3af] transition-colors hover:bg-[#f3f4f6] hover:text-[#6b7280]"
          >
            <Trash2 className="size-3.5" strokeWidth={2} />
            Descartar
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Empty state ──────────────────────────────────────────────────────────────

function EmptyState({ tab, hasSearch }: { tab: FilterTab; hasSearch: boolean }) {
  const messages: Record<FilterTab, string> = {
    todas:      'No tenés notificaciones.',
    sin_leer:   'No tenés notificaciones sin leer.',
    sesiones:   'Todavía ningún atleta completó una sesión.',
    por_vencer: 'Ninguna rutina está próxima a vencer.',
    vencidas:   'No hay rutinas vencidas.',
  }

  return (
    <div className="rounded-xl border border-[#e5e7eb] bg-white px-6 py-16 text-center">
      <Bell className="mx-auto size-10 text-[#d1d0cb]" strokeWidth={1.5} />
      <p className="mt-3 text-[15px] font-semibold text-[#0C0E0C]">
        {hasSearch ? 'Sin resultados' : messages[tab]}
      </p>
      <p className="mt-1 text-[13px] text-[#9ca3af]">
        {hasSearch
          ? 'Probá con otro nombre de cliente.'
          : tab === 'sesiones'
            ? 'Cuando un atleta complete un entrenamiento, vas a verlo acá.'
            : 'Cuando una rutina esté por vencer, vas a ver una alerta acá.'}
      </p>
    </div>
  )
}
