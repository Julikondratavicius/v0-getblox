'use client'

/**
 * AthleteCommentsFeed — lo que escribieron los atletas después de entrenar.
 *
 * Vive en el dashboard del club y en el del coach independiente. Hasta ahora
 * estos comentarios solo se veían entrando al perfil de cada atleta, uno por
 * uno; la campana avisaba "registró un entrenamiento" sin decir qué escribió.
 *
 * Es una ventana, no una bandeja: muestra los últimos comentarios de la
 * ventana y no lleva estado de leído. Por eso no necesita tabla ni migración.
 *
 * Las acciones cambian según el panel:
 *   · Club  → cambiar estado en el plantel + ver perfil + WhatsApp
 *   · Coach → ver perfil + WhatsApp (sus atletas no tienen estado de plantel)
 */

import * as React from 'react'
import Link from 'next/link'
import { formatDistanceToNowStrict } from 'date-fns'
import { es } from 'date-fns/locale'
import {
  IconMessage2 as MessageIcon,
  IconBrandWhatsapp as WhatsappIcon,
  IconChevronRight as ChevronRight,
  IconClock as ClockIcon,
  IconBolt as BoltIcon,
  IconCalendarMonth as CalendarIcon,
  IconActivityHeartbeat as PulseIcon,
} from '@tabler/icons-react'
import { Avatar } from '@/components/shared/avatar'
import { commentSignal, type AthleteComment } from '@/lib/feedback/athlete-comments'
import { cn } from '@/lib/utils'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  if (diffMs < 60_000) return 'recién'
  return `hace ${formatDistanceToNowStrict(new Date(iso), { locale: es })}`
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : '')).toUpperCase() || '?'
}

function formatDuration(min: number): string {
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

function whatsappHref(raw: string): string {
  return `https://wa.me/${raw.replace(/\D/g, '')}`
}

// ─── Ítem ─────────────────────────────────────────────────────────────────────

function CommentItem({
  item,
  profileHref,
  onChangeStatus,
}: {
  item: AthleteComment
  profileHref: string
  onChangeStatus?: (item: AthleteComment) => void
}) {
  const [expanded, setExpanded] = React.useState(false)
  const signal = commentSignal(item)

  // El texto puede ser largo: se muestra a 2 líneas y se despliega a pedido.
  // Solo ofrecemos "ver más" cuando realmente hay algo más que ver.
  const isLong = item.comment.length > 140

  return (
    <div className="flex gap-3 px-4 py-4 sm:px-5">
      <Avatar
        src={item.avatar_url}
        alt={item.athlete_name}
        className="size-10 shrink-0 rounded-xl bg-[#eef8f2] text-[12px] font-black text-[#2a6b4a]"
      >
        {initials(item.athlete_name)}
      </Avatar>

      <div className="min-w-0 flex-1">
        {/* Nombre + cuándo + señal */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[14px] font-bold text-[#0C0E0C]">{item.athlete_name}</span>
          <span className="text-[12px] text-[#8A928C]">{relativeTime(item.at)}</span>
          {signal && (
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wide"
              style={
                signal.tone === 'alert'
                  ? { background: '#FDECEC', color: '#B42318' }
                  : { background: '#FFF4DE', color: '#B76A00' }
              }
            >
              {signal.label}
            </span>
          )}
        </div>

        {/* El comentario */}
        <p
          className={cn(
            'mt-1.5 whitespace-pre-line text-[14px] leading-relaxed text-[#302f2b]',
            !expanded && isLong && 'line-clamp-2',
          )}
        >
          {item.comment}
        </p>
        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="mt-0.5 text-[12px] font-bold text-[#2a6b4a] hover:underline"
          >
            {expanded ? 'Ver menos' : 'Ver más'}
          </button>
        )}

        {/* Contexto: de dónde salió y con qué números */}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#8A928C]">
          <span className="inline-flex items-center gap-1">
            {item.source === 'calendar'
              ? <><CalendarIcon className="size-3.5" stroke={1.75} />{item.event_title ?? 'Evento del calendario'}</>
              : <><PulseIcon className="size-3.5" stroke={1.75} />Sesión de rutina</>}
          </span>
          {item.rpe != null && (
            <span className="inline-flex items-center gap-1">
              <BoltIcon className="size-3.5" stroke={1.75} />RPE {item.rpe}
            </span>
          )}
          {item.duration_minutes != null && item.duration_minutes > 0 && (
            <span className="inline-flex items-center gap-1">
              <ClockIcon className="size-3.5" stroke={1.75} />{formatDuration(item.duration_minutes)}
            </span>
          )}
          {item.feeling != null && (
            <span className="inline-flex items-center gap-1">Sensación {item.feeling}/5</span>
          )}
        </div>

        {/* Acciones */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {onChangeStatus && item.player_id && (
            <button
              type="button"
              onClick={() => onChangeStatus(item)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--admin-btn)] px-3 text-[12px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
            >
              Cambiar estado
            </button>
          )}
          <Link
            href={profileHref}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E7EAE6] bg-white px-3 text-[12px] font-semibold text-[#0C0E0C] transition-colors hover:bg-[#FAFBF8]"
          >
            Ver perfil
            <ChevronRight className="size-3.5" />
          </Link>
          {item.whatsapp && (
            <a
              href={whatsappHref(item.whatsapp)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E7EAE6] bg-white px-3 text-[12px] font-semibold text-[#166534] transition-colors hover:bg-[#f0f9f4]"
            >
              <WhatsappIcon className="size-3.5" stroke={1.75} />
              WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Feed ─────────────────────────────────────────────────────────────────────

export function AthleteCommentsFeed({
  items,
  loading = false,
  profileHref,
  onChangeStatus,
  title = 'Lo que dicen los atletas',
  className,
}: {
  items: AthleteComment[]
  loading?: boolean
  /** Adónde lleva "Ver perfil" — cambia entre el panel de club y el de coach. */
  profileHref: (item: AthleteComment) => string
  /** Solo club: los atletas del coach independiente no tienen estado de plantel. */
  onChangeStatus?: (item: AthleteComment) => void
  title?: string
  className?: string
}) {
  return (
    <div className={className}>
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="text-[11px] font-black uppercase tracking-[0.1em] text-[#b7b6b1]">{title}</h2>
        {items.length > 0 && (
          <span className="text-[11px] font-semibold text-[#8A928C]">últimos 14 días</span>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E7EAE6] bg-white">
        {loading ? (
          <div className="divide-y divide-[#F3F5F2]">
            {[0, 1].map((i) => (
              <div key={i} className="flex gap-3 px-5 py-4">
                <div className="size-10 shrink-0 animate-pulse rounded-xl bg-[#E7EAE6]" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-32 animate-pulse rounded bg-[#E7EAE6]" />
                  <div className="h-3 w-full animate-pulse rounded bg-[#E7EAE6]" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-[#F3F5F2]">
              <MessageIcon className="size-5 text-[#8A928C]" stroke={1.5} />
            </div>
            <p className="text-[14px] font-semibold text-[#0C0E0C]">Todavía nadie dejó comentarios</p>
            <p className="max-w-[320px] text-[12px] leading-5 text-[#667069]">
              Cuando tus atletas escriban algo al cerrar una sesión, lo vas a ver acá sin tener que
              entrar al perfil de cada uno.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#F3F5F2]">
            {items.map((item) => (
              <CommentItem
                key={item.id}
                item={item}
                profileHref={profileHref(item)}
                onChangeStatus={onChangeStatus}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
