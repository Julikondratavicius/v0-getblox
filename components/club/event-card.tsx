'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Dumbbell, Trophy, Zap, Stethoscope, Plane, Building2,
  MapPin, CheckCircle2, XCircle, HelpCircle, Clock, Users,
  Check, X, AlertCircle,
} from 'lucide-react'
import { format, isToday, isTomorrow } from 'date-fns'
import { es } from 'date-fns/locale'
import type { ClubEvent, CallUp, EventCardState, EventType } from '@/lib/club/calendar-types'
import { EVENT_TYPE_COLOR, EVENT_TYPE_LABEL } from '@/lib/club/calendar-types'

const EVENT_ICON: Record<EventType, React.ReactNode> = {
  entrenamiento: <Dumbbell  className="size-4" strokeWidth={2} />,
  partido:       <Trophy    className="size-4" strokeWidth={2} />,
  gimnasio:      <Zap       className="size-4" strokeWidth={2} />,
  fisio:         <Stethoscope className="size-4" strokeWidth={2} />,
  viaje:         <Plane     className="size-4" strokeWidth={2} />,
  institucional: <Building2 className="size-4" strokeWidth={2} />,
}

function formatTime(iso: string) {
  return format(new Date(iso), 'HH:mm', { locale: es })
}

interface EventCardProps {
  event:       ClubEvent
  callUp?:     CallUp | null       // la fila del jugador autenticado en event_call_ups
  state:       EventCardState
  isStaff:     boolean
  playerId?:   string
  token:       string
  onCallUpChange?: (updated: CallUp) => void
}

export function EventCard({
  event, callUp, state, isStaff, playerId, token, onCallUpChange,
}: EventCardProps) {
  const [localState, setLocalState] = useState<EventCardState>(state)
  const [localCallUp, setLocalCallUp] = useState<CallUp | null>(callUp ?? null)
  const [submitting, setSubmitting] = useState(false)

  const colors = EVENT_TYPE_COLOR[event.type]
  const isPartido = event.type === 'partido'

  async function declareAvailability(declared: 'disponible' | 'no_disponible' | 'duda') {
    if (!playerId || submitting) return
    setSubmitting(true)
    try {
      const res = await fetch(
        `/api/club/availability?event_id=${event.id}&player_id=${playerId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ availability_declared: declared }),
        },
      )
      const data = await res.json() as { call_up: CallUp }
      if (res.ok && data.call_up) {
        setLocalCallUp(data.call_up)
        setLocalState('availability_declared')
        onCallUpChange?.(data.call_up)
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function confirmCallUp(status: 'confirmado' | 'rechazado') {
    if (!localCallUp || submitting) return
    setSubmitting(true)
    try {
      const res = await fetch(
        `/api/club/callup?call_up_id=${localCallUp.id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ status }),
        },
      )
      const data = await res.json() as { call_up: CallUp }
      if (res.ok && data.call_up) {
        setLocalCallUp(data.call_up)
        setLocalState(status === 'confirmado' ? 'called_up_confirmed' : 'called_up_rejected')
        onCallUpChange?.(data.call_up)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const isPartyCard = isPartido
  const cardBg = isPartyCard ? colors.bg : 'bg-white'
  const cardBorder = isPartyCard ? `border-[${colors.border}]` : 'border-[#edece7]'

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="overflow-hidden rounded-2xl border"
      style={{
        background: isPartyCard ? colors.bg : '#ffffff',
        borderColor: isPartyCard ? colors.border : '#edece7',
      }}
    >
      {/* Barra de color superior para partidos */}
      {isPartyCard && (
        <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg, #2a6b4a, #72e0a0)' }} />
      )}

      <div className="flex flex-col gap-3 p-4 sm:p-5">
        {/* Fila 1: ícono + título + hora */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2.5">
            <span
              className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg"
              style={{ background: isPartyCard ? 'rgba(255,255,255,0.15)' : colors.bg, color: colors.text }}
            >
              {EVENT_ICON[event.type]}
            </span>
            <div className="min-w-0">
              <p
                className="truncate text-[15px] font-bold leading-snug"
                style={{ color: isPartyCard ? colors.text : '#302f2b' }}
              >
                {event.title}
              </p>
              {event.competition && (
                <p className="mt-0.5 text-[12px]" style={{ color: isPartyCard ? 'rgba(255,255,255,0.7)' : '#8f8e8b' }}>
                  {event.competition}
                </p>
              )}
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p
              className="text-[14px] font-semibold tabular-nums"
              style={{ color: isPartyCard ? colors.text : '#302f2b' }}
            >
              {formatTime(event.starts_at)}
            </p>
            {event.location && (
              <p
                className="mt-0.5 flex items-center justify-end gap-1 text-[11px]"
                style={{ color: isPartyCard ? 'rgba(255,255,255,0.65)' : '#8f8e8b' }}
              >
                <MapPin className="size-3" strokeWidth={2} />
                {event.location}
              </p>
            )}
          </div>
        </div>

        {/* Resumen de convocatoria — solo partidos, solo staff */}
        {isPartyCard && isStaff && event.call_up_summary && event.call_up_summary.convocados > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/10 pt-3 text-[12px]">
            <span className="flex items-center gap-1" style={{ color: 'rgba(255,255,255,0.75)' }}>
              <Users className="size-3.5" />
              {event.call_up_summary.convocados} convocados
            </span>
            <span className="flex items-center gap-1 font-semibold" style={{ color: '#72e0a0' }}>
              <Check className="size-3.5" />
              {event.call_up_summary.confirmados} confirmados
            </span>
            {event.call_up_summary.sin_responder > 0 && (
              <span className="flex items-center gap-1" style={{ color: '#fbbf24' }}>
                <Clock className="size-3.5" />
                {event.call_up_summary.sin_responder} sin responder
              </span>
            )}
          </div>
        )}

        {/* Zona de interacción del jugador */}
        <AnimatePresence mode="wait">
          {!isStaff && isPartyCard && (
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
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

// ── Zona de interacción del jugador ─────────────────────────────────────────

function PlayerCallUpZone({
  state, callUp, submitting, onDeclare, onConfirm,
}: {
  state:       EventCardState
  callUp:      CallUp | null
  submitting:  boolean
  onDeclare:   (v: 'disponible' | 'no_disponible' | 'duda') => void
  onConfirm:   (v: 'confirmado' | 'rechazado') => void
}) {
  if (state === 'no_callup' || state === 'staff_view') return null

  // Estado A — ventana abierta, sin respuesta
  if (state === 'pending_availability') {
    return (
      <div className="border-t border-white/10 pt-3">
        <p className="mb-2.5 text-[12px] font-semibold" style={{ color: 'rgba(255,255,255,0.8)' }}>
          ¿Vas a estar disponible?
        </p>
        <div className="flex gap-2">
          <AvailBtn
            label="Disponible" icon={<CheckCircle2 className="size-4" />}
            active={false} loading={submitting}
            onClick={() => onDeclare('disponible')}
            style={{ bg: '#22c55e', text: '#fff' }}
          />
          <AvailBtn
            label="No puedo" icon={<XCircle className="size-4" />}
            active={false} loading={submitting}
            onClick={() => onDeclare('no_disponible')}
            style={{ bg: 'rgba(255,255,255,0.12)', text: 'rgba(255,255,255,0.85)' }}
          />
          <AvailBtn
            label="Tengo duda" icon={<HelpCircle className="size-4" />}
            active={false} loading={submitting}
            onClick={() => onDeclare('duda')}
            style={{ bg: 'rgba(255,255,255,0.12)', text: 'rgba(255,255,255,0.85)' }}
          />
        </div>
      </div>
    )
  }

  // Estado B — jugador respondió, esperando convocatoria
  if (state === 'availability_declared' && callUp) {
    const declared = callUp.availability_declared
    const icon = declared === 'disponible'
      ? <CheckCircle2 className="size-4 text-[#22c55e]" />
      : declared === 'no_disponible'
        ? <XCircle className="size-4 text-[#f87171]" />
        : <HelpCircle className="size-4 text-[#fbbf24]" />
    const label = declared === 'disponible' ? 'Disponible'
      : declared === 'no_disponible' ? 'No disponible'
      : 'Tengo duda'

    return (
      <div className="flex items-center gap-2 border-t border-white/10 pt-3 text-[13px]" style={{ color: 'rgba(255,255,255,0.8)' }}>
        {icon}
        <span>Respondiste: <strong>{label}</strong></span>
        <span className="ml-auto text-[11px]" style={{ color: 'rgba(255,255,255,0.5)' }}>Esperando convocatoria</span>
      </div>
    )
  }

  // Estado C — no convocado
  if (state === 'not_called_up') {
    return (
      <div className="flex items-center gap-2 border-t border-white/10 pt-3 text-[13px]" style={{ color: 'rgba(255,255,255,0.55)' }}>
        <XCircle className="size-4" />
        <span>No estás en la convocatoria de este partido</span>
      </div>
    )
  }

  // Estado D — convocado, pendiente de confirmar
  if (state === 'called_up_pending') {
    return (
      <div className="border-t border-white/10 pt-3">
        <div className="mb-2.5 flex items-center gap-2">
          <AlertCircle className="size-4" style={{ color: '#fbbf24' }} />
          <p className="text-[13px] font-bold" style={{ color: '#ffffff' }}>
            ¡Estás convocado! Confirmá tu asistencia
          </p>
        </div>
        <div className="flex gap-2">
          <AvailBtn
            label="Confirmo" icon={<Check className="size-4" />}
            active={false} loading={submitting}
            onClick={() => onConfirm('confirmado')}
            style={{ bg: '#22c55e', text: '#fff' }}
          />
          <AvailBtn
            label="No puedo ir" icon={<X className="size-4" />}
            active={false} loading={submitting}
            onClick={() => onConfirm('rechazado')}
            style={{ bg: 'rgba(255,255,255,0.12)', text: 'rgba(255,255,255,0.85)' }}
          />
        </div>
      </div>
    )
  }

  // Estado D confirmado
  if (state === 'called_up_confirmed') {
    return (
      <div className="flex items-center gap-2 border-t border-white/10 pt-3 text-[13px]" style={{ color: '#72e0a0' }}>
        <CheckCircle2 className="size-4" />
        <span className="font-semibold">Confirmado — ¡Nos vemos el día del partido!</span>
      </div>
    )
  }

  // Estado D rechazado
  if (state === 'called_up_rejected') {
    return (
      <div className="flex items-center gap-2 border-t border-white/10 pt-3 text-[13px]" style={{ color: '#f87171' }}>
        <XCircle className="size-4" />
        <span>Avisaste que no podés ir</span>
      </div>
    )
  }

  return null
}

function AvailBtn({
  label, icon, active, loading, onClick, style,
}: {
  label:   string
  icon:    React.ReactNode
  active:  boolean
  loading: boolean
  onClick: () => void
  style:   { bg: string; text: string }
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading}
      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[12px] font-semibold transition-opacity disabled:opacity-60"
      style={{ background: style.bg, color: style.text }}
    >
      {loading
        ? <div className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
        : icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  )
}
