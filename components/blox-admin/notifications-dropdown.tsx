'use client'

import { IconAlertCircle as AlertCircle, IconBell as Bell, IconChecks as CheckCheck, IconClock as Clock, IconBolt as Zap } from '@tabler/icons-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { NotificationWithDetails } from '@/lib/supabase/notificationsRepo'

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
  return `Hace ${Math.floor(diffDays / 7)} sem.`
}

function daysRemaining(endDate: string | null): number | null {
  if (!endDate) return null
  return Math.ceil((new Date(endDate).getTime() - Date.now()) / (24 * 60 * 60 * 1000))
}

// ── Componente ───────────────────────────────────────────────────────────────

type NotificationsDropdownProps = {
  notifications: NotificationWithDetails[]
  unreadCount: number
  loading: boolean
  onDismiss: (id: string) => Promise<void>
  onMarkAllRead: () => Promise<void>
}

export function NotificationsDropdown({
  notifications,
  unreadCount,
  loading,
  onDismiss,
  onMarkAllRead,
}: NotificationsDropdownProps) {
  const recent = notifications.slice(0, 5)

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="relative flex size-9 cursor-pointer items-center justify-center rounded-lg text-[#525252] transition-colors hover:bg-[#F5F5F5] hover:text-[#525252]"
              aria-label="Notificaciones"
            >
              <Bell className="size-5" strokeWidth={2} />
              {unreadCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex size-[18px] items-center justify-center rounded-full bg-[#3db870] text-[11px] font-bold leading-none text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent
          side="bottom"
          sideOffset={6}
          className="rounded-lg bg-[#0A0A0A] px-2.5 py-1.5 text-[12px] font-medium text-white"
        >
          {unreadCount > 0 ? `Tenés ${unreadCount} sin leer` : 'Notificaciones'}
        </TooltipContent>
      </Tooltip>
      <PopoverContent
        align="end"
        sideOffset={12}
        className="w-[380px] max-w-[calc(100vw-2rem)] rounded-xl border-0 bg-white p-0 shadow-[0px_12px_16px_-4px_rgba(10,13,18,0.08),0px_4px_6px_-2px_rgba(10,13,18,0.03)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E5E5E5] px-4 py-3">
          <h3 className="text-[15px] font-semibold text-[#0A0A0A]">Notificaciones</h3>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void onMarkAllRead()}
              className="flex items-center gap-1 text-[12px] font-medium text-[#2a6b4a] transition-colors hover:text-[#235a3e]"
            >
              <CheckCheck className="size-3.5" strokeWidth={2} />
              Marcar todas como leídas
            </button>
          )}
        </div>

        {/* Lista */}
        <div className="max-h-[360px] overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <div className="size-5 animate-spin rounded-full border-2 border-[#E5E5E5] border-t-[#2a6b4a]" />
            </div>
          ) : recent.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <Bell className="mx-auto size-8 text-[#d1d0cb]" strokeWidth={1.5} />
              <p className="mt-2 text-[13px] text-[#9ca3af]">Sin notificaciones</p>
            </div>
          ) : (
            recent.map((n) => {
              const days = daysRemaining(n.end_date)
              const isKickoff = n.type === 'routine_kickoff'
              const isWarning = n.severity === 'warning'
              const accentColor = isKickoff ? '#3db870' : isWarning ? '#f59e0b' : '#dc2626'
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => void onDismiss(n.id)}
                  className={cn(
                    'flex w-full items-start gap-3 border-b border-[#f3f4f6] px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-[#FAFAFA]',
                    n.status === 'unread' ? 'bg-[#f4f9f4]/60' : 'bg-white',
                  )}
                  style={{ borderLeft: `3px solid ${accentColor}` }}
                >
                  <div
                    className={cn(
                      'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full',
                      isKickoff ? 'bg-[#f0faf4]' : isWarning ? 'bg-[#fffbeb]' : 'bg-[#fff1f1]',
                    )}
                  >
                    {isKickoff ? (
                      <Zap className="size-4 text-[#2a6b4a]" strokeWidth={2} />
                    ) : isWarning ? (
                      <Clock className="size-4 text-[#f59e0b]" strokeWidth={2} />
                    ) : (
                      <AlertCircle className="size-4 text-[#dc2626]" strokeWidth={2} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={cn(
                      'text-[13px] leading-snug text-[#0A0A0A]',
                      n.status === 'unread' && 'font-semibold',
                    )}>
                      {isKickoff ? n.message : n.client_name}
                    </p>
                    {!isKickoff && (
                      <p className="mt-0.5 truncate text-[12px] text-[#525252]">
                        {n.routine_name}
                        {days !== null && (
                          <span className={cn(
                            'ml-1.5 font-semibold',
                            isWarning ? 'text-[#f59e0b]' : 'text-[#dc2626]',
                          )}>
                            · {days <= 0 ? 'Vencida' : `${days}d restantes`}
                          </span>
                        )}
                      </p>
                    )}
                    <p className="mt-0.5 text-[11px] text-[#737373]">
                      {formatRelativeDate(n.created_at)}
                    </p>
                  </div>
                  {n.status === 'unread' && (
                    <span className="mt-2 size-2 shrink-0 rounded-full bg-[#3db870]" />
                  )}
                </button>
              )
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
