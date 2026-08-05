'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  IconBarbell as Dumbbell,
  IconClock as Clock3,
  IconExternalLink as ExternalLink,
  IconListCheck as ListChecks,
  IconMapPin as MapPin,
  IconPlayerPlay as Play,
  IconX as X,
} from '@tabler/icons-react'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from '@/components/ui/drawer'
import { validVideoUrl } from '@/lib/utils'
import {
  AVAILABILITY_CONDITION_LABEL,
  AVAILABILITY_REASON_LABEL,
  type AvailabilityCondition,
  type AvailabilityReason,
  type EventType,
} from '@/lib/club/calendar-types'
import {
  type PlayerEvent,
  EVENT_TYPE_ICON,
  EVENT_TYPE_LABEL,
  EVENT_TYPE_COLOR,
  formatTime,
} from '@/components/client-app/player-agenda-shared'

export type AvailabilityValue = 'disponible' | 'no_disponible' | 'duda'

export type AvailabilityExtra = {
  condition?: AvailabilityCondition | null
  reason?: AvailabilityReason | null
  note?: string | null
}

const AVAILABILITY_LABEL: Record<AvailabilityValue, string> = {
  disponible: 'Sí, voy',
  no_disponible: 'No puedo',
  duda: 'Todavía no sé',
}

const AVAILABILITY_CHOICES: { value: AvailabilityValue; label: string }[] = [
  { value: 'disponible', label: 'Sí' },
  { value: 'duda', label: 'No sé' },
  { value: 'no_disponible', label: 'No' },
]

const CONDITION_CHOICES: { value: AvailabilityCondition; label: string }[] = [
  { value: 'pleno', label: 'Pleno' },
  { value: 'molestia', label: 'Con una molestia' },
  { value: 'volviendo', label: 'Volviendo de una lesión' },
]

const REASON_CHOICES: { value: AvailabilityReason; label: string }[] = [
  { value: 'trabajo', label: 'Trabajo' },
  { value: 'viaje', label: 'Viaje' },
  { value: 'lesion', label: 'Lesión' },
  { value: 'familiar', label: 'Familiar' },
  { value: 'otro', label: 'Otro' },
]

export function supportsEventAvailability(type: EventType): boolean {
  return type === 'partido' || type === 'entrenamiento' || type === 'gimnasio'
}

export function availabilityWindowIsOpen(event: PlayerEvent): boolean {
  if (!supportsEventAvailability(event.type)) return false
  if (event.availability_window_opened) return true
  if (!event.availability_opens_at) return false
  return new Date(event.availability_opens_at).getTime() <= Date.now()
}

export function isPastEvent(event: PlayerEvent): boolean {
  return new Date(event.ends_at ?? event.starts_at).getTime() < Date.now()
}

/** Todo entrenamiento futuro con la ventana abierta se puede responder. */
export function canAskAvailability(event: PlayerEvent): boolean {
  if (!supportsEventAvailability(event.type) || !event.player_id) return false
  if (event.call_up_status === 'no_convocado') return false
  if (isPastEvent(event)) return false
  return availabilityWindowIsOpen(event)
}

export function mergeCallUp(
  event: PlayerEvent,
  callUp: Partial<PlayerEvent> & { id?: string },
): PlayerEvent {
  return {
    ...event,
    call_up_id: callUp.id ?? event.call_up_id,
    availability_declared: callUp.availability_declared ?? event.availability_declared,
    availability_declared_at: callUp.availability_declared_at ?? event.availability_declared_at,
    availability_note: callUp.availability_note ?? event.availability_note,
    availability_condition: callUp.availability_condition ?? event.availability_condition,
    availability_reason: callUp.availability_reason ?? event.availability_reason,
    call_up_status: callUp.call_up_status ?? event.call_up_status,
    call_up_decided_at: callUp.call_up_decided_at ?? event.call_up_decided_at,
    status: callUp.status ?? event.status,
    responded_at: callUp.responded_at ?? event.responded_at,
  }
}

export function PlayerEventAvailability({
  event,
  variant,
  saving,
  onDeclareAvailability,
  show,
}: {
  event: PlayerEvent
  variant: 'dark' | 'light'
  saving: boolean
  onDeclareAvailability: (
    event: PlayerEvent,
    value: AvailabilityValue,
    extra?: AvailabilityExtra,
  ) => Promise<void>
  show: boolean
}) {
  const [pending, setPending] = useState<AvailabilityValue | null>(null)
  const [note, setNote] = useState('')

  if (!show) return null

  const dark = variant === 'dark'
  const selected = event.availability_declared
  const richFlow = Boolean(event.match_group_id)
  const title = selected
    ? `Tu respuesta: ${AVAILABILITY_LABEL[selected]}`
    : '¿Vas a poder asistir?'

  const choices = richFlow
    ? AVAILABILITY_CHOICES
    : (['disponible', 'duda', 'no_disponible'] as AvailabilityValue[])
        .map((value) => ({ value, label: AVAILABILITY_LABEL[value] }))

  function chipClass(active: boolean) {
    if (dark) {
      return active
        ? 'bg-[#72e0a0] text-[#0c1e14]'
        : 'bg-white/10 text-white ring-1 ring-white/10'
    }
    return active
      ? 'bg-(--app-accent) text-(--app-on-accent)'
      : 'bg-(--app-surface) text-(color:--app-accent-fg) ring-1 ring-[#c8ecd8]'
  }

  async function answer(value: AvailabilityValue, extra?: AvailabilityExtra) {
    await onDeclareAvailability(event, value, extra)
    setPending(null)
    setNote('')
  }

  const followUp = pending === 'disponible'
    ? { question: '¿Cómo llegás?', options: CONDITION_CHOICES, kind: 'condition' as const }
    : pending
      ? { question: '¿Por qué?', options: REASON_CHOICES, kind: 'reason' as const }
      : null

  return (
    <div className={dark ? 'border-t border-white/10 px-4 pb-4 pt-3' : 'mt-5 rounded-xl border border-(color:--app-accent-soft-2) bg-(--app-accent-soft) p-4'}>
      <p className={`text-[13px] font-black ${dark ? 'text-white' : 'text-(color:--app-text)'}`}>
        {followUp ? followUp.question : title}
      </p>

      {followUp ? (
        <>
          <div className="mt-2 flex flex-wrap gap-2">
            {followUp.options.map((option) => (
              <button
                key={option.value}
                type="button"
                disabled={saving}
                onClick={() => {
                  void answer(pending!, followUp.kind === 'condition'
                    ? { condition: option.value as AvailabilityCondition, note: note.trim() || null }
                    : { reason: option.value as AvailabilityReason, note: note.trim() || null })
                }}
                className={`min-h-10 rounded-xl px-3 text-[12px] font-black transition-transform duration-150 active:scale-[0.97] disabled:opacity-60 ${chipClass(false)}`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="¿Algo que tenga que saber el coach?"
            maxLength={140}
            className={`mt-2.5 min-h-10 w-full rounded-xl px-3 text-[12px] outline-none ${
              dark
                ? 'bg-white/10 text-white placeholder:text-white/40'
                : 'bg-(--app-surface) text-(color:--app-text) ring-1 ring-[#c8ecd8] placeholder:text-(color:--app-text-faint)'
            }`}
          />
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => { void answer(pending!, { note: note.trim() || null }) }}
              className={`text-[12px] font-bold underline-offset-2 disabled:opacity-60 ${dark ? 'text-white/70' : 'text-(color:--app-text-faint)'}`}
            >
              Prefiero no decir
            </button>
            <button
              type="button"
              onClick={() => { setPending(null); setNote('') }}
              className={`text-[12px] font-bold underline-offset-2 ${dark ? 'text-white/70' : 'text-(color:--app-text-faint)'}`}
            >
              Volver
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {choices.map((choice) => {
              const active = selected === choice.value
              return (
                <button
                  key={choice.value}
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    if (richFlow) setPending(choice.value)
                    else void answer(choice.value)
                  }}
                  className={`min-h-10 rounded-xl px-2 text-[12px] font-black transition-transform duration-150 active:scale-[0.97] disabled:opacity-60 ${chipClass(active)}`}
                >
                  {choice.label}
                </button>
              )
            })}
          </div>
          {richFlow && event.availability_condition && (
            <p className={`mt-2 text-[11px] font-semibold ${dark ? 'text-white/60' : 'text-(color:--app-text-faint)'}`}>
              {AVAILABILITY_CONDITION_LABEL[event.availability_condition]}
            </p>
          )}
          {richFlow && event.availability_reason && (
            <p className={`mt-2 text-[11px] font-semibold ${dark ? 'text-white/60' : 'text-(color:--app-text-faint)'}`}>
              Motivo: {AVAILABILITY_REASON_LABEL[event.availability_reason]}
            </p>
          )}
        </>
      )}
    </div>
  )
}

export function PlayerEventSheet({
  event,
  token,
  onClose,
  onDeclareAvailability,
  saving,
  showAvailability,
}: {
  event: PlayerEvent
  token: string
  onClose: () => void
  onDeclareAvailability: (
    event: PlayerEvent,
    value: AvailabilityValue,
    extra?: AvailabilityExtra,
  ) => Promise<void>
  saving: boolean
  showAvailability: boolean
}) {
  const colors = EVENT_TYPE_COLOR[event.type]
  const title = event.type === 'partido' && event.opponent ? `vs ${event.opponent}` : event.title

  return (
    <Drawer open onOpenChange={(open) => { if (!open) onClose() }} shouldScaleBackground={false}>
      <DrawerContent className="max-h-[88dvh] rounded-t-[24px] border-(color:--app-border) bg-(--app-surface) text-(color:--app-text)">
        <div className="overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="flex items-start gap-3 pb-1 pt-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl" style={{ background: colors.bg, color: colors.text }}>
              {EVENT_TYPE_ICON[event.type]}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-black uppercase tracking-widest" style={{ color: colors.text }}>
                {EVENT_TYPE_LABEL[event.type]}
              </p>
              <DrawerTitle className="mt-1 text-left text-[20px] font-black leading-tight text-(color:--app-text)">
                {title}
              </DrawerTitle>
              <DrawerDescription className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-left text-[13px] font-semibold text-(color:--app-text-muted)">
                <span className="inline-flex items-center gap-1"><Clock3 className="size-3.5" />{event.time_tbd ? 'Horario a definir' : formatTime(event.starts_at)}</span>
                {event.location && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{event.location}</span>}
              </DrawerDescription>
            </div>
            <DrawerClose asChild>
              <button
                type="button"
                aria-label="Cerrar"
                className="flex size-9 shrink-0 items-center justify-center rounded-lg text-(color:--app-text-muted) transition-[background-color,transform] duration-150 active:scale-[0.97]"
              >
                <X className="size-5" />
              </button>
            </DrawerClose>
          </div>

          <PlayerEventAvailability
            event={event}
            variant="light"
            saving={saving}
            onDeclareAvailability={onDeclareAvailability}
            show={showAvailability}
          />

          {event.linked_routine_id && (
            <div className="mt-5 rounded-xl border border-(color:--app-accent-soft-2) bg-(--app-accent-soft) p-4">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-(--app-accent) text-(--app-on-accent)">
                  <Dumbbell className="size-5" strokeWidth={2} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-(color:--app-accent-fg)">Rutina incluida</p>
                  <p className="mt-1 truncate text-[15px] font-black text-(color:--app-text)">
                    {event.linked_routine_name || 'Entrenamiento de gimnasio'}
                  </p>
                </div>
              </div>
              <Link
                href={`/c/${token}/sesion?evento=${event.id}`}
                className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-(--app-btn) px-4 text-[14px] font-black text-(color:--app-btn-fg) transition-transform duration-150 active:scale-[0.97]"
              >
                <Play className="size-4 fill-current" strokeWidth={0} />
                Abrir rutina
              </Link>
            </div>
          )}

          {event.description && (
            <div className="mt-5 rounded-xl border border-(color:--app-border) bg-(--app-bg) p-4">
              <p className="text-[13px] leading-6 text-(color:--app-text-soft)">{event.description}</p>
            </div>
          )}

          {event.plan_items.length > 0 && (
            <div className="mt-5">
              <div className="mb-2 flex items-center gap-2 text-[12px] font-black uppercase tracking-widest text-(color:--app-text-muted)">
                <ListChecks className="size-4" />
                Agenda del evento
              </div>
              <div className="flex flex-col gap-2">
                {event.plan_items.map((item, index) => (
                  <div key={item.id ?? `${item.activity}-${index}`} className="rounded-xl border border-(color:--app-border) bg-(--app-surface) p-3.5">
                    <div className="flex items-start gap-3">
                      <span className="min-w-[48px] rounded-lg bg-(--app-accent-soft) px-2 py-1 text-center text-[12px] font-black tabular-nums text-(color:--app-accent-fg)">
                        {item.duration || '-'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-black text-(color:--app-text)">{item.activity}</p>
                        {(item.group || item.notes) && (
                          <p className="mt-1 text-[12px] leading-5 text-(color:--app-text-muted)">
                            {[item.group, item.notes].filter(Boolean).join(' · ')}
                          </p>
                        )}
                        {validVideoUrl(item.video_url) && (
                          <a
                            href={validVideoUrl(item.video_url)!}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-(--app-accent-soft) px-3 text-[12px] font-black text-(color:--app-accent-fg) transition-transform duration-150 active:scale-[0.97]"
                          >
                            Ver video <ExternalLink className="size-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  )
}
