'use client'

import * as React from 'react'
import {
  IconArrowRight as ArrowRight,
  IconCalendar as Calendar,
  IconGift as Gift,
  IconTicket as Ticket,
  IconUsers as Users,
} from '@tabler/icons-react'
import { cn } from '@/lib/utils'
import {
  initialsFrom,
  EFFECTIVE_STATE_LABEL,
  type EffectiveOfferState,
  type OfferStatus,
  type PartnerStatus,
} from '@/lib/partners'
import { OFFER_STATUS_LABEL } from '@/lib/schemas/partner-offer'
import { PARTNER_CATEGORIES } from '@/lib/schemas/partner-application'

export const FONT = { fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' } as const

export function categoryLabel(value: string | null | undefined): string {
  if (!value) return 'Sin categoría'
  return PARTNER_CATEGORIES.find((c) => c.value === value)?.label ?? value
}

export const OFFER_STATUS_STYLES: Record<OfferStatus, string> = {
  draft:     'bg-[#F3F4F2] text-[#525252]',
  active:    'bg-[#EAF7EF] text-[#216B43]',
  paused:    'bg-[#FFF7E6] text-[#9A5B00]',
  scheduled: 'bg-[#EEF5FF] text-[#245EA8]',
}

export const PARTNER_STATUS_STYLES: Record<PartnerStatus, { label: string; className: string }> = {
  active: { label: 'Activo', className: 'bg-[#EAF7EF] text-[#216B43]' },
  paused: { label: 'Pausado', className: 'bg-[#FFF7E6] text-[#9A5B00]' },
}

export function OfferStatusPill({ status }: { status: OfferStatus }) {
  return (
    <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', OFFER_STATUS_STYLES[status])}>
      {OFFER_STATUS_LABEL[status]}
    </span>
  )
}

/**
 * Pill del estado EFECTIVO (el derivado), no del guardado.
 *
 * Es lo que hay que mostrar en el admin: un beneficio programado para el 1 de
 * agosto sigue diciendo "Programado" en la base para siempre, pero el 2 de
 * agosto el atleta ya lo está viendo. Mostrar el estado guardado hacía que el
 * admin mintiera.
 */
export const EFFECTIVE_STATE_STYLES: Record<EffectiveOfferState, string> = {
  active:    'bg-[#EAF7EF] text-[#216B43]',
  scheduled: 'bg-[#EEF5FF] text-[#245EA8]',
  expired:   'bg-[#F3F4F2] text-[#737373]',
  paused:    'bg-[#FFF7E6] text-[#9A5B00]',
  hidden:    'bg-[#F3F4F2] text-[#525252]',
}

export function EffectiveStatePill({ state }: { state: EffectiveOfferState }) {
  return (
    <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', EFFECTIVE_STATE_STYLES[state])}>
      {EFFECTIVE_STATE_LABEL[state]}
    </span>
  )
}

export function PartnerMark({
  name,
  initials,
  color,
  logoUrl,
  compact = false,
}: {
  name?: string
  initials?: string | null
  color?: string | null
  logoUrl?: string | null
  compact?: boolean
}) {
  const text = initials || (name ? initialsFrom(name) : '?')
  const size = compact ? 'size-8 text-[10px]' : 'size-10 text-[11px]'

  // El logo puede fallar (URL vieja, borrado del bucket). Si falla, cae a las
  // iniciales — nunca un <img> roto en pantalla.
  const [broken, setBroken] = React.useState(false)
  React.useEffect(() => { setBroken(false) }, [logoUrl])

  if (logoUrl && !broken) {
    return (
      <span className={cn('flex shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-[#E5E5E5]', size)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoUrl}
          alt={name ? `Logo de ${name}` : 'Logo de la marca'}
          className="h-full w-full object-contain"
          onError={() => setBroken(true)}
        />
      </span>
    )
  }

  return (
    <span
      className={cn('flex shrink-0 items-center justify-center rounded-xl font-black text-white', size)}
      style={{ backgroundColor: color || '#123528' }}
      aria-hidden
    >
      {text}
    </span>
  )
}

/** Formatea una vigencia legible a partir de las fechas de un beneficio. */
export function validityLabel(startsAt: string | null, endsAt: string | null): string {
  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
  if (!startsAt && !endsAt) return 'Siempre activo'
  if (startsAt && !endsAt) return `Desde el ${fmt(startsAt)}`
  if (!startsAt && endsAt) return `Hasta el ${fmt(endsAt)}`
  return `${fmt(startsAt!)} al ${fmt(endsAt!)}`
}

/**
 * Mockup read-only de cómo se ve el beneficio en la app del atleta.
 * NO es código de la app real: es una vista previa dentro del superadmin.
 */
export function AthletePreviewCard({
  title,
  description,
  category,
  partnerName,
  partnerInitials,
  partnerColor,
  validity,
}: {
  title: string
  description: string
  category: string | null
  partnerName: string
  partnerInitials?: string | null
  partnerColor?: string | null
  validity: string
}) {
  return (
    <section className="rounded-xl border border-[#DDE3DE] bg-[#EEF1EE] p-3 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold text-[#0A0A0A]">Vista previa del atleta</p>
          <p className="text-[10px] text-[#7A847D]">Así se vería en la app · 390 px</p>
        </div>
        <span className="flex size-8 items-center justify-center rounded-full bg-white text-[#2A6B4A] ring-1 ring-[#E5E5E5]">
          <Gift className="size-4" strokeWidth={2} />
        </span>
      </div>

      <div className="mx-auto max-w-[360px] overflow-hidden rounded-[24px] border border-black/10 bg-[#FAFAFA] shadow-[0_16px_44px_rgba(12,30,20,0.10)]">
        <div className="flex items-center justify-between border-b border-[#E5E5E5] bg-white px-4 py-3">
          <div>
            <p className="text-[9px] font-black uppercase tracking-[0.14em] text-[#2A6B4A]">BLOX Partners</p>
            <p className="mt-0.5 text-[15px] font-black text-[#0A0A0A]">Beneficios para vos</p>
          </div>
          <span className="flex size-8 items-center justify-center rounded-full bg-[#EDF7F1] text-[#2A6B4A]">
            <Gift className="size-4" strokeWidth={2} />
          </span>
        </div>

        <div className="p-3">
          <article className="overflow-hidden rounded-2xl border border-[#DCE4DE] bg-white">
            <div className="relative flex min-h-[138px] flex-col justify-between overflow-hidden bg-[#123528] p-4 text-white">
              <div className="pointer-events-none absolute -right-10 -top-12 size-36 rounded-full bg-[#72E0A0]/15" />
              <div className="relative flex items-center justify-between">
                <span className="rounded-full bg-white/10 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-[#9EF1BF]">
                  {categoryLabel(category)}
                </span>
                <PartnerMark name={partnerName} initials={partnerInitials} color={partnerColor} compact />
              </div>
              <div className="relative mt-8">
                <p className="text-[20px] font-black leading-[1.05] tracking-[-0.035em]">
                  {title || 'Tu beneficio principal'}
                </p>
                <p className="mt-2 text-[11px] text-white/60">Exclusivo para la comunidad BLOX</p>
              </div>
            </div>
            <div className="p-4">
              <p className="text-[12px] leading-[1.55] text-[#525252]">
                {description || 'Contale al atleta, en una línea, qué gana con este beneficio.'}
              </p>
              <div className="mt-4 space-y-2 border-t border-[#EFF1EE] pt-3 text-[10px] text-[#525252]">
                <p className="flex items-center gap-2"><Users className="size-3.5 text-[#2A6B4A]" /> Todos los atletas</p>
                <p className="flex items-center gap-2"><Calendar className="size-3.5 text-[#2A6B4A]" /> {validity}</p>
                <p className="flex items-center gap-2"><Ticket className="size-3.5 text-[#2A6B4A]" /> Con código único</p>
              </div>
              <button
                type="button"
                disabled
                className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#123528] text-[12px] font-bold text-white"
              >
                Ver beneficio <ArrowRight className="size-3.5" />
              </button>
            </div>
          </article>
          <p className="px-2 pb-1 pt-3 text-center text-[9px] leading-4 text-[#737373]">
            Beneficio provisto por {partnerName || 'la marca'}. Aplican términos y condiciones.
          </p>
        </div>
      </div>
    </section>
  )
}

/** Devuelve el access token de la sesión para las llamadas al API superadmin. */
export async function authHeaders(
  supabase: { auth: { getSession: () => Promise<{ data: { session: { access_token?: string } | null } }> } },
): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession()
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${session?.access_token ?? ''}`,
  }
}
