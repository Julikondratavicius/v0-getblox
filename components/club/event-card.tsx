'use client'

import { useRef, useState, type RefObject } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { IconBarbell as Dumbbell, IconTrophy as Trophy, IconBolt as Zap, IconStethoscope as Stethoscope, IconPlane as Plane, IconBuilding as Building2, IconMapPin as MapPin, IconCircleCheck as CheckCircle2, IconCircleX as XCircle, IconHelpCircle as HelpCircle, IconClock as Clock, IconUsers as Users, IconCheck as Check, IconX as X, IconAlertCircle as AlertCircle, IconHome as Home, IconExternalLink as ExternalLink, IconPencil as Pencil, IconTrash as Trash2, IconChevronDown as ChevronDown, IconActivity as Activity, IconLoader2 as Loader2, IconClipboardList as ClipboardList, IconShare3 as Share3 } from '@tabler/icons-react'
import { IconX, IconHelpCircle } from '@tabler/icons-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { toast } from 'sonner'
import type { ClubEvent, CallUp, EventCardState, EventPlanItem, EventType } from '@/lib/club/calendar-types'
import { EVENT_TYPE_COLOR, EVENT_TYPE_LABEL, PARTIDO_GRADIENT } from '@/lib/club/calendar-types'
import { AVAILABILITY_OPTIONS } from '@/components/club/brand'
import { ConvocatoriaBuilder } from '@/components/club/convocatoria-builder'
import { IconTooltip } from '@/components/shared/icon-tooltip'
import { downloadBlob, generateCardPng } from '@/lib/athletes/export/generateCard'

const EVENT_SHARE_CARD_WIDTH = 1080
const EVENT_SHARE_CARD_MIN_HEIGHT = 1920

const EVENT_ICON: Record<EventType, React.ReactNode> = {
  entrenamiento: <Dumbbell    className="size-4" strokeWidth={2} />,
  partido:       <Trophy      className="size-4" strokeWidth={2} />,
  gimnasio:      <Zap         className="size-4" strokeWidth={2} />,
  fisio:         <Stethoscope className="size-4" strokeWidth={2} />,
  viaje:         <Plane       className="size-4" strokeWidth={2} />,
  institucional: <Building2   className="size-4" strokeWidth={2} />,
}

function formatTime(iso: string, timeTbd = false) {
  return timeTbd ? 'A definir' : format(new Date(iso), 'HH:mm', { locale: es })
}

function formatEventDate(iso: string, timeTbd = false) {
  return cap(format(
    new Date(iso),
    timeTbd ? "EEEE d 'de' MMMM · 'Horario a definir'" : "EEEE d 'de' MMMM · HH:mm 'hs'",
    { locale: es },
  ))
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function safeFilename(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'evento'
}

function eventPublicUrl(eventId: string) {
  if (typeof window === 'undefined') return `/e/${eventId}`
  return `${window.location.origin}/e/${eventId}`
}

function formatAgendaDuration(duration: string | null | undefined, fallback?: string) {
  const value = duration?.trim()
  if (!value) return fallback ?? ''
  if (/^\d+$/.test(value)) return `${value} min`
  return value
}

type AgendaSection = {
  label: string
  items: Array<{ item: EventPlanItem; originalIndex: number }>
}

/** Agrupa etiquetas consecutivas sin alterar el orden planificado del entrenamiento. */
function buildAgendaSections(items: EventPlanItem[]): AgendaSection[] {
  return items.reduce<AgendaSection[]>((sections, item, originalIndex) => {
    const label = item.group?.trim() ?? ''
    const current = sections[sections.length - 1]

    if (current?.label === label) {
      current.items.push({ item, originalIndex })
      return sections
    }

    sections.push({ label, items: [{ item, originalIndex }] })
    return sections
  }, [])
}

function buildEventShareText(event: ClubEvent, clubName?: string) {
  const blocks = (event.plan_items ?? [])
    .slice(0, 5)
    .map((item, index) => `${index + 1}. ${item.duration ? `${formatAgendaDuration(item.duration)} - ` : ''}${item.activity}${item.group ? ` (${item.group})` : ''}`)

  return [
    `*${EVENT_TYPE_LABEL[event.type]}*`,
    event.title,
    formatEventDate(event.starts_at, event.time_tbd),
    event.location ? `Lugar: ${event.location}` : null,
    event.meeting_point ? `Punto de encuentro: ${event.meeting_point}` : null,
    event.competition ? `Competencia: ${event.competition}` : null,
    event.instructions ? `Indicaciones: ${event.instructions}` : null,
    blocks.length > 0 ? `\nBloques:\n${blocks.join('\n')}` : null,
    clubName ? `\n${clubName}` : null,
    eventPublicUrl(event.id),
  ].filter(Boolean).join('\n')
}

interface EventCardProps {
  event:    ClubEvent
  callUp?:  CallUp | null
  state:    EventCardState
  isStaff:  boolean
  isPast?:  boolean
  playerId?: string
  token:    string
  onCallUpChange?: (updated: CallUp) => void
  canManage?: boolean
  onEdit?: (event: ClubEvent) => void
  onDelete?: (event: ClubEvent) => void
  // Armado de convocatoria (solo staff, partido)
  clubId?:   string
  slug?:     string
  clubName?: string
  onConvocatoriaSaved?: (eventId: string, convocados: number) => void
}

export function EventCard({
  event, callUp, state, isStaff, isPast = false, playerId, token, onCallUpChange,
  canManage = false, onEdit, onDelete,
  clubId, slug, clubName, onConvocatoriaSaved,
}: EventCardProps) {
  const shareRef = useRef<HTMLDivElement>(null)
  const [localState, setLocalState] = useState<EventCardState>(state)
  const [localCallUp, setLocalCallUp] = useState<CallUp | null>(callUp ?? null)
  const [submitting, setSubmitting] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [showConvocatoria, setShowConvocatoria] = useState(false)

  // El modal solo se usa para VER respuestas de un entrenamiento. La convocatoria
  // de un partido se arma en su propia pantalla, desde la card del partido.
  // En entrenamiento/gimnasio el staff ve la disponibilidad (solo lectura).
  const canSeeResponses = isStaff
    && (event.type === 'entrenamiento' || event.type === 'gimnasio')
    && !!clubId
    && !!slug

  const isPartido = event.type === 'partido'
  const colors = EVENT_TYPE_COLOR[event.type]
  const hasDetails = !!event.description || (event.plan_items?.length ?? 0) > 0
  const shareUrl = eventPublicUrl(event.id)

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      toast.success('Link copiado')
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = shareUrl
      textarea.style.position = 'fixed'
      textarea.style.left = '-9999px'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      textarea.remove()
      toast.success('Link copiado')
    }
  }

  async function downloadShareImage() {
    if (!shareRef.current || sharing) return
    setSharing(true)
    try {
      const width = Math.max(EVENT_SHARE_CARD_WIDTH, Math.ceil(shareRef.current.scrollWidth))
      const height = Math.max(EVENT_SHARE_CARD_MIN_HEIGHT, Math.ceil(shareRef.current.scrollHeight))
      const blob = await generateCardPng(shareRef.current, { width, height })
      const filename = `evento-${safeFilename(event.title)}.png`
      downloadBlob(blob, filename)
      toast.success('Imagen completa descargada')
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        console.error('[event share]', err)
        toast.error('No pudimos generar la imagen')
      }
    } finally {
      setSharing(false)
    }
  }

  async function declareAvailability(declared: string) {
    if (!playerId || submitting) return
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch(
        `/api/club/availability?event_id=${event.id}&player_id=${playerId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ availability_declared: declared }),
        },
      )
      const data = await res.json() as { call_up?: CallUp; error?: string }
      if (!res.ok || !data.call_up) {
        setError(data.error ?? 'No se pudo guardar. Probá de nuevo.')
        return
      }
      setLocalCallUp(data.call_up)
      setLocalState('availability_declared')
      onCallUpChange?.(data.call_up)
    } catch {
      setError('Sin conexión. Probá de nuevo.')
    } finally {
      setSubmitting(false)
    }
  }

  async function confirmCallUp(status: 'confirmado' | 'rechazado') {
    if (!localCallUp || submitting) return
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch(
        `/api/club/callup?call_up_id=${localCallUp.id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ status }),
        },
      )
      const data = await res.json() as { call_up?: CallUp; error?: string }
      if (!res.ok || !data.call_up) {
        setError(data.error ?? 'No se pudo guardar. Probá de nuevo.')
        return
      }
      setLocalCallUp(data.call_up)
      setLocalState(status === 'confirmado' ? 'called_up_confirmed' : 'called_up_rejected')
      onCallUpChange?.(data.call_up)
    } catch {
      setError('Sin conexión. Probá de nuevo.')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Card de partido (destacada, gradiente brand) ──────────────────────────
  if (isPartido) {
    return (
      <>
      <motion.div
        layout
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: isPast ? 0.6 : 1, y: 0 }}
        className="overflow-hidden rounded-2xl"
        style={{ background: PARTIDO_GRADIENT }}
      >
        <div className="h-[3px] w-full bg-[var(--admin-btn)]" />
        <div className="flex flex-col gap-4 p-4 sm:p-5">
          {/* Fila superior: badges + acciones */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#72e0a0]/30 bg-[#72e0a0]/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#72e0a0]">
                <Trophy className="size-3" strokeWidth={2.5} /> Partido
              </span>
              {event.is_home !== null && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/8 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest text-white/60">
                  {event.is_home
                    ? <><Home className="size-3" /> Local</>
                    : <><ExternalLink className="size-3" /> Visitante</>}
                </span>
              )}
            </div>
            {isStaff && canManage && (
              <EventActions
                dark
                sharing={sharing}
                onShare={() => setShareOpen(true)}
                onEdit={() => onEdit?.(event)}
                onDelete={() => onDelete?.(event)}
              />
            )}
          </div>

          {/* Título + competencia */}
          <div>
            <p className="text-[22px] font-black leading-tight tracking-tight text-white">{event.title}</p>
            {event.competition && (
              <p className="mt-1 text-[12px] font-medium text-white/45">{event.competition}</p>
            )}
          </div>

          {/* Hora + ubicación */}
          <div className="flex items-center gap-3 text-[13px]">
            <span className="font-black tabular-nums text-[#72e0a0]">{formatTime(event.starts_at, event.time_tbd)}</span>
            {event.location && (
              <>
                <span className="text-white/20">·</span>
                <span className="flex items-center gap-1 text-white/50">
                  <MapPin className="size-3 shrink-0" strokeWidth={2} />{event.location}
                </span>
              </>
            )}
          </div>

          {/* Resumen de convocatoria — solo staff */}
          {isStaff && event.call_up_summary && event.call_up_summary.convocados > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/10 pt-3 text-[12px]">
              <span className="flex items-center gap-1 text-white/75">
                <Users className="size-3.5" />{event.call_up_summary.convocados} convocados
              </span>
              <span className="flex items-center gap-1 font-bold text-[#72e0a0]">
                <Check className="size-3.5" />{event.call_up_summary.confirmados} confirmados
              </span>
              {event.call_up_summary.sin_responder > 0 && (
                <span className="flex items-center gap-1 text-[#fbbf24]">
                  <Clock className="size-3.5" />{event.call_up_summary.sin_responder} sin responder
                </span>
              )}
            </div>
          )}

          {/*
            La convocatoria NO se arma desde acá. Se arma desde el botón del
            partido, arriba a la derecha, porque es de la jornada entera: dos
            entradas para lo mismo (una por card y una por partido) hacían pensar
            que eran cosas distintas.
          */}

          {/* Resumen de Pulse — solo staff */}
          {isStaff && event.checkin_summary && (
            <CheckinSummary summary={event.checkin_summary} dark />
          )}

          {/* Zona de interacción del jugador */}
          {hasDetails && (
            <EventDetails
              event={event}
              dark
              expanded={expanded}
              onToggle={() => setExpanded((v) => !v)}
            />
          )}

          {!isStaff && (
            <AnimatePresence mode="wait">
              <motion.div
                key={localState}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                className="overflow-hidden"
              >
                <PlayerCallUpZone
                  state={localState}
                  callUp={localCallUp}
                  submitting={submitting}
                  onDeclare={declareAvailability}
                  onConfirm={confirmCallUp}
                />
              </motion.div>
            </AnimatePresence>
          )}

          {error && (
            <p className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-[12px] text-[#fca5a5]">
              <AlertCircle className="size-3.5 shrink-0" />{error}
            </p>
          )}
        </div>
      </motion.div>

      {isStaff && canManage && (
        <HiddenEventShareCard refEl={shareRef} event={event} clubName={clubName} />
      )}
      {isStaff && canManage && shareOpen && (
        <EventShareDialog
          eventTitle={event.title}
          shareUrl={shareUrl}
          sharing={sharing}
          onCopy={() => { void copyShareLink() }}
          onDownload={() => { void downloadShareImage() }}
          onClose={() => setShareOpen(false)}
        />
      )}
      </>
    )
  }

  // ── Card normal (blanca, compacta) ────────────────────────────────────────
  return (
    <>
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: isPast ? 0.55 : 1, y: 0 }}
      className="rounded-2xl border border-[#E5E5E5] bg-white p-3.5 sm:p-4"
    >
      <div className="flex items-center gap-3">
      {/* Hora a la izquierda */}
      <div className="flex w-12 shrink-0 flex-col items-center">
        <span className="text-[14px] font-black tabular-nums text-[#0A0A0A]">{formatTime(event.starts_at, event.time_tbd)}</span>
      </div>
      {/* Separador de color */}
      <div className="h-10 w-1 shrink-0 rounded-full" style={{ background: colors.text }} />
      {/* Contenido */}
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-lg"
          style={{ background: colors.bg, color: colors.text }}
        >
          {EVENT_ICON[event.type]}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[14px] font-bold text-[#0A0A0A]">{event.title}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#525252]">
            <span>{EVENT_TYPE_LABEL[event.type]}</span>
            {event.location && (
              <>
                <span className="text-[#d6d5d0]">·</span>
                <span className="inline-flex items-center gap-0.5 truncate">
                  <MapPin className="size-3 shrink-0" strokeWidth={2} />{event.location}
                </span>
              </>
            )}
          </p>
        </div>
      </div>
      {isStaff && canManage && (
        <EventActions
          sharing={sharing}
          onShare={() => setShareOpen(true)}
          onEdit={() => onEdit?.(event)}
          onDelete={() => onDelete?.(event)}
        />
      )}
      </div>
      {hasDetails && (
        <EventDetails
          event={event}
          expanded={expanded}
          onToggle={() => setExpanded((v) => !v)}
        />
      )}
      {isStaff && event.checkin_summary && (
        <div className="mt-3">
          <CheckinSummary summary={event.checkin_summary} dark={false} />
        </div>
      )}
      {canSeeResponses && (
        <button
          type="button"
          onClick={() => setShowConvocatoria(true)}
          className="mt-3 inline-flex h-8 w-fit items-center gap-1.5 rounded-lg bg-[#f0f9f4] px-3 text-[12px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#e5f6ec]"
        >
          <ClipboardList className="size-3.5" /> Ver respuestas
        </button>
      )}
    </motion.div>

    {showConvocatoria && clubId && slug && (
      <ConvocatoriaBuilder
        event={event}
        clubId={clubId}
        slug={slug}
        clubName={clubName ?? 'tu club'}
        mode="respuestas"
        onClose={() => setShowConvocatoria(false)}
      />
    )}
    {isStaff && canManage && (
      <HiddenEventShareCard refEl={shareRef} event={event} clubName={clubName} />
    )}
    {isStaff && canManage && shareOpen && (
      <EventShareDialog
        eventTitle={event.title}
        shareUrl={shareUrl}
        sharing={sharing}
        onCopy={() => { void copyShareLink() }}
        onDownload={() => { void downloadShareImage() }}
        onClose={() => setShareOpen(false)}
      />
    )}
    </>
  )
}

// ── Resumen de Pulse (check-ins post-evento) — solo staff ────────────────────

const FEELING_EMOJI = ['', '😣', '😕', '😐', '🙂', '😄']

function feelingEmoji(avg: number | null): string {
  if (avg == null) return ''
  return FEELING_EMOJI[Math.max(1, Math.min(5, Math.round(avg)))] ?? ''
}

function rpeTone(rpe: number | null, dark: boolean): string {
  if (rpe == null) return dark ? 'text-white/75' : 'text-[#525252]'
  if (rpe <= 3) return 'text-[#2a6b4a]'
  if (rpe <= 6) return 'text-[#d4a024]'
  if (rpe <= 8) return 'text-[#e07a2a]'
  return 'text-[#e04a6b]'
}

function CheckinSummary({
  summary,
  dark,
}: {
  summary: NonNullable<ClubEvent['checkin_summary']>
  dark: boolean
}) {
  const [open, setOpen] = useState(false)
  if (summary.responded === 0) return null

  return (
    <div className={`border-t pt-3 ${dark ? 'border-white/10' : 'border-[#E5E5E5]'}`}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-x-3 gap-y-1 text-[12px]"
      >
        <span className={`flex items-center gap-1 font-bold ${dark ? 'text-[#72e0a0]' : 'text-[#2a6b4a]'}`}>
          <Activity className="size-3.5" />Pulse · {summary.responded}
        </span>
        {summary.avg_rpe != null && (
          <span className={`flex items-center gap-1 font-bold ${rpeTone(summary.avg_rpe, dark)}`}>
            RPE {summary.avg_rpe}
          </span>
        )}
        {summary.avg_feeling != null && (
          <span className="text-[14px] leading-none">{feelingEmoji(summary.avg_feeling)}</span>
        )}
        <ChevronDown className={`ml-auto size-4 transition-transform ${open ? 'rotate-180' : ''} ${dark ? 'text-white/40' : 'text-[#b8b7b2]'}`} />
      </button>

      {open && (
        <ul className="mt-2 flex flex-col gap-1.5">
          {summary.entries.map((e, i) => (
            <li
              key={i}
              className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] ${dark ? 'bg-white/5' : 'bg-[#FAFAFA]'}`}
            >
              <span className="text-[14px] leading-none">{feelingEmoji(e.feeling)}</span>
              <span className={`min-w-0 flex-1 truncate font-semibold ${dark ? 'text-white/85' : 'text-[#0A0A0A]'}`}>
                {e.player}
              </span>
              {e.rpe != null && (
                <span className={`shrink-0 font-bold ${rpeTone(e.rpe, dark)}`}>RPE {e.rpe}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ── Zona de interacción del jugador (sobre fondo oscuro de partido) ──────────

function EventActions({
  dark = false, sharing = false, onShare, onEdit, onDelete,
}: {
  dark?: boolean
  sharing?: boolean
  onShare?: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const buttonClass = dark
    ? 'text-white/75 hover:bg-white/10 hover:text-white focus-visible:ring-white/20'
    : 'text-[#525252] hover:bg-[#E5E5E5] hover:text-[#0A0A0A] focus-visible:ring-[#2a6b4a]/20'

  return (
    <div className="flex shrink-0 items-center gap-1">
      {onShare && (
        <IconTooltip label="Compartir evento">
          <button
            type="button"
            onClick={onShare}
            disabled={sharing}
            aria-label="Compartir evento"
            className={`flex size-8 cursor-pointer items-center justify-center rounded-lg transition-[background-color,color,transform] active:scale-[0.97] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 ${buttonClass}`}
          >
            {sharing ? <Loader2 className="size-4 animate-spin" /> : <Share3 className="size-4" />}
          </button>
        </IconTooltip>
      )}
      <IconTooltip label="Editar evento">
        <button
          type="button"
          onClick={onEdit}
          aria-label="Editar evento"
          className={`flex size-8 cursor-pointer items-center justify-center rounded-lg transition-[background-color,color,transform] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 ${buttonClass}`}
        >
          <Pencil className="size-4" />
        </button>
      </IconTooltip>
      <IconTooltip label="Eliminar evento">
        <button
          type="button"
          onClick={onDelete}
          aria-label="Eliminar evento"
          className={`flex size-8 cursor-pointer items-center justify-center rounded-lg transition-[background-color,color,transform] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 ${dark ? 'text-white/65 hover:bg-white/10 hover:text-[#fca5a5] focus-visible:ring-white/20' : 'text-[#dc2626] hover:bg-[#fee2e2] focus-visible:ring-[#dc2626]/20'}`}
        >
          <Trash2 className="size-4" />
        </button>
      </IconTooltip>
    </div>
  )
}

function EventShareDialog({
  eventTitle,
  shareUrl,
  sharing,
  onCopy,
  onDownload,
  onClose,
}: {
  eventTitle: string
  shareUrl: string
  sharing: boolean
  onCopy: () => void
  onDownload: () => void
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0A0A0A]/45 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label="Compartir evento">
      <div className="w-full max-w-[560px] rounded-2xl border border-[#E5E5E5] bg-white p-5 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[20px] font-black text-[#0A0A0A]">Compartir evento</p>
            <p className="mt-1 truncate text-[13px] font-bold text-[#525252]">{eventTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#525252] hover:bg-[#F4F7F3] hover:text-[#0A0A0A]"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <span className="mb-1.5 block text-[12px] font-black text-[#0A0A0A]">Link del evento</span>
            <div className="flex items-stretch gap-2">
              <input
                value={shareUrl}
                disabled
                className="min-w-0 flex-1 rounded-lg border border-[#E5E5E5] bg-[#F4F7F3] px-3.5 py-3 text-[13px] font-bold text-[#525252] outline-none"
              />
              <button
                type="button"
                onClick={onCopy}
                className="flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg bg-[#0c1e14] px-5 text-[14px] font-black text-white transition-colors hover:bg-[#153722]"
              >
                Copiar
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 border-t border-[#E5E5E5] pt-5">
          <button
            type="button"
            onClick={onDownload}
            disabled={sharing}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#DCE4DB] bg-white px-4 text-[14px] font-black text-[#2a6b4a] transition-[background-color,transform] hover:bg-[#f0f9f4] active:scale-[0.98] disabled:opacity-60"
          >
            {sharing ? <Loader2 className="size-4 animate-spin" /> : <Share3 className="size-4" />}
            {sharing ? 'Preparando imagen completa…' : 'Descargar imagen para WhatsApp'}
          </button>
        </div>
      </div>
    </div>
  )
}

function HiddenEventShareCard({
  refEl,
  event,
  clubName,
}: {
  refEl: RefObject<HTMLDivElement | null>
  event: ClubEvent
  clubName?: string
}) {
  return (
    <div style={{ position: 'fixed', left: -9999, top: -9999, pointerEvents: 'none' }}>
      <div ref={refEl} style={{ width: EVENT_SHARE_CARD_WIDTH }}>
        <EventShareCard event={event} clubName={clubName} />
      </div>
    </div>
  )
}

function EventShareCard({ event, clubName }: { event: ClubEvent; clubName?: string }) {
  const planItems = event.plan_items ?? []
  const agendaSections = buildAgendaSections(planItems)
  const isMatch = event.type === 'partido'
  const title = isMatch && event.opponent ? `vs ${event.opponent}` : event.title
  const date = formatEventDate(event.starts_at)
  const color = EVENT_TYPE_COLOR[event.type]
  const activityCount = `${planItems.length} ${planItems.length === 1 ? 'actividad' : 'actividades'}`

  return (
    <div
      style={{
        width: EVENT_SHARE_CARD_WIDTH,
        minHeight: EVENT_SHARE_CARD_MIN_HEIGHT,
        boxSizing: 'border-box',
        background: isMatch ? PARTIDO_GRADIENT : 'linear-gradient(180deg, #0c1e14 0, #14271c 880px, #FAFAFA 880px, #FAFAFA 100%)',
        color: '#ffffff',
        fontFamily: 'DM Sans, Inter, Arial, sans-serif',
        position: 'relative',
        overflow: 'visible',
        padding: 72,
        display: 'flex',
      }}
    >
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(circle at 82% 12%, rgba(114,224,160,0.2), transparent 30%)' }} />
      <div style={{ position: 'relative', width: '100%', minWidth: 0, flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 28 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 14, border: '2px solid rgba(114,224,160,0.38)', background: 'rgba(114,224,160,0.12)', borderRadius: 999, padding: '14px 24px', color: '#72e0a0', fontSize: 28, fontWeight: 900, textTransform: 'uppercase', letterSpacing: 2 }}>
            {EVENT_TYPE_LABEL[event.type]}
          </div>
          <div style={{ color: 'rgba(255,255,255,0.72)', fontSize: 30, fontWeight: 800 }}>BLOX</div>
        </div>

        <div style={{ marginTop: 72 }}>
          {clubName && <div style={{ color: '#72e0a0', fontSize: 30, fontWeight: 900, marginBottom: 18 }}>{clubName}</div>}
          <h1 style={{ margin: 0, fontSize: title.length > 28 ? 56 : 66, lineHeight: 1.04, fontWeight: 1000, letterSpacing: 0, maxWidth: 900 }}>{title}</h1>
          {event.competition && <p style={{ margin: '18px 0 0', color: 'rgba(255,255,255,0.62)', fontSize: 28, fontWeight: 700 }}>{event.competition}</p>}
        </div>

        <div style={{ marginTop: 42, display: 'grid', gap: 16 }}>
          <ShareMeta label="Fecha" value={date} dark />
          {event.location && <ShareMeta label="Lugar" value={event.location} dark />}
          {event.meeting_point && <ShareMeta label="Encuentro" value={event.meeting_point} dark />}
        </div>

        <div style={{ marginTop: 52, flex: 1, borderRadius: 42, background: '#ffffff', color: '#0A0A0A', padding: 46, boxShadow: '0 32px 90px rgba(0,0,0,0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <span style={{ width: 18, height: 18, borderRadius: 999, background: color.text }} />
              <h2 style={{ margin: 0, fontSize: 36, fontWeight: 1000 }}>Agenda del evento</h2>
            </div>
            {planItems.length > 0 && (
              <span style={{ flexShrink: 0, borderRadius: 999, background: '#EAF6EF', padding: '9px 16px', color: '#2a6b4a', fontSize: 21, fontWeight: 900 }}>
                {activityCount}
              </span>
            )}
          </div>

          {event.description && (
            <p style={{ margin: '28px 0 0', color: '#525252', fontSize: 30, lineHeight: 1.35, fontWeight: 650 }}>{event.description}</p>
          )}

          {planItems.length > 0 ? (
            <div style={{ marginTop: 34, display: 'grid', gap: 30 }}>
              {agendaSections.map((section, sectionIndex) => (
                <div key={`${section.label || 'agenda'}-${sectionIndex}`}>
                  {section.label && (
                    <div style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 12, color: '#2a6b4a' }}>
                      <span style={{ width: 9, height: 9, flexShrink: 0, borderRadius: 999, background: '#72e0a0' }} />
                      <span style={{ fontSize: 21, fontWeight: 1000, letterSpacing: 1.5, textTransform: 'uppercase' }}>{section.label}</span>
                      <span style={{ height: 2, flex: 1, background: '#E3EAE4' }} />
                    </div>
                  )}

                  <div style={{ display: 'grid', gap: 12 }}>
                    {section.items.map(({ item, originalIndex }) => (
                      <div
                        key={item.id ?? `${item.activity}-${originalIndex}`}
                        style={{
                          minHeight: 82,
                          display: 'grid',
                          gridTemplateColumns: '132px 1fr',
                          gap: 20,
                          alignItems: 'center',
                          border: '1px solid #E4EAE4',
                          borderRadius: 20,
                          background: '#F7F9F6',
                          padding: '18px 20px',
                        }}
                      >
                        <div
                          style={{
                            display: 'inline-flex',
                            minWidth: 104,
                            justifyContent: 'center',
                            justifySelf: 'start',
                            borderRadius: 999,
                            background: '#E5F4EB',
                            padding: '8px 12px',
                            color: '#2a6b4a',
                            fontSize: 23,
                            fontWeight: 1000,
                            fontVariantNumeric: 'tabular-nums',
                          }}
                        >
                          {formatAgendaDuration(item.duration, `#${originalIndex + 1}`)}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <p style={{ margin: 0, color: '#0A0A0A', fontSize: 28, lineHeight: 1.2, fontWeight: 950 }}>{item.activity}</p>
                          {item.notes && (
                            <p style={{ margin: '7px 0 0', color: '#525252', fontSize: 22, lineHeight: 1.34, fontWeight: 650 }}>{item.notes}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ marginTop: 34, borderRadius: 24, background: '#F4F7F3', padding: 28 }}>
              <p style={{ margin: 0, color: '#525252', fontSize: 30, lineHeight: 1.35, fontWeight: 700 }}>
                {event.instructions || event.share_message || 'Revisá el detalle del evento y confirmá la información con el cuerpo técnico.'}
              </p>
            </div>
          )}

          {event.instructions && planItems.length > 0 && (
            <div style={{ marginTop: 30, borderTop: '2px solid #E5E5E5', paddingTop: 26 }}>
              <p style={{ margin: 0, color: '#525252', fontSize: 27, lineHeight: 1.35, fontWeight: 750 }}>{event.instructions}</p>
            </div>
          )}
        </div>

        <div style={{ marginTop: 34, display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: isMatch ? 'rgba(255,255,255,0.7)' : '#525252', fontSize: 26, fontWeight: 800 }}>
          <span>Evento del calendario</span>
          <span>BLOX</span>
        </div>
      </div>
    </div>
  )
}

function ShareMeta({ label, value, dark }: { label: string; value: string; dark?: boolean }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '155px 1fr', gap: 20, alignItems: 'center' }}>
      <span style={{ color: dark ? 'rgba(255,255,255,0.46)' : '#737373', fontSize: 25, fontWeight: 900, textTransform: 'uppercase', letterSpacing: 1.4 }}>{label}</span>
      <span style={{ color: dark ? '#ffffff' : '#0A0A0A', fontSize: 31, lineHeight: 1.22, fontWeight: 900 }}>{value}</span>
    </div>
  )
}

function EventDetails({
  event, dark = false, expanded, onToggle,
}: {
  event: ClubEvent
  dark?: boolean
  expanded: boolean
  onToggle: () => void
}) {
  const planItems = event.plan_items ?? []

  return (
    <div className={dark ? 'border-t border-white/10 pt-3' : 'mt-3 border-t border-[#E5E5E5] pt-3'}>
      <button
        type="button"
        onClick={onToggle}
        className={`flex min-h-[36px] w-full items-center justify-between rounded-lg px-3 text-[12px] font-bold transition-[background-color,transform] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 ${
          dark ? 'bg-white/10 text-white/80 hover:bg-white/15 focus-visible:ring-white/20' : 'bg-[#FAFAFA] text-[#2a6b4a] hover:bg-[#f0f9f4] focus-visible:ring-[#2a6b4a]/20'
        }`}
      >
        <span>Ver detalle</span>
        <ChevronDown className={`size-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div className="pt-3">
              {event.description && (
                <p className={dark ? 'text-[13px] leading-5 text-white/75' : 'text-[13px] leading-5 text-[#525252]'}>
                  {event.description}
                </p>
              )}
              {planItems.length > 0 && (
                <div className="mt-3 flex flex-col gap-2">
                  {planItems.map((item, index) => (
                    <div
                      key={item.id ?? `${item.activity}-${index}`}
                      className={`grid grid-cols-1 gap-1 rounded-xl px-3 py-2.5 text-[12px] sm:grid-cols-[72px_1fr] ${
                        dark ? 'bg-white/10 text-white/78' : 'bg-[#FAFAFA] text-[#525252]'
                      }`}
                    >
                      <span className={dark ? 'font-black tabular-nums text-[#72e0a0]' : 'font-black tabular-nums text-[#2a6b4a]'}>
                        {formatAgendaDuration(item.duration, '-')}
                      </span>
                      <div className="min-w-0">
                        <p className={dark ? 'font-bold text-white' : 'font-bold text-[#0A0A0A]'}>
                          {item.activity}
                        </p>
                        {(item.group || item.notes) && (
                          <p className={dark ? 'mt-0.5 text-white/55' : 'mt-0.5 text-[#525252]'}>
                            {[item.group, item.notes].filter(Boolean).join(' - ')}
                          </p>
                        )}
                        {item.video_url && (
                          <a
                            href={item.video_url}
                            target="_blank"
                            rel="noreferrer"
                            className={`mt-2 inline-flex min-h-9 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-black transition-[background-color,transform] active:scale-[0.97] ${
                              dark ? 'bg-white/10 text-[#72e0a0] hover:bg-white/15' : 'bg-[#f0f9f4] text-[#2a6b4a] hover:bg-[#e5f6ec]'
                            }`}
                          >
                            Ver video <ExternalLink className="size-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function PlayerCallUpZone({
  state, callUp, submitting, onDeclare, onConfirm,
}: {
  state:      EventCardState
  callUp:     CallUp | null
  submitting: boolean
  onDeclare:  (v: string) => void
  onConfirm:  (v: 'confirmado' | 'rechazado') => void
}) {
  if (state === 'no_callup' || state === 'staff_view') return null

  // A — ventana abierta, sin respuesta
  if (state === 'pending_availability') {
    return (
      <div className="border-t border-white/10 pt-4">
        <p className="mb-3 text-[12px] font-bold uppercase tracking-widest text-white/60">¿Vas a estar disponible?</p>
        <div className="grid grid-cols-2 gap-2">
          {AVAILABILITY_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              disabled={submitting}
              onClick={() => onDeclare(opt.value)}
              className="flex items-start gap-2.5 rounded-xl px-3 py-3 text-left transition-all active:scale-[0.97] disabled:opacity-60 hover:brightness-110"
              style={{ background: `${opt.bg}18`, border: `1.5px solid ${opt.color}28` }}
            >
              <opt.icon className="mt-0.5 size-[18px] shrink-0" style={{ color: opt.color }} stroke={1.75} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold leading-tight" style={{ color: opt.color }}>{opt.label}</p>
                <p className="mt-0.5 text-[11px] leading-tight text-white/45">{opt.sublabel}</p>
              </div>
              {submitting && (
                <Loader2 className="size-3.5 shrink-0 animate-spin self-center" style={{ color: opt.color }} />
              )}
            </button>
          ))}
        </div>
      </div>
    )
  }

  // B — respondió, esperando convocatoria
  if (state === 'availability_declared' && callUp) {
    const d = callUp.availability_declared
    // Buscar en las opciones de disponibilidad
    const opt = AVAILABILITY_OPTIONS.find((o) => o.value === d)
    const Icon = opt?.icon ?? (d === 'no_disponible' ? IconX : IconHelpCircle)
    const label = opt?.label ?? (d === 'no_disponible' ? 'No disponible' : d === 'duda' ? 'Tengo duda' : d ?? '—')
    const color = opt?.color ?? (d === 'no_disponible' ? '#B42318' : '#B76A00')
    return (
      <div
        className="flex items-center gap-2.5 rounded-xl border border-white/10 px-3 py-2.5 text-[13px]"
        style={{ background: `${opt?.bg ?? '#ffffff'}14` }}
      >
        <Icon className="size-4 shrink-0" style={{ color }} stroke={1.75} />
        <div>
          <p className="font-bold" style={{ color }}>Respondiste: {label}</p>
          <p className="text-[11px] text-white/40">Esperando convocatoria del cuerpo técnico</p>
        </div>
      </div>
    )
  }

  // C — no convocado
  if (state === 'not_called_up') {
    return (
      <div className="flex items-center gap-2 border-t border-white/10 pt-3 text-[13px] text-white/55">
        <XCircle className="size-4" /><span>No estás en la convocatoria de este partido</span>
      </div>
    )
  }

  // D — convocado, pendiente
  if (state === 'called_up_pending') {
    return (
      <div className="rounded-xl border border-[#72e0a0]/30 bg-[#72e0a0]/10 p-3">
        <div className="mb-2.5 flex items-center gap-2">
          <AlertCircle className="size-4 text-[#72e0a0]" />
          <p className="text-[13px] font-bold text-white">¡Estás convocado! Confirmá tu asistencia</p>
        </div>
        <div className="flex gap-2">
          <AvailBtn label="Confirmo" icon={<Check className="size-4" />}
            loading={submitting} onClick={() => onConfirm('confirmado')}
            bg="#22c55e" text="#fff" />
          <AvailBtn label="No puedo ir" icon={<X className="size-4" />}
            loading={submitting} onClick={() => onConfirm('rechazado')}
            bg="rgba(255,255,255,0.12)" text="rgba(255,255,255,0.9)" />
        </div>
      </div>
    )
  }

  // D confirmado
  if (state === 'called_up_confirmed') {
    return (
      <div className="flex items-center gap-2 border-t border-white/10 pt-3 text-[13px] font-semibold text-[#72e0a0]">
        <CheckCircle2 className="size-4" /><span>Confirmado — ¡Nos vemos en la cancha!</span>
      </div>
    )
  }

  // D rechazado
  if (state === 'called_up_rejected') {
    return (
      <div className="flex items-center gap-2 border-t border-white/10 pt-3 text-[13px] text-[#fca5a5]">
        <XCircle className="size-4" /><span>Avisaste que no podés ir</span>
      </div>
    )
  }

  return null
}

function AvailBtn({
  label, icon, loading, onClick, bg, text,
}: {
  label: string
  icon: React.ReactNode
  loading: boolean
  onClick: () => void
  bg: string
  text: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-[13px] font-bold transition-[opacity,transform] active:scale-[0.98] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2a6b4a]/20"
      style={{ background: bg, color: text }}
    >
      {loading
        ? <div className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        : icon}
      <span>{label}</span>
    </button>
  )
}
