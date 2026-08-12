'use client'

/**
 * Hub de BLOX Partners.
 *
 * Una sola lista: los BENEFICIOS. Antes había un segmento Partners/Beneficios,
 * pero eran la misma información mirada de dos formas y obligaba a elegir una
 * pestaña antes de poder buscar. La marca no desaparece — encabeza cada grupo
 * y sigue siendo navegable — simplemente deja de ser una vista aparte.
 */

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  IconChevronRight as ChevronRight,
  IconGift as Gift,
  IconPlus as Plus,
  IconSearch as Search,
  IconSparkles as Sparkles,
  IconTicket as Ticket,
} from '@tabler/icons-react'
import { useCoach } from '@/components/blox-admin/coach-context'
import { cn } from '@/lib/utils'
import { effectiveOfferState, type Partner, type PartnerOffer } from '@/lib/partners'
import { readLocal } from '@/lib/partners-local'
import {
  FONT,
  PartnerMark,
  EffectiveStatePill,
  categoryLabel,
  validityLabel,
  authHeaders,
} from '@/components/blox-admin/partners-shared'

type Group = { partner: Partner | null; partnerId: string; offers: PartnerOffer[] }

export function PartnersHub() {
  const { is_superadmin, supabase } = useCoach()
  const router = useRouter()
  const [partners, setPartners] = React.useState<Partner[]>([])
  const [offers, setOffers] = React.useState<PartnerOffer[]>([])
  const [loading, setLoading] = React.useState(true)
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

  const byId = React.useMemo(
    () => new Map(partners.map((p) => [p.id, p])),
    [partners],
  )

  // Filtra por marca, categoría o texto del beneficio — un solo buscador para
  // todo, sin tener que saber de antemano en qué pestaña estaba lo que buscás.
  const groups: Group[] = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    const matches = offers.filter((o) => {
      if (!q) return true
      const partner = byId.get(o.partner_id)
      return (
        o.title.toLowerCase().includes(q) ||
        (o.description ?? '').toLowerCase().includes(q) ||
        (partner?.name ?? '').toLowerCase().includes(q) ||
        categoryLabel(o.category).toLowerCase().includes(q)
      )
    })

    const map = new Map<string, Group>()
    for (const o of matches) {
      const g = map.get(o.partner_id)
      if (g) g.offers.push(o)
      else map.set(o.partner_id, { partnerId: o.partner_id, partner: byId.get(o.partner_id) ?? null, offers: [o] })
    }
    return [...map.values()]
  }, [offers, byId, query])

  if (!is_superadmin) return null

  const now = new Date()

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

        <div className="relative mt-5 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#737373]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-10 w-full rounded-lg border border-[#E5E5E5] bg-white pl-9 pr-3 text-[13px] text-[#0A0A0A] outline-none focus:border-[#2A6B4A]"
            placeholder="Buscar beneficio, marca o categoría"
            aria-label="Buscar beneficios"
          />
        </div>

        {loading ? (
          <p className="mt-8 text-[13px] text-[#737373]">Cargando…</p>
        ) : groups.length === 0 ? (
          <EmptyState
            title={offers.length === 0 ? 'Todavía no cargaste beneficios' : 'Sin resultados'}
            detail={offers.length === 0
              ? 'Creá el primero y definí cómo lo recibe el atleta.'
              : 'Probá con otro término.'}
            cta={offers.length === 0}
            onCta={() => router.push('/blox/admin/partners/nuevo')}
          />
        ) : (
          <div className="mt-4 space-y-4">
            {groups.map(({ partner, partnerId, offers: list }) => (
              <section key={partnerId} className="overflow-hidden rounded-xl border border-[#E5E5E5] bg-white">
                {/* La marca encabeza el grupo y sigue siendo navegable. */}
                <Link
                  href={`/blox/admin/partners/${partnerId}`}
                  className="flex items-center gap-3 border-b border-[#EFF1EE] px-4 py-3.5 transition-colors duration-150 hover:bg-[#FAFAFA] sm:px-5"
                >
                  <PartnerMark
                    name={partner?.name}
                    initials={partner?.initials}
                    color={partner?.color}
                    logoUrl={partner?.logo_url}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-[14px] font-bold text-[#0A0A0A]">{partner?.name ?? 'Marca'}</p>
                      {partner?.status === 'paused' && (
                        <span className="rounded-full bg-[#FFF7E6] px-2 py-0.5 text-[10px] font-bold text-[#9A5B00]">
                          Marca pausada
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[12px] text-[#525252]">
                      {categoryLabel(partner?.category)} · {list.length} {list.length === 1 ? 'beneficio' : 'beneficios'}
                    </p>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-[#A4AAA5]" />
                </Link>

                <div className="divide-y divide-[#EFF1EE]">
                  {list.map((o) => (
                    <article key={o.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#EDF7F1] text-[#2A6B4A]">
                        <Gift className="size-4.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-[14px] font-bold text-[#0A0A0A]">{o.title}</p>
                          {/* Estado efectivo, no el guardado. */}
                          <EffectiveStatePill state={effectiveOfferState(o, partner, now)} />
                        </div>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-[#525252]">
                          <span>{categoryLabel(o.category)}</span>
                          <span className="text-[#CDD4CE]">·</span>
                          <span>{validityLabel(o.starts_at, o.ends_at)}</span>
                          {o.code && (
                            <>
                              <span className="text-[#CDD4CE]">·</span>
                              <span className="inline-flex items-center gap-1 font-mono text-[#2A6B4A]">
                                <Ticket className="size-3.5" />{o.code}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function EmptyState({
  title,
  detail,
  cta,
  onCta,
}: {
  title: string
  detail: string
  cta: boolean
  onCta: () => void
}) {
  return (
    <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D8DED9] bg-white px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-[#F3F6F3] text-[#4D6154]">
        <Gift className="size-6" strokeWidth={1.8} />
      </span>
      <p className="mt-4 text-[15px] font-black text-[#0A0A0A]">{title}</p>
      <p className="mt-1 max-w-xs text-[12px] leading-5 text-[#7A847D]">{detail}</p>
      {cta && (
        <button
          type="button"
          onClick={onCta}
          className={cn(
            'mt-5 inline-flex h-10 items-center gap-2 rounded-xl px-4 text-[12px] font-bold',
            'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)] hover:bg-[var(--admin-btn-hover)]',
          )}
        >
          <Plus className="size-4" strokeWidth={2.5} /> Nuevo beneficio
        </button>
      )}
    </div>
  )
}
