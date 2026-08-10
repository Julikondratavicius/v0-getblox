'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  IconGift as Gift,
  IconMail as Mail,
  IconPlus as Plus,
  IconTicket as Ticket,
  IconUser as User,
  IconWorld as World,
} from '@tabler/icons-react'
import { toast } from 'sonner'
import { useCoach } from '@/components/blox-admin/coach-context'
import { useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import { cn } from '@/lib/utils'
import type { Partner, PartnerOffer } from '@/lib/partners'
import { readLocal } from '@/lib/partners-local'
import {
  FONT,
  PartnerMark,
  PARTNER_STATUS_STYLES,
  OfferStatusPill,
  categoryLabel,
  validityLabel,
  authHeaders,
} from '@/components/blox-admin/partners-shared'

export function PartnerDetail({ partnerId }: { partnerId: string }) {
  const { is_superadmin, supabase } = useCoach()
  const router = useRouter()
  const { setItems } = useBreadcrumb()

  const [partner, setPartner] = React.useState<Partner | null>(null)
  const [offers, setOffers] = React.useState<PartnerOffer[]>([])
  const [loading, setLoading] = React.useState(true)
  const [toggling, setToggling] = React.useState(false)
  const isLocal = partnerId.startsWith('local-') || partner?.id.startsWith('local-')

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
      const allOffers = [...local.offers, ...dbOffers].filter((o) => o.partner_id === partnerId)
      setPartner(p)
      setOffers(allOffers)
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

  async function toggleStatus() {
    if (!partner || toggling) return
    const next = partner.status === 'active' ? 'paused' : 'active'
    setToggling(true)
    // Optimista.
    setPartner({ ...partner, status: next })
    if (!isLocal) {
      try {
        const res = await fetch('/api/blox-admin/partners', {
          method: 'PATCH',
          headers: await authHeaders(supabase),
          body: JSON.stringify({ id: partner.id, status: next }),
        })
        if (!res.ok) throw new Error()
      } catch {
        toast.error('No se pudo actualizar el estado.')
        setPartner({ ...partner, status: partner.status })
      }
    }
    setToggling(false)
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

  return (
    <div className="blox-admin min-h-screen bg-[#FAFAFA]" style={FONT}>
      <div className="mx-auto max-w-[1000px] px-4 py-5 sm:px-6 sm:py-7">
        <header className="flex flex-col gap-4 border-b border-[#E5E5E5] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <PartnerMark name={partner.name} initials={partner.initials} color={partner.color} />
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
              onClick={toggleStatus}
              disabled={toggling}
              className="h-10 rounded-xl border border-[#E0E4DF] bg-white px-4 text-[12px] font-bold text-[#525252] transition-colors hover:bg-[#F5F7F4] disabled:opacity-50"
            >
              {partner.status === 'active' ? 'Pausar' : 'Activar'}
            </button>
            <button
              type="button"
              onClick={() => router.push(`/blox/admin/partners/nuevo?partner=${partner.id}`)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 text-[12px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)]"
            >
              <Plus className="size-4" strokeWidth={2.5} /> Nuevo beneficio
            </button>
          </div>
        </header>

        {/* Datos de la marca */}
        <section className="mt-5 grid gap-3 sm:grid-cols-3">
          <DataCard icon={World} label="Sitio" value={partner.website || '—'} />
          <DataCard icon={User} label="Contacto" value={partner.contact_name || '—'} />
          <DataCard icon={Mail} label="Soporte" value={partner.support_email || '—'} />
        </section>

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
                <Plus className="size-4" strokeWidth={2.5} /> Nuevo beneficio
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#EFF1EE]">
              {offers.map((o) => (
                <article key={o.id} className="flex items-center gap-3 px-4 py-4 sm:px-5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#EDF7F1] text-[#2A6B4A]"><Gift className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-[14px] font-bold text-[#0A0A0A]">{o.title}</p>
                      <OfferStatusPill status={o.status} />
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
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function DataCard({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[#E5E5E5] bg-white p-4">
      <div className="flex items-center gap-2 text-[#737373]">
        <Icon className="size-4" />
        <span className="text-[11px] font-bold uppercase tracking-[0.08em]">{label}</span>
      </div>
      <p className="mt-2 truncate text-[13px] font-semibold text-[#0A0A0A]">{value}</p>
    </div>
  )
}
