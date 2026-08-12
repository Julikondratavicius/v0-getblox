'use client'

/**
 * Beneficios — la capa de descuentos de marcas partner en la app del atleta.
 *
 * Listado. Cada card lidera con la MARCA (logo + nombre) porque es lo que el
 * atleta reconoce de un vistazo, y cierra con el beneficio en grande, que es
 * lo que lo hace tocar.
 *
 * El chip de categoría solo se convierte en filtro cuando hay suficientes
 * beneficios como para que filtrar sirva — con tres, un filtro es ruido.
 */

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  IconArrowLeft as ArrowLeft,
  IconChevronRight as ChevronRight,
  IconCircleCheck as CircleCheck,
  IconGift as Gift,
  IconSearch as Search,
} from '@tabler/icons-react'
import { useAthleteFeaturesState } from '@/hooks/useAthleteFeatures'
import { useBeneficios } from '@/lib/hooks/use-beneficios'
import { PARTNER_CATEGORIES } from '@/lib/schemas/partner-application'
import { BrandMark, FONT, categoryLabel } from '@/components/client-app/beneficios-shared'

/** A partir de acá filtrar por categoría empieza a valer la pena. */
const FILTER_THRESHOLD = 6

export function BeneficiosClient({ token }: { token: string }) {
  const router = useRouter()
  const { features, ready } = useAthleteFeaturesState(token)
  const { offers, partners, loading } = useBeneficios(token)

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string | null>(null)

  const showFilters = offers.length >= FILTER_THRESHOLD

  const categories = useMemo(() => {
    const present = new Set(offers.map((o) => o.category).filter(Boolean) as string[])
    return PARTNER_CATEGORIES.filter((c) => present.has(c.value))
  }, [offers])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return offers.filter((o) => {
      if (category && o.category !== category) return false
      if (!q) return true
      const brand = partners.get(o.partner_id)?.name ?? ''
      return (
        o.title.toLowerCase().includes(q) ||
        (o.description ?? '').toLowerCase().includes(q) ||
        brand.toLowerCase().includes(q) ||
        categoryLabel(o.category).toLowerCase().includes(q)
      )
    })
  }, [offers, partners, query, category])

  // Mientras resuelve el flag no se muestra nada: que aparezca "no disponible"
  // y un segundo después el contenido es peor que esperar.
  if (!ready || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center" style={FONT}>
        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-(color:--app-border) border-t-(color:--app-accent)" />
      </div>
    )
  }

  if (!features.beneficios) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-8 text-center" style={FONT}>
        <div className="mb-3 flex size-14 items-center justify-center rounded-lg bg-(--app-accent-soft)">
          <Gift className="size-7 text-(color:--app-accent-fg)" stroke={1.75} />
        </div>
        <p className="text-[16px] font-bold text-(color:--app-text)">Beneficios</p>
        <p className="mt-1.5 max-w-xs text-[13px] leading-relaxed text-(color:--app-text-muted)">
          Todavía no está disponible en tu cuenta.
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen pb-28" style={{ background: 'var(--app-bg)', ...FONT }}>
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="px-4" style={{ paddingTop: 'max(20px, env(safe-area-inset-top, 20px))' }}>
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-(color:--app-border) bg-(--app-surface) transition-colors active:bg-(--app-border)"
            aria-label="Volver"
          >
            <ArrowLeft className="size-4 text-(color:--app-text)" />
          </button>
          <div>
            <h1 className="text-[20px] font-black leading-none tracking-tight text-(color:--app-text)">Beneficios</h1>
            <p className="mt-1 text-[12px] text-(color:--app-text-muted)">
              Descubrí los beneficios por ser parte de Blox
            </p>
          </div>
        </div>

        {offers.length > 0 && (
          <>
            <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-(color:--app-text-faint)" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar…"
                aria-label="Buscar beneficios"
                className="h-11 w-full rounded-xl border border-(color:--app-border) bg-(--app-surface) pl-9 pr-3 text-[15px] text-(color:--app-text) outline-none placeholder:text-(color:--app-text-faint) focus:border-(color:--app-accent)"
              />
            </div>

            {showFilters && categories.length > 1 && (
              <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
                <CategoryChip active={category === null} onClick={() => setCategory(null)}>
                  Todos
                </CategoryChip>
                {categories.map((c) => (
                  <CategoryChip
                    key={c.value}
                    active={category === c.value}
                    onClick={() => setCategory(category === c.value ? null : c.value)}
                  >
                    {c.label}
                  </CategoryChip>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Lista ──────────────────────────────────────────────────────────── */}
      <div className="mt-4 px-4">
        {offers.length === 0 ? (
          <EmptyState
            title="Todavía no hay beneficios"
            detail="Estamos cerrando acuerdos con marcas. Cuando haya alguno, te aparece acá."
          />
        ) : filtered.length === 0 ? (
          <EmptyState title="Sin resultados" detail="Probá con otra palabra." />
        ) : (
          <ul className="flex flex-col gap-3">
            {filtered.map((o) => {
              const brand = partners.get(o.partner_id)
              return (
                <li key={o.id}>
                  <Link
                    href={`/c/${token}/beneficios/${o.id}`}
                    className="block overflow-hidden rounded-2xl border border-(color:--app-border) bg-(--app-surface) transition-transform duration-150 active:scale-[0.985]"
                  >
                    <div className="flex items-start gap-3 p-4">
                      <BrandMark
                        name={brand?.name}
                        initials={brand?.initials}
                        color={brand?.color}
                        logoUrl={brand?.logo_url}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-[15px] font-black text-(color:--app-text)">
                            {brand?.name ?? 'Marca'}
                          </p>
                          {o.claimed_at && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-(--app-accent-soft) px-2 py-0.5 text-[10px] font-bold text-(color:--app-accent-fg)">
                              <CircleCheck className="size-3" stroke={2.25} />
                              Obtenido
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-(color:--app-text-faint)">
                          {categoryLabel(o.category)}
                        </p>
                        {o.description && (
                          <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-(color:--app-text-muted)">
                            {o.description}
                          </p>
                        )}
                      </div>
                      <ChevronRight className="mt-1 size-4 shrink-0 text-(color:--app-text-faint)" />
                    </div>

                    {/* El beneficio, que es lo que lo hace tocar. */}
                    <div className="border-t border-(color:--app-border-2) px-4 py-3">
                      <p className="text-[17px] font-black tracking-tight text-(color:--app-accent-fg)">
                        {o.title}
                      </p>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

function CategoryChip({
  active, onClick, children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`h-8 shrink-0 rounded-full px-3.5 text-[12px] font-bold transition-colors ${
        active
          ? 'bg-(--app-accent) text-(--app-on-accent)'
          : 'border border-(color:--app-border) bg-(--app-surface) text-(color:--app-text-muted)'
      }`}
    >
      {children}
    </button>
  )
}

function EmptyState({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-(color:--app-border) px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-(--app-accent-soft)">
        <Gift className="size-6 text-(color:--app-accent-fg)" stroke={1.75} />
      </span>
      <p className="mt-3 text-[15px] font-bold text-(color:--app-text)">{title}</p>
      <p className="mt-1 max-w-xs text-[13px] leading-relaxed text-(color:--app-text-muted)">{detail}</p>
    </div>
  )
}
