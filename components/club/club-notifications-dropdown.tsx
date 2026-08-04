'use client'

import { IconBarbell as Dumbbell, IconBell as Bell, IconCheck as Check, IconX as X, IconQuestionMark as QuestionMark } from '@tabler/icons-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { ClubActivityItem } from '@/hooks/useClubNotifications'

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

type Visual = { icon: React.ReactNode; bg: string; accent: string; title: string; sub: string | null }

function describe(item: ClubActivityItem): Visual {
  const name = item.player_name
  if (item.kind === 'training') {
    // Si el atleta escribió algo, eso es la noticia: "registró un
    // entrenamiento" no le dice nada al coach, el comentario sí.
    const meta = [
      item.event_source === 'calendar' ? item.event_title : null,
      item.rpe != null ? `RPE ${item.rpe}` : null,
      item.feeling != null ? `Sensación ${item.feeling}/5` : null,
    ].filter(Boolean).join(' · ')

    return {
      icon: <Dumbbell className="size-4 text-[#2a6b4a]" strokeWidth={2} />,
      bg: 'bg-[#f0faf4]',
      accent: '#3db870',
      title: item.comment
        ? `${name}: «${item.comment}»`
        : `${name} registró un entrenamiento`,
      sub: meta || null,
    }
  }
  const ev = item.event_title ?? 'Evento'
  switch (item.response) {
    case 'confirmado':
      return { icon: <Check className="size-4 text-[#2a6b4a]" strokeWidth={2.5} />, bg: 'bg-[#f0faf4]', accent: '#3db870', title: `${name} confirmó`, sub: ev }
    case 'disponible':
      return { icon: <Check className="size-4 text-[#2a6b4a]" strokeWidth={2.5} />, bg: 'bg-[#f0faf4]', accent: '#3db870', title: `${name} está disponible`, sub: ev }
    case 'rechazado':
      return { icon: <X className="size-4 text-[#dc2626]" strokeWidth={2.5} />, bg: 'bg-[#fff1f1]', accent: '#dc2626', title: `${name} no va`, sub: ev }
    case 'no_disponible':
      return { icon: <X className="size-4 text-[#dc2626]" strokeWidth={2.5} />, bg: 'bg-[#fff1f1]', accent: '#dc2626', title: `${name} no está disponible`, sub: ev }
    case 'duda':
      return { icon: <QuestionMark className="size-4 text-[#f59e0b]" strokeWidth={2.5} />, bg: 'bg-[#fffbeb]', accent: '#f59e0b', title: `${name} está en duda`, sub: ev }
    default:
      return { icon: <Bell className="size-4 text-[#667069]" strokeWidth={2} />, bg: 'bg-[#FAFBF8]', accent: '#8A928C', title: `${name} respondió`, sub: ev }
  }
}

export function ClubNotificationsDropdown({
  items,
  unreadCount,
  loading,
  lastSeen,
  onOpen,
}: {
  items: ClubActivityItem[]
  unreadCount: number
  loading: boolean
  /** ms epoch de la última vez que el usuario abrió la campana. */
  lastSeen: number
  onOpen: () => void
}) {
  const recent = items.slice(0, 8)

  return (
    <Popover onOpenChange={(open) => { if (open) onOpen() }}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="relative flex size-9 cursor-pointer items-center justify-center rounded-lg text-[#667069] transition-colors hover:bg-[#F3F5F2] hover:text-[#667069]"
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
          className="rounded-lg bg-[#0C0E0C] px-2.5 py-1.5 text-[12px] font-medium text-white"
        >
          {unreadCount > 0 ? `Tenés ${unreadCount} novedades` : 'Actividad del club'}
        </TooltipContent>
      </Tooltip>
      <PopoverContent
        align="end"
        sideOffset={12}
        className="w-[380px] max-w-[calc(100vw-2rem)] rounded-xl border-0 bg-white p-0 shadow-[0px_12px_16px_-4px_rgba(10,13,18,0.08),0px_4px_6px_-2px_rgba(10,13,18,0.03)]"
      >
        <div className="flex items-center justify-between border-b border-[#E7EAE6] px-4 py-3">
          <h3 className="text-[15px] font-semibold text-[#0C0E0C]">Actividad del club</h3>
        </div>

        <div className="max-h-[360px] overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <div className="size-5 animate-spin rounded-full border-2 border-[#E7EAE6] border-t-[#2a6b4a]" />
            </div>
          ) : recent.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <Bell className="mx-auto size-8 text-[#d1d0cb]" strokeWidth={1.5} />
              <p className="mt-2 text-[13px] text-[#9ca3af]">Sin actividad reciente</p>
              <p className="mt-0.5 text-[12px] text-[#b0b3ad]">
                Las respuestas a convocatorias y los entrenamientos del plantel aparecen acá.
              </p>
            </div>
          ) : (
            recent.map((item) => {
              const v = describe(item)
              const isUnread = new Date(item.at).getTime() > lastSeen
              return (
                <div
                  key={item.id}
                  className={cn(
                    'flex w-full items-start gap-3 border-b border-[#f3f4f6] px-4 py-3 text-left last:border-b-0',
                    isUnread ? 'bg-[#f4f9f4]/60' : 'bg-white',
                  )}
                  style={{ borderLeft: `3px solid ${v.accent}` }}
                >
                  <div className={cn('mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full', v.bg)}>
                    {v.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={cn('text-[13px] leading-snug text-[#0C0E0C]', isUnread && 'font-semibold')}>
                      {v.title}
                    </p>
                    {v.sub && <p className="mt-0.5 truncate text-[12px] text-[#667069]">{v.sub}</p>}
                    <p className="mt-0.5 text-[11px] text-[#8A928C]">{formatRelativeDate(item.at)}</p>
                  </div>
                  {isUnread && <span className="mt-2 size-2 shrink-0 rounded-full bg-[#3db870]" />}
                </div>
              )
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
