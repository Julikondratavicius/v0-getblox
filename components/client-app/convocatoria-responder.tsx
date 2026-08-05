'use client'

/**
 * Pantalla de respuesta a una convocatoria.
 *
 * Es a donde cae el link que el coach comparte. A diferencia de la agenda, acá no
 * hay nada más que ESTE partido y la pregunta: el jugador abre el link, responde y
 * listo. Antes el link entraba a la agenda completa y el jugador tenía que
 * encontrar solo cuál era el partido en cuestión.
 *
 * El coach comparte UN link para toda la jornada, así que si el evento del link es
 * el de otra categoría se resuelve el del plantel de este jugador por match_group_id.
 */

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import {
  IconMapPin as MapPin,
  IconTrophy as Trophy,
  IconLoader2 as Loader2,
  IconCircleCheck as CircleCheck,
  IconAlertCircle as AlertCircle,
  IconArrowRight as ArrowRight,
} from '@tabler/icons-react'
import type { PlayerEvent } from '@/components/client-app/player-agenda-shared'
import {
  AVAILABILITY_CONDITION_LABEL,
  AVAILABILITY_REASON_LABEL,
  type AvailabilityCondition,
  type AvailabilityReason,
} from '@/lib/club/calendar-types'

type Answer = 'disponible' | 'duda' | 'no_disponible'

const ANSWERS: { value: Answer; label: string }[] = [
  { value: 'disponible',    label: 'Sí' },
  { value: 'duda',          label: 'Duda' },
  { value: 'no_disponible', label: 'No' },
]

const CONDITIONS: { value: AvailabilityCondition; label: string }[] = [
  { value: 'pleno',     label: 'Pleno' },
  { value: 'molestia',  label: 'Con una molestia' },
  { value: 'volviendo', label: 'Volviendo de una lesión' },
]

const REASONS: { value: AvailabilityReason; label: string }[] = [
  { value: 'trabajo',  label: 'Trabajo' },
  { value: 'viaje',    label: 'Viaje' },
  { value: 'lesion',   label: 'Lesión' },
  { value: 'familiar', label: 'Familiar' },
  { value: 'otro',     label: 'Otro' },
]

const ANSWER_LABEL: Record<string, string> = {
  disponible: 'Sí, estoy',
  duda: 'En duda',
  no_disponible: 'No puedo',
  disponible_restriccion: 'Sí, con restricción',
}

function cap(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function formatWhen(iso: string, timeTbd = false) {
  const d = new Date(iso)
  const date = d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
  if (timeTbd) return `${cap(date)} · Horario a definir`
  const time = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
  return `${cap(date)} · ${time} hs`
}

export function ConvocatoriaResponder({ token, eventId }: { token: string; eventId: string }) {
  const [event, setEvent]     = useState<PlayerEvent | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)
  const [error, setError]     = useState('')
  const [notFound, setNotFound] = useState(false)

  // Beat 2: qué se está preguntando después del sí/no.
  const [pending, setPending] = useState<Answer | null>(null)
  const [note, setNote]       = useState('')

  const load = useCallback(async () => {
    const supabase = createBrowserSupabase()
    // Ventana amplia alrededor de hoy: el partido puede estar en el mes que viene.
    const from = new Date()
    from.setMonth(from.getMonth() - 1)
    const to = new Date()
    to.setMonth(to.getMonth() + 3)

    const { data } = await supabase.rpc('get_player_calendar', {
      p_token: token,
      p_from:  from.toISOString(),
      p_to:    to.toISOString(),
    })

    const list = (data as PlayerEvent[] | null) ?? []
    const exact = list.find((e) => e.id === eventId)
    if (exact) {
      setEvent(exact)
      setLoading(false)
      return
    }

    // El link puede ser el de otra categoría de la misma jornada. Si el coach
    // todavía no definió la categoría de este atleta, el backend lo resuelve sin
    // contaminar su agenda con los partidos de las demás categorías.
    try {
      const res = await fetch(`/api/club/event-public?event_id=${eventId}`)
      const payload = await res.json() as { event?: { match_group_id: string | null } }
      const groupId = payload.event?.match_group_id
      const mine = groupId ? list.find((e) => e.match_group_id === groupId) : null
      if (mine) {
        setEvent(mine)
      } else {
        const contextRes = await fetch('/api/club/availability-context', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ event_id: eventId, client_token: token }),
        })
        const context = await contextRes.json() as { event?: PlayerEvent }
        if (contextRes.ok && context.event) setEvent(context.event)
        else setNotFound(true)
      }
    } catch {
      setNotFound(true)
    } finally {
      setLoading(false)
    }
  }, [token, eventId])

  useEffect(() => { void load() }, [load])

  const isPast = event
    ? new Date(event.ends_at ?? event.starts_at).getTime() < Date.now()
    : false

  async function answer(value: Answer, extra?: {
    condition?: AvailabilityCondition
    reason?: AvailabilityReason
  }) {
    if (!event?.player_id || saving) return
    setSaving(true)
    setError('')
    try {
      const res = await fetch(
        `/api/club/availability?event_id=${event.id}&player_id=${event.player_id}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            client_token: token,
            availability_declared: value,
            availability_condition: extra?.condition ?? null,
            availability_reason: extra?.reason ?? null,
            availability_note: note.trim() || null,
            access_source: 'shared_link',
          }),
        },
      )
      const data = await res.json() as { call_up?: Partial<PlayerEvent>; error?: string }
      if (!res.ok || !data.call_up) {
        setError(data.error ?? 'No se pudo guardar. Probá de nuevo.')
        return
      }
      setEvent((cur) => cur ? { ...cur, ...data.call_up } as PlayerEvent : cur)
      setPending(null)
      setNote('')
    } catch {
      setError('Sin conexión. Probá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  // ── Estados ─────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <Screen>
        <div className="flex flex-col items-center gap-3 py-20">
          <Loader2 className="size-6 animate-spin text-(color:--app-accent-fg)" />
          <p className="text-[13px] font-semibold text-(color:--app-text-faint)">Abriendo el partido…</p>
        </div>
      </Screen>
    )
  }

  if (notFound || !event) {
    return (
      <Screen>
        <Centered
          icon={<AlertCircle className="size-7 text-[#B76A00]" />}
          title="No pudimos abrir esta convocatoria"
          subtitle="Revisá que estés entrando con el acceso del plantel correcto o pedile al coach un link nuevo."
        />
        <Link
          href={`/c/${token}/agenda`}
          className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-(--app-accent) text-[15px] font-bold text-(--app-on-accent)"
        >
          Ver mi agenda <ArrowRight className="size-4" />
        </Link>
      </Screen>
    )
  }

  const answered = event.availability_declared
  const title = event.opponent ? `vs ${event.opponent}` : event.title

  return (
    <Screen>
      {/* El partido */}
      <div className="overflow-hidden rounded-2xl" style={{ background: '#1a3829' }}>
        <div className="flex flex-col gap-3 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#72e0a0]/30 bg-[#72e0a0]/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#72e0a0]">
              <Trophy className="size-3" strokeWidth={2.5} /> Convocatoria
            </span>
            {event.squad_name && (
              <span className="text-[11px] font-bold text-white/55">{event.squad_name}</span>
            )}
          </div>
          <p className="text-[22px] font-black leading-tight text-white">{title}</p>
          <div className="flex flex-col gap-1 text-[12px] text-white/60">
            <span className="font-bold text-[#72e0a0]">{formatWhen(event.starts_at, event.time_tbd)}</span>
            {event.location && (
              <span className="flex items-center gap-1"><MapPin className="size-3" /> {event.location}</span>
            )}
            {event.meeting_point && <span>Citación: {event.meeting_point}</span>}
          </div>
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-xl bg-[#FDECEC] px-4 py-3 text-[13px] font-semibold text-[#B42318]">
          {error}
        </p>
      )}

      {/* La pregunta */}
      {isPast ? (
        <Centered
          icon={<AlertCircle className="size-7 text-(color:--app-text-faint)" />}
          title="Este partido ya pasó"
          subtitle="Ya no se puede responder."
        />
      ) : pending ? (
        <div className="mt-6">
          <p className="text-[16px] font-black text-(color:--app-text)">
            {pending === 'disponible' ? '¿Cómo llegás?' : '¿Por qué?'}
          </p>
          <div className="mt-3 flex flex-col gap-2">
            {(pending === 'disponible' ? CONDITIONS : REASONS).map((option) => (
              <button
                key={option.value}
                type="button"
                disabled={saving}
                onClick={() => {
                  void answer(pending, pending === 'disponible'
                    ? { condition: option.value as AvailabilityCondition }
                    : { reason: option.value as AvailabilityReason })
                }}
                className="min-h-12 rounded-xl bg-(--app-surface) px-4 text-left text-[15px] font-bold text-(color:--app-text) ring-1 ring-(--app-border) transition-transform active:scale-[0.99] disabled:opacity-60"
              >
                {option.label}
              </button>
            ))}
          </div>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="¿Algo que tenga que saber el coach?"
            maxLength={140}
            className="mt-3 min-h-12 w-full rounded-xl bg-(--app-surface) px-4 text-[14px] text-(color:--app-text) outline-none ring-1 ring-(--app-border) placeholder:text-(color:--app-text-faint)"
          />
          <div className="mt-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => { setPending(null); setNote('') }}
              className="text-[13px] font-bold text-(color:--app-text-faint)"
            >
              Volver
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => { void answer(pending) }}
              className="text-[13px] font-bold text-(color:--app-accent-fg) disabled:opacity-60"
            >
              Prefiero no decir
            </button>
          </div>
        </div>
      ) : answered ? (
        <div className="mt-6">
          <div className="flex items-center gap-3 rounded-2xl bg-(--app-accent-soft) p-4">
            <CircleCheck className="size-6 shrink-0 text-(color:--app-accent-fg)" strokeWidth={2.5} />
            <div className="min-w-0">
              <p className="text-[15px] font-black text-(color:--app-text)">
                Respondiste: {ANSWER_LABEL[answered] ?? answered}
              </p>
              <p className="mt-0.5 text-[12px] text-(color:--app-text-faint)">
                {[
                  event.availability_condition
                    ? AVAILABILITY_CONDITION_LABEL[event.availability_condition]
                    : null,
                  event.availability_reason
                    ? AVAILABILITY_REASON_LABEL[event.availability_reason]
                    : null,
                ].filter(Boolean).join(' · ') || 'El coach ya lo ve.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPending(null)}
            className="sr-only"
            aria-hidden
          />
          <p className="mt-4 text-center text-[13px] text-(color:--app-text-faint)">
            ¿Cambió algo? Volvé a elegir:
          </p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {ANSWERS.map((option) => (
              <button
                key={option.value}
                type="button"
                disabled={saving}
                onClick={() => setPending(option.value)}
                className={`min-h-12 rounded-xl text-[15px] font-black transition-transform active:scale-[0.98] disabled:opacity-60 ${
                  answered === option.value
                    ? 'bg-(--app-accent) text-(--app-on-accent)'
                    : 'bg-(--app-surface) text-(color:--app-accent-fg) ring-1 ring-(--app-border)'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-6">
          <p className="text-center text-[18px] font-black text-(color:--app-text)">
            ¿Estás para este partido?
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {ANSWERS.map((option) => (
              <button
                key={option.value}
                type="button"
                disabled={saving}
                onClick={() => setPending(option.value)}
                className="min-h-14 rounded-xl bg-(--app-accent) text-[16px] font-black text-(--app-on-accent) transition-transform active:scale-[0.98] disabled:opacity-60"
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <Link
        href={`/c/${token}/agenda`}
        className="mt-8 block text-center text-[13px] font-semibold text-(color:--app-text-faint)"
      >
        Ver toda mi agenda
      </Link>
    </Screen>
  )
}

// ── UI ────────────────────────────────────────────────────────────────────────

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-(--app-bg)">
      <div className="mx-auto w-full max-w-md px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-12">
        {children}
      </div>
    </div>
  )
}

function Centered({
  icon, title, subtitle,
}: {
  icon: React.ReactNode
  title: string
  subtitle: string
}) {
  return (
    <div className="mt-8 flex flex-col items-center gap-4 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-(--app-accent-soft)">{icon}</span>
      <div>
        <p className="text-[17px] font-black text-(color:--app-text)">{title}</p>
        <p className="mt-1.5 text-[13px] leading-5 text-(color:--app-text-faint)">{subtitle}</p>
      </div>
    </div>
  )
}
