'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  IconBuildingStore as BuildingStore,
  IconChevronRight as ChevronRight,
  IconGift as Gift,
  IconPlus as Plus,
  IconSearch as Search,
  IconSparkles as Sparkles,
} from '@tabler/icons-react'
import { useCoach } from '@/components/blox-admin/coach-context'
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

type Section = 'partners' | 'offers'

export function PartnersHub() {
  const { is_superadmin, supabase } = useCoach()
  const router = useRouter()
  const [partners, setPartners] = React.useState<Partner[]>([])
  const [offers, setOffers] = React.useState<PartnerOffer[]>([])
  const [loading, setLoading] = React.useState(true)
  const [section, setSection] = React.useState<Section>('partners')
  const [query, setQuery] = React.useState('')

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
      } catch {
        // Silencioso: si la migración no corrió, mostramos sólo lo local.
      }
      if (!alive) return
      const seenP = new Set(dbPartners.map((p) => p.id))
      const seenO = new Set(dbOffers.map((o) => o.id))
      setPartners([...local.partners.filter((p) => !seenP.has(p.id)), ...dbPartners])
      setOffers([...local.offers.filter((o) => !seenO.has(o.id)), ...dbOffers])
      setLoading(false)
    }
    load()
    return () => { alive = false }
  }, [supabase])

  if (!is_superadmin) return null

  const offersByPartner = React.useMemo(() => {
    const map = new Map<string, number>()
    for (const o of offers) map.set(o.partner_id, (map.get(o.partner_id) ?? 0) + 1)
    return map
  }, [offers])

  const partnerName = React.useCallback(
    (id: string) => partners.find((p) => p.id === id)?.name ?? 'Marca',
    [partners],
  )

  const q = query.trim().toLowerCase()
  const filteredPartners = partners.filter(
    (p) => !q || p.name.toLowerCase().includes(q) || categoryLabel(p.category).toLowerCase().includes(q),
  )
  const filteredOffers = offers.filter(
    (o) => !q || o.title.toLowerCase().includes(q) || partnerName(o.partner_id).toLowerCase().includes(q),
  )

  return (
    <div className="blox-admin min-h-screen bg-[#FAFAFA]" style={FONT}>
      <div className="mx-auto max-w-[1480px] px-4 py-5 sm:px-6 sm:py-7 xl:px-8">
        <header className="flex flex-col gap-4 border-b border-[#E5E5E5] pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF7EF] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#216B43]">
                <Sparkles className="size-3.5" strokeWidth={2} />
                Blox Partners
              </span>
              <span className="rounded-full border border-[#E5E5E5] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#525252]">
                Sólo superadmin
              </span>
            </div>
            <h1 className="text-[26px] font-black tracking-[-0.03em] text-[#0A0A0A] sm:text-[30px]">Partners</h1>
            <p className="mt-1.5 max-w-2xl text-[13px] leading-5 text-[#525252] sm:text-[14px]">
              Las marcas con las que trabajamos y los beneficios que reciben los atletas.
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push('/blox/admin/partners/nuevo')}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 text-[13px] font-bold text-[var(--admin-btn-fg)] transition-[background-color] duration-150 hover:bg-[var(--admin-btn-hover)]"
          >
            <Plus className="size-4" strokeWidth={2.5} />
            Nuevo beneficio
          </button>
        </header>

        <nav className="mt-5 flex gap-1 rounded-xl border border-[#E5E5E5] bg-white p-1" aria-label="Secciones">
          <SegButton active={section === 'partners'} onClick={() => setSection('partners')} label="Partners" count={partners.length} />
          <SegButton active={section === 'offers'} onClick={() => setSection('offers')} label="Beneficios" count={offers.length} />
        </nav>

        <div className="relative mt-4 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#737373]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-10 w-full rounded-lg border border-[#E5E5E5] bg-white pl-9 pr-3 text-[13px] text-[#0A0A0A] outline-none focus:border-[#2A6B4A]"
            placeholder={section === 'partners' ? 'Buscar marca o categoría' : 'Buscar beneficio o marca'}
          />
        </div>

        {loading ? (
          <p className="mt-8 text-[13px] text-[#737373]">Cargando…</p>
        ) : section === 'partners' ? (
          filteredPartners.length === 0 ? (
            <EmptyState
              icon={BuildingStore}
              title={partners.length === 0 ? 'Todavía no cargaste partners' : 'Sin resultados'}
              detail={partners.length === 0 ? 'Cuando cargues un beneficio, la marca aparece acá.' : 'Probá con otro término.'}
              cta={partners.length === 0}
              onCta={() => router.push('/blox/admin/partners/nuevo')}
            />
          ) : (
            <section className="mt-4 overflow-hidden rounded-xl border border-[#E5E5E5] bg-white">
              <div className="divide-y divide-[#EFF1EE]">
                {filteredPartners.map((p) => {
                  const status = PARTNER_STATUS_STYLES[p.status]
                  const count = offersByPartner.get(p.id) ?? 0
                  return (
                    <Link
                      key={p.id}
                      href={`/blox/admin/partners/${p.id}`}
                      className="flex w-full items-center gap-3 px-4 py-4 text-left transition-colors duration-150 hover:bg-[#FAFAFA] sm:px-5"
                    >
                      <PartnerMark name={p.name} initials={p.initials} color={p.color} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-[14px] font-bold text-[#0A0A0A]">{p.name}</p>
                          <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold', status.className)}>{status.label}</span>
                        </div>
                        <p className="mt-1 truncate text-[12px] text-[#525252]">
                          {categoryLabel(p.category)} · {count} {count === 1 ? 'beneficio' : 'beneficios'}
                        </p>
                      </div>
                      <ChevronRight className="size-4 shrink-0 text-[#A4AAA5]" />
                    </Link>
                  )
                })}
              </div>
            </section>
          )
        ) : filteredOffers.length === 0 ? (
          <EmptyState
            icon={Gift}
            title={offers.length === 0 ? 'Todavía no cargaste beneficios' : 'Sin resultados'}
            detail={offers.length === 0 ? 'Creá el primero y definí cómo se ve para el atleta.' : 'Probá con otro término.'}
            cta={offers.length === 0}
            onCta={() => router.push('/blox/admin/partners/nuevo')}
          />
        ) : (
          <section className="mt-4 overflow-hidden rounded-xl border border-[#E5E5E5] bg-white">
            <div className="divide-y divide-[#EFF1EE]">
              {filteredOffers.map((o) => {
                const p = partners.find((x) => x.id === o.partner_id)
                return (
                  <Link
                    key={o.id}
                    href={`/blox/admin/partners/${o.partner_id}`}
                    className="flex w-full items-center gap-3 px-4 py-4 text-left transition-colors duration-150 hover:bg-[#FAFAFA] sm:px-5"
                  >
                    <PartnerMark name={p?.name} initials={p?.initials} color={p?.color} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-[14px] font-bold text-[#0A0A0A]">{o.title}</p>
                        <OfferStatusPill status={o.status} />
                      </div>
                      <p className="mt-1 truncate text-[12px] text-[#525252]">
                        {partnerName(o.partner_id)} · {categoryLabel(o.category)} · {validityLabel(o.starts_at, o.ends_at)}
                      </p>
                    </div>
                    <ChevronRight className="size-4 shrink-0 text-[#A4AAA5]" />
                  </Link>
                )
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}

function SegButton({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex h-10 flex-1 items-center justify-center gap-2 rounded-lg px-4 text-[13px] font-semibold transition-colors duration-150 sm:flex-none',
        active ? 'bg-[#123528] text-white' : 'text-[#525252] hover:bg-[#F5F7F4] hover:text-[#0A0A0A]',
      )}
    >
      {label}
      <span className={cn('rounded-full px-1.5 py-0.5 text-[10px] font-bold', active ? 'bg-white/15 text-white' : 'bg-[#F3F4F2] text-[#525252]')}>
        {count}
      </span>
    </button>
  )
}

function EmptyState({
  icon: Icon,
  title,
  detail,
  cta,
  onCta,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
  title: string
  detail: string
  cta: boolean
  onCta: () => void
}) {
  return (
    <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D8DED9] bg-white px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-[#F3F6F3] text-[#4D6154]">
        <Icon className="size-6" strokeWidth={1.8} />
      </span>
      <p className="mt-4 text-[15px] font-black text-[#0A0A0A]">{title}</p>
      <p className="mt-1 max-w-xs text-[12px] leading-5 text-[#7A847D]">{detail}</p>
      {cta && (
        <button
          type="button"
          onClick={onCta}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--admin-btn)] px-4 text-[12px] font-bold text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)]"
        >
          <Plus className="size-4" strokeWidth={2.5} /> Nuevo beneficio
        </button>
      )}
    </div>
  )
}
