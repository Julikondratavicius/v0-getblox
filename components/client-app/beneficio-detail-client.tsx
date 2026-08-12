'use client'

/**
 * El detalle de un beneficio, y su canje.
 *
 * Es pantalla propia y no un bottom sheet porque tiene URL (se puede volver
 * con el botón del navegador) y porque los términos de la marca pueden ser
 * largos — un sheet obliga a scrollear dentro de un sheet.
 *
 * El canje sí es un sheet: es un momento corto y de una sola acción (copiar).
 * Es además el único lugar donde el código existe, así que es el lugar
 * correcto para aclarar quién entrega el beneficio — justo antes de que el
 * atleta actúe, no escondido en un link.
 */

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  IconAlertTriangle as AlertTriangle,
  IconArrowLeft as ArrowLeft,
  IconCalendar as Calendar,
  IconCheck as Check,
  IconCopy as Copy,
  IconExternalLink as ExternalLink,
  IconGift as Gift,
  IconX as X,
} from '@tabler/icons-react'
import { useAthleteFeaturesState } from '@/hooks/useAthleteFeatures'
import { useBeneficios } from '@/lib/hooks/use-beneficios'
import { BrandMark, FONT, categoryLabel, vigencia } from '@/components/client-app/beneficios-shared'

export function BeneficioDetailClient({ token, offerId }: { token: string; offerId: string }) {
  const router = useRouter()
  const { features, ready } = useAthleteFeaturesState(token)
  const { offers, partners, loading, markClaimed } = useBeneficios(token)

  const [sheetOpen, setSheetOpen] = useState(false)
  const [claiming, setClaiming] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const offer = useMemo(() => offers.find((o) => o.id === offerId) ?? null, [offers, offerId])
  const brand = offer ? partners.get(offer.partner_id) : undefined

  // Si ya lo tenía obtenido, el sheet abre con el código puesto sin volver a
  // pegarle al servidor.
  const code = offer?.code ?? null

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(t)
  }, [copied])

  async function obtener() {
    if (!offer || claiming) return

    // Ya lo tenía: se abre directo, sin pedir nada.
    if (offer.claimed_at && code) { setSheetOpen(true); return }

    setClaiming(true)
    setError(null)
    try {
      const res = await fetch('/api/client/beneficios/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, offer_id: offer.id }),
      })
      const json = await res.json().catch(() => ({}))

      if (!res.ok) {
        // 409 = venció o lo pausaron mientras lo miraba.
        setError(json.error ?? 'No pudimos obtener el beneficio. Probá de nuevo.')
        return
      }

      markClaimed(offer.id, json.code ?? null, json.claimed_at)
      setSheetOpen(true)
    } catch {
      setError('Necesitás conexión para obtener el código.')
    } finally {
      setClaiming(false)
    }
  }

  async function copy() {
    if (!code) return
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
    } catch {
      // Fallback para contextos sin clipboard API (http, WebViews viejas).
      const el = document.createElement('textarea')
      el.value = code
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
      setCopied(true)
    }
  }

  if (!ready || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center" style={FONT}>
        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-(color:--app-border) border-t-(color:--app-accent)" />
      </div>
    )
  }

  // Feature apagada, o el beneficio dejó de estar visible (venció, lo pausaron,
  // pausaron la marca). Es el mismo estado desde el punto de vista del atleta:
  // esto ya no está.
  if (!features.beneficios || !offer) {
    return (
      <div className="min-h-screen" style={{ background: 'var(--app-bg)', ...FONT }}>
        <div className="px-4" style={{ paddingTop: 'max(20px, env(safe-area-inset-top, 20px))' }}>
          <button
            onClick={() => router.push(`/c/${token}/beneficios`)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-(color:--app-border) bg-(--app-surface)"
            aria-label="Volver"
          >
            <ArrowLeft className="size-4 text-(color:--app-text)" />
          </button>
        </div>
        <div className="flex min-h-[60vh] flex-col items-center justify-center px-8 text-center">
          <div className="mb-3 flex size-14 items-center justify-center rounded-lg bg-(--app-surface-3)">
            <Gift className="size-7 text-(color:--app-text-faint)" stroke={1.75} />
          </div>
          <p className="text-[16px] font-bold text-(color:--app-text)">Este beneficio ya no está disponible</p>
          <p className="mt-1.5 max-w-xs text-[13px] leading-relaxed text-(color:--app-text-muted)">
            Puede que haya terminado o que la marca lo haya pausado.
          </p>
          <Link
            href={`/c/${token}/beneficios`}
            className="mt-5 flex h-11 items-center rounded-xl bg-(--app-accent) px-5 text-[14px] font-bold text-(--app-on-accent)"
          >
            Ver otros beneficios
          </Link>
        </div>
      </div>
    )
  }

  const claimed = Boolean(offer.claimed_at)

  return (
    <div className="min-h-screen pb-32" style={{ background: 'var(--app-bg)', ...FONT }}>
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="px-4" style={{ paddingTop: 'max(20px, env(safe-area-inset-top, 20px))' }}>
        <button
          onClick={() => router.push(`/c/${token}/beneficios`)}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-(color:--app-border) bg-(--app-surface) transition-colors active:bg-(--app-border)"
          aria-label="Volver"
        >
          <ArrowLeft className="size-4 text-(color:--app-text)" />
        </button>

        <div className="mt-4 flex items-center gap-3">
          <BrandMark
            name={brand?.name}
            initials={brand?.initials}
            color={brand?.color}
            logoUrl={brand?.logo_url}
            size={56}
          />
          <div className="min-w-0">
            <p className="truncate text-[17px] font-black text-(color:--app-text)">{brand?.name ?? 'Marca'}</p>
            <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-(color:--app-text-faint)">
              {categoryLabel(offer.category)}
            </p>
          </div>
        </div>

        {/* El beneficio, grande. */}
        <p className="mt-5 text-[30px] font-black leading-tight tracking-tight text-(color:--app-accent-fg)">
          {offer.title}
        </p>

        {offer.description && (
          <p className="mt-3 text-[15px] leading-relaxed text-(color:--app-text-muted)">
            {offer.description}
          </p>
        )}

        <p className="mt-4 flex items-center gap-2 text-[13px] text-(color:--app-text-muted)">
          <Calendar className="size-4 shrink-0 text-(color:--app-text-faint)" stroke={1.75} />
          {vigencia(offer.starts_at, offer.ends_at)}
        </p>

        {claimed && (
          <p className="mt-3 flex items-center gap-2 rounded-xl bg-(--app-accent-soft) px-3.5 py-2.5 text-[13px] font-semibold text-(color:--app-accent-fg)">
            <Check className="size-4 shrink-0" stroke={2.5} />
            Ya obtuviste este beneficio
          </p>
        )}

        {error && (
          <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-[13px] leading-relaxed text-red-700">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" stroke={2} />
            {error}
          </p>
        )}

        {/* Condiciones de la marca */}
        {offer.terms && (
          <section className="mt-6 rounded-2xl border border-(color:--app-border) bg-(--app-surface) p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-(color:--app-text-faint)">
              Condiciones
            </p>
            <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-(color:--app-text-muted)">
              {offer.terms}
            </p>
          </section>
        )}

        <Link
          href="/beneficios/terminos"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-block text-[12px] text-(color:--app-text-faint) underline underline-offset-2"
        >
          Términos y condiciones
        </Link>
      </div>

      {/* ── CTA fijo ───────────────────────────────────────────────────────── */}
      <div
        className="fixed inset-x-0 bottom-0 z-30 border-t border-(color:--app-border) bg-(--app-surface) px-4 pt-3"
        style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto max-w-[430px]">
          <button
            type="button"
            onClick={() => void obtener()}
            disabled={claiming}
            className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-(--app-accent) text-[15px] font-black text-(--app-on-accent) transition-transform duration-150 active:scale-[0.98] disabled:opacity-60"
          >
            {claiming ? 'Obteniendo…' : claimed ? 'Ver mi código' : 'Obtener beneficio'}
          </button>
        </div>
      </div>

      {/* ── Sheet de canje ─────────────────────────────────────────────────── */}
      {sheetOpen && code && (
        <div className="fixed inset-0 z-50 flex items-end" role="dialog" aria-modal="true" aria-label="Tu código">
          <button
            className="absolute inset-0 bg-black/50"
            onClick={() => setSheetOpen(false)}
            aria-label="Cerrar"
            tabIndex={-1}
          />
          <div
            className="relative w-full rounded-t-3xl bg-(--app-surface) px-5 pt-5"
            style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}
          >
            <div className="mb-4 flex items-center justify-between">
              <p className="text-[17px] font-black text-(color:--app-text)">Tu código</p>
              <button
                onClick={() => setSheetOpen(false)}
                className="flex size-9 items-center justify-center rounded-full text-(color:--app-text-faint) transition-colors active:bg-(--app-surface-3)"
                aria-label="Cerrar"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="rounded-2xl border-2 border-dashed border-(color:--app-accent) bg-(--app-accent-soft) px-4 py-6 text-center">
              <p className="font-mono text-[26px] font-black tracking-[0.12em] text-(color:--app-accent-fg)">
                {code}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void copy()}
              className="mt-4 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-(--app-accent) text-[15px] font-black text-(--app-on-accent) transition-transform duration-150 active:scale-[0.98]"
            >
              {copied
                ? <><Check className="size-5" stroke={2.5} /> ¡Copiado!</>
                : <><Copy className="size-5" stroke={2} /> Copiar código</>}
            </button>

            {brand?.website && (
              <a
                href={normalizeUrl(brand.website)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2.5 flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-(color:--app-border) text-[14px] font-bold text-(color:--app-text)"
              >
                Ir a {brand.name} <ExternalLink className="size-4" stroke={2} />
              </a>
            )}

            {/* Quién entrega. Va acá, en el momento en que el atleta va a
                usarlo, y no escondido en un link. */}
            <p className="mt-4 text-center text-[11px] leading-relaxed text-(color:--app-text-faint)">
              Lo entrega {brand?.name ?? 'la marca'}. Blox no vende ni cobra este producto.{' '}
              <Link href="/beneficios/terminos" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                Términos
              </Link>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

/** El sitio se carga a mano en el admin: puede venir sin protocolo. */
function normalizeUrl(raw: string): string {
  const v = raw.trim()
  return /^https?:\/\//i.test(v) ? v : `https://${v}`
}
