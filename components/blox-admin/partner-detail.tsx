'use client'

/**
 * Detalle de una marca partner.
 *
 * Las acciones del header son exactamente dos: **Editar** y **Pausar/Activar**.
 * Antes había un "Nuevo beneficio" acá, pero estando parado en una marca ese
 * botón no dice para quién es — el alta vive en el hub. El único alta que
 * queda es la del empty state, que sí es contextual porque precarga la marca.
 *
 * Pausar/activar SIEMPRE pide confirmación, en las dos direcciones, porque las
 * dos cambian lo que ven los atletas en ese mismo momento.
 */

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  IconGift as Gift,
  IconMail as Mail,
  IconPencil as Pencil,
  IconPlayerPause as Pause,
  IconPlayerPlay as Play,
  IconPlus as Plus,
  IconTicket as Ticket,
  IconUser as User,
  IconWorld as World,
} from '@tabler/icons-react'
import { toast } from 'sonner'
import { useCoach } from '@/components/blox-admin/coach-context'
import { useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { cn } from '@/lib/utils'
import {
  effectiveOfferState,
  type Partner,
  type PartnerOffer,
} from '@/lib/partners'
import { readLocal } from '@/lib/partners-local'
import {
  FONT,
  PartnerMark,
  PARTNER_STATUS_STYLES,
  EffectiveStatePill,
  categoryLabel,
  validityLabel,
  authHeaders,
} from '@/components/blox-admin/partners-shared'

type PendingToggle =
  | { kind: 'partner'; next: 'active' | 'paused' }
  | { kind: 'offer'; offer: PartnerOffer; next: 'active' | 'paused' }

export function PartnerDetail({ partnerId }: { partnerId: string }) {
  const { is_superadmin, supabase } = useCoach()
  const router = useRouter()
  const { setItems } = useBreadcrumb()

  const [partner, setPartner] = React.useState<Partner | null>(null)
  const [offers, setOffers] = React.useState<PartnerOffer[]>([])
  const [loading, setLoading] = React.useState(true)
  const [busy, setBusy] = React.useState(false)
  const [pending, setPending] = React.useState<PendingToggle | null>(null)

  const isLocal = partnerId.startsWith('local-')

  React.useEffect(() => {
    if (!is_superadmin) router.replace('/blox/admin/clientes')
  }, [is_superadmin, router])

  React.useEffect(() => {
    let alive = true
    async function load() {
      const local = readLocal()
      let dbPartners: Partner[] = []
      let dbOffers: PartnerOffer[] = []
      try {
        const res = await fetch('/api/blox-admin/partners', { headers: await authHeaders(supabase) })
        if (res.ok) {
          const json = (await res.json()) as { partners?: Partner[]; offers?: PartnerOffer[] }
          dbPartners = json.partners ?? []
          dbOffers = json.offers ?? []
        }
      } catch { /* sin DB: sólo local */ }
      if (!alive) return
      const p = dbPartners.find((x) => x.id === partnerId) ?? local.partners.find((x) => x.id === partnerId) ?? null
      setPartner(p)
      setOffers([...local.offers, ...dbOffers].filter((o) => o.partner_id === partnerId))
      setLoading(false)
    }
    load()
    return () => { alive = false }
  }, [supabase, partnerId])

  React.useEffect(() => {
    if (!partner) return
    setItems([{ label: 'Partners', href: '/blox/admin/partners' }, { label: partner.name }])
    return () => setItems([])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partner?.name])

  async function applyToggle(t: PendingToggle) {
    if (busy) return
    setBusy(true)

    if (t.kind === 'partner') {
      const before = partner
      if (!before) { setBusy(false); return }
      setPartner({ ...before, status: t.next })          // optimista
      if (!isLocal) {
        try {
          const res = await fetch('/api/blox-admin/partners', {
            method: 'PATCH',
            headers: await authHeaders(supabase),
            body: JSON.stringify({ id: before.id, status: t.next }),
          })
          if (!res.ok) throw new Error()
          toast.success(t.next === 'paused' ? 'Marca pausada.' : 'Marca activada.')
        } catch {
          setPartner(before)                              // revertir
          toast.error('No se pudo actualizar la marca.')
        }
      }
    } else {
      const before = t.offer
      setOffers((prev) => prev.map((o) => (o.id === before.id ? { ...o, status: t.next } : o)))
      if (!before.id.startsWith('local-')) {
        try {
          const res = await fetch('/api/blox-admin/partners/offers', {
            method: 'PATCH',
            headers: await authHeaders(supabase),
            body: JSON.stringify({ id: before.id, status: t.next }),
          })
          if (!res.ok) throw new Error()
          toast.success(t.next === 'paused' ? 'Beneficio pausado.' : 'Beneficio activado.')
        } catch {
          setOffers((prev) => prev.map((o) => (o.id === before.id ? before : o)))
          toast.error('No se pudo actualizar el beneficio.')
        }
      }
    }

    setBusy(false)
    setPending(null)
  }

  if (!is_superadmin) return null

  if (loading) {
    return (
      <div className="blox-admin min-h-screen bg-[#FAFAFA]" style={FONT}>
        <div className="mx-auto max-w-[1000px] px-4 py-8 sm:px-6"><p className="text-[13px] text-[#737373]">Cargando…</p></div>
      </div>
    )
  }

  if (!partner) {
    return (
      <div className="blox-admin min-h-screen bg-[#FAFAFA]" style={FONT}>
        <div className="mx-auto max-w-[1000px] px-4 py-16 text-center sm:px-6">
          <p className="text-[15px] font-black text-[#0A0A0A]">No encontramos esta marca</p>
          <p className="mt-1 text-[13px] text-[#7A847D]">Puede que se haya creado en otra sesión.</p>
          <Link href="/blox/admin/partners" className="mt-5 inline-flex h-10 items-center rounded-xl bg-[var(--admin-btn)] px-4 text-[12px] font-bold text-[var(--admin-btn-fg)]">Ir a Partners</Link>
        </div>
      </div>
    )
  }

  const status = PARTNER_STATUS_STYLES[partner.status]
  const paused = partner.status === 'paused'
  const now = new Date()
  const missingData = !partner.website && !partner.contact_name && !partner.support_email

  return (
    <div className="blox-admin min-h-screen bg-[#FAFAFA]" style={FONT}>
      <div className="mx-auto max-w-[1000px] px-4 py-5 sm:px-6 sm:py-7">
        <header className="flex flex-col gap-4 border-b border-[#E5E5E5] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <PartnerMark
              name={partner.name}
              initials={partner.initials}
              color={partner.color}
              logoUrl={partner.logo_url}
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[22px] font-black tracking-[-0.03em] text-[#0A0A0A] sm:text-[26px]">{partner.name}</h1>
                <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', status.className)}>{status.label}</span>
              </div>
              <p className="mt-0.5 text-[13px] text-[#525252]">{categoryLabel(partner.category)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push(`/blox/admin/partners/${partner.id}/editar`)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E0E4DF] bg-white px-4 text-[12px] font-bold text-[#525252] transition-colors hover:bg-[#F5F7F4]"
            >
              <Pencil className="size-4" strokeWidth={2.25} /> Editar
            </button>
            <button
              type="button"
              onClick={() => setPending({ kind: 'partner', next: paused ? 'active' : 'paused' })}
              disabled={busy}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E0E4DF] bg-white px-4 text-[12px] font-bold text-[#525252] transition-colors hover:bg-[#F5F7F4] disabled:opacity-50"
            >
              {paused
                ? <><Play className="size-4" strokeWidth={2.25} /> Activar</>
                : <><Pause className="size-4" strokeWidth={2.25} /> Pausar</>}
            </button>
          </div>
        </header>

        {/* Pausar la marca apaga TODOS sus beneficios: hay que decirlo donde se ve. */}
        {paused && (
          <p className="mt-4 rounded-xl border border-[#F0DFBE] bg-[#FFF9EE] px-4 py-3 text-[12px] leading-5 text-[#7A5200]">
            La marca está pausada, así que <b>ningún</b> beneficio suyo se le muestra al atleta,
            aunque figure activo en la lista de abajo.
          </p>
        )}

        {/* Datos de la marca */}
        <section className="mt-5 grid gap-3 sm:grid-cols-3">
          <DataCard icon={World} label="Sitio" value={partner.website} />
          <DataCard icon={User} label="Contacto" value={partner.contact_name} />
          <DataCard icon={Mail} label="Soporte" value={partner.support_email} />
        </section>

        {/* Estos datos no se piden al crear un beneficio: hay que completarlos acá. */}
        {missingData && (
          <button
            type="button"
            onClick={() => router.push(`/blox/admin/partners/${partner.id}/editar`)}
            className="mt-3 flex w-full items-center gap-2.5 rounded-xl border border-dashed border-[#D8DED9] bg-white px-4 py-3 text-left transition-colors hover:bg-[#FAFAFA]"
          >
            <Pencil className="size-4 shrink-0 text-[#2A6B4A]" strokeWidth={2.25} />
            <p className="text-[12px] leading-5 text-[#525252]">
              <b className="text-[#0A0A0A]">Faltan los datos de la marca.</b>{' '}
              El alta de un beneficio no los pide — cargalos acá para tener a quién escribirle
              cuando un atleta reclame.
            </p>
          </button>
        )}

        {/* Beneficios */}
        <section className="mt-6 overflow-hidden rounded-xl border border-[#E5E5E5] bg-white">
          <div className="flex items-center justify-between border-b border-[#EFF1EE] px-4 py-4 sm:px-5">
            <div>
              <h2 className="text-[15px] font-black text-[#0A0A0A]">Beneficios</h2>
              <p className="mt-0.5 text-[12px] text-[#737373]">{offers.length} {offers.length === 1 ? 'beneficio' : 'beneficios'} de esta marca.</p>
            </div>
          </div>
          {offers.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-[#F3F6F3] text-[#4D6154]"><Gift className="size-5" /></span>
              <p className="mt-3 text-[13px] font-bold text-[#0A0A0A]">Todavía no hay beneficios</p>
              <button
                type="button"
                onClick={() => router.push(`/blox/admin/partners/nuevo?partner=${partner.id}`)}
                className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--admin-btn)] px-3 text-[12px] font-bold text-[var(--admin-btn-fg)]"
              >
                <Plus className="size-4" strokeWidth={2.5} /> Cargar beneficio de {partner.name}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#EFF1EE]">
              {offers.map((o) => {
                const state = effectiveOfferState(o, partner, now)
                const offPaused = o.status === 'paused'
                return (
                  <article key={o.id} className="flex items-center gap-3 px-4 py-4 sm:px-5">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#EDF7F1] text-[#2A6B4A]"><Gift className="size-5" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-[14px] font-bold text-[#0A0A0A]">{o.title}</p>
                        <EffectiveStatePill state={state} />
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[12px] text-[#525252]">
                        <span>{categoryLabel(o.category)}</span>
                        <span className="text-[#CDD4CE]">·</span>
                        <span>{validityLabel(o.starts_at, o.ends_at)}</span>
                        {o.code && (
                          <>
                            <span className="text-[#CDD4CE]">·</span>
                            <span className="inline-flex items-center gap-1 font-mono text-[#2A6B4A]"><Ticket className="size-3.5" />{o.code}</span>
                          </>
                        )}
                      </p>
                      {o.description && <p className="mt-1 line-clamp-1 text-[12px] text-[#737373]">{o.description}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPending({ kind: 'offer', offer: o, next: offPaused ? 'active' : 'paused' })}
                      disabled={busy}
                      aria-label={offPaused ? `Activar ${o.title}` : `Pausar ${o.title}`}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-[#E0E4DF] bg-white px-3 text-[12px] font-bold text-[#525252] transition-colors hover:bg-[#F5F7F4] disabled:opacity-50"
                    >
                      {offPaused
                        ? <><Play className="size-3.5" strokeWidth={2.25} /> Activar</>
                        : <><Pause className="size-3.5" strokeWidth={2.25} /> Pausar</>}
                    </button>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>

      {/* El texto dice la consecuencia real, no "¿estás seguro?". */}
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => { if (!open) setPending(null) }}
        title={confirmTitle(pending, partner)}
        description={confirmDescription(pending, partner)}
        confirmLabel={pending?.next === 'paused' ? 'Pausar' : 'Activar'}
        onConfirm={() => { if (pending) void applyToggle(pending) }}
      />
    </div>
  )
}

function confirmTitle(p: PendingToggle | null, partner: Partner): string {
  if (!p) return ''
  if (p.kind === 'partner') {
    return p.next === 'paused' ? `¿Pausar ${partner.name}?` : `¿Activar ${partner.name}?`
  }
  return p.next === 'paused' ? '¿Pausar este beneficio?' : '¿Activar este beneficio?'
}

function confirmDescription(p: PendingToggle | null, partner: Partner): string {
  if (!p) return ''
  if (p.kind === 'partner') {
    return p.next === 'paused'
      ? `Los atletas dejan de ver TODOS los beneficios de ${partner.name} ahora mismo. Los que ya copiaron un código lo conservan.`
      : `Vuelven a verse los beneficios de ${partner.name} que estén activos y dentro de su vigencia.`
  }
  return p.next === 'paused'
    ? 'Los atletas dejan de verlo ahora mismo. Los que ya copiaron el código lo conservan.'
    : 'Queda visible para todos los atletas, si está dentro de su vigencia.'
}

function DataCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string | null
}) {
  return (
    <div className="rounded-xl border border-[#E5E5E5] bg-white p-4">
      <div className="flex items-center gap-2 text-[#737373]">
        <Icon className="size-4" />
        <span className="text-[11px] font-bold uppercase tracking-[0.08em]">{label}</span>
      </div>
      <p className={cn('mt-2 truncate text-[13px] font-semibold', value ? 'text-[#0A0A0A]' : 'text-[#A4AAA5]')}>
        {value || 'Sin cargar'}
      </p>
    </div>
  )
}
