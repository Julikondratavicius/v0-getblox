'use client'

/**
 * Requiere tu atención — versión rankeada por el motor de señales.
 *
 * Reemplaza al bloque que miraba solo fichas federativas y bajas. La diferencia
 * que importa no es que mire más cosas: es que las mira JUNTAS. Antes, un
 * atleta con la ficha por vencer y bienestar bajo aparecía en dos lugares
 * distintos sin que nada dijera cuál mirar primero.
 *
 * Una tarjeta por atleta, no una por dato. Colapsada muestra el titular;
 * expandida muestra la evidencia que elevó el caso y la recomendación.
 *
 * Solo lee. Las acciones sobre cada caso llegan en la fase siguiente.
 */

import * as React from 'react'
import Link from 'next/link'
import {
  IconAlertTriangle as AlertTriangle,
  IconChevronDown as ChevronDown,
  IconChevronUp as ChevronUp,
  IconMoodCheck as MoodCheck,
} from '@tabler/icons-react'
import type { AthleteDecisionCase, IntelligenceSnapshot } from '@/lib/intelligence/types'
import { PRIORITY_META, SOURCE_LABEL, fmtRelative } from '@/lib/intelligence/presentation'
import { ClubAttentionCaseActions } from '@/components/club/club-attention-case-actions'
import { cn } from '@/lib/utils'

/** Lo que decide qué acciones se ofrecen. Lo resuelve el servidor. */
type AttentionContext = { canEditRoster: boolean; notasEnabled: boolean }

/** Cuántos casos se muestran antes de derivar al plantel. Más que esto deja de
 *  ser una lista para mirar y pasa a ser una tabla para recorrer. */
const MAX_VISIBLE = 5

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : '')).toUpperCase() || '?'
}

function CaseRow({
  item,
  slug,
  clubId,
  token,
  canEditRoster,
  notasEnabled,
  onResolved,
}: {
  item: AthleteDecisionCase
  slug: string
  clubId: string
  token: string
  canEditRoster: boolean
  notasEnabled: boolean
  onResolved: (caseId: string) => void
}) {
  const [open, setOpen] = React.useState(false)
  const meta = PRIORITY_META[item.priority]

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#FAFAFA]"
      >
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-black"
          style={{ background: meta.bg, color: meta.fg }}
        >
          {initials(item.athlete.name)}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <p className="truncate text-[14px] font-bold text-[#0A0A0A]">{item.athlete.name}</p>
            {/* La gravedad nunca va solo por color: siempre lleva la etiqueta. */}
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wide"
              style={{ background: meta.bg, color: meta.fg }}
            >
              {meta.label}
            </span>
          </div>
          <p className="truncate text-[12px] text-[#525252]">{item.headline}</p>
        </div>

        {open
          ? <ChevronUp className="size-4 shrink-0 text-[#737373]" />
          : <ChevronDown className="size-4 shrink-0 text-[#737373]" />}
      </button>

      {open && (
        <div className="border-t border-[#F5F5F5] bg-[#FCFDFB] px-4 py-3.5">
          {/* Evidencia: por qué Blox elevó esto. Sin esto la tarjeta es una
              opinión sin respaldo y el staff no la puede evaluar. */}
          <ul className="flex flex-col gap-2">
            {item.signals.flatMap((s) => s.evidence).map((ev) => (
              <li key={ev.id} className="flex flex-wrap items-baseline gap-x-2 text-[12px]">
                <span className="font-bold text-[#0A0A0A]">{ev.label}:</span>
                <span className="text-[#302f2b]">{ev.value}</span>
                <span className="text-[#737373]">
                  {SOURCE_LABEL[ev.source] ?? ev.source} · {fmtRelative(ev.observedAt)}
                </span>
              </li>
            ))}
          </ul>

          <p className="mt-3 border-t border-[#EDF0EB] pt-3 text-[12px] leading-5 text-[#302f2b]">
            <span className="font-bold">Sugerencia:</span> {item.recommendation}
          </p>

          <ClubAttentionCaseActions
            case_={item}
            clubId={clubId}
            slug={slug}
            token={token}
            canEditRoster={canEditRoster}
            notasEnabled={notasEnabled}
            onResolved={() => onResolved(item.id)}
          />

          <Link
            href={`/club/${slug}/plantel`}
            className="mt-3 inline-flex text-[12px] font-semibold text-[#2a6b4a] hover:underline"
          >
            Ver en el plantel →
          </Link>
        </div>
      )}
    </div>
  )
}

export function ClubAttentionPanel({
  clubId,
  slug,
  token,
  onCasesChange,
}: {
  clubId: string
  slug: string
  token: string
  /** Le avisa al dashboard si hay casos, porque de eso depende el layout del
   *  grid que lo contiene. Sin esto el grid queda en dos columnas con una
   *  vacía. */
  onCasesChange?: (hasCases: boolean) => void
}) {
  const [snapshot, setSnapshot] = React.useState<IntelligenceSnapshot | null>(null)
  const [ctx, setCtx] = React.useState<AttentionContext>({ canEditRoster: false, notasEnabled: false })
  const [loading, setLoading] = React.useState(true)
  // Casos ya resueltos en esta sesión. Se sacan de la lista sin recargar todo:
  // el motor los recalcula igual en el próximo refresh.
  const [resueltos, setResueltos] = React.useState<Set<string>>(new Set())

  const notify = React.useRef(onCasesChange)
  notify.current = onCasesChange

  React.useEffect(() => {
    let alive = true

    ;(async () => {
      try {
        const res = await fetch(`/api/club/intelligence?club_id=${clubId}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!alive) return

        // 404 = la feature no está prendida para esta cuenta, o no tiene acceso
        // al club. En cualquiera de los dos casos el panel simplemente no está.
        if (!res.ok) {
          setSnapshot(null)
          notify.current?.(false)
          return
        }

        const json = await res.json() as {
          snapshot: IntelligenceSnapshot
          context?: AttentionContext
        }
        if (!alive) return
        setSnapshot(json.snapshot)
        if (json.context) setCtx(json.context)
        notify.current?.(json.snapshot.cases.length > 0)
      } catch {
        if (!alive) return
        setSnapshot(null)
        notify.current?.(false)
      } finally {
        if (alive) setLoading(false)
      }
    })()

    return () => { alive = false }
  }, [clubId, token])

  const resolver = React.useCallback((caseId: string) => {
    setResueltos((prev) => {
      const next = new Set(prev)
      next.add(caseId)
      return next
    })
  }, [])

  if (loading) {
    return (
      <div>
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="text-[11px] font-black uppercase tracking-[0.1em] text-[#b7b6b1]">
            Requiere tu atención
          </h2>
        </div>
        <div className="overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
          {[0, 1].map((i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3.5">
              <div className="size-8 shrink-0 animate-pulse rounded-lg bg-[#E5E5E5]" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-28 animate-pulse rounded bg-[#E5E5E5]" />
                <div className="h-3 w-40 animate-pulse rounded bg-[#E5E5E5]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // Sin snapshot no hay panel: o la feature está apagada, o el endpoint falló.
  // En ambos casos, callar es mejor que mostrar un error que el staff no puede
  // resolver desde acá.
  if (!snapshot) return null

  const cases = snapshot.cases.filter((c) => !resueltos.has(c.id))
  const visible = cases.slice(0, MAX_VISIBLE)
  const restantes = cases.length - visible.length

  return (
    <div>
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="text-[11px] font-black uppercase tracking-[0.1em] text-[#b7b6b1]">
          Requiere tu atención
        </h2>
        {cases.length > 0 && (
          <span className="text-[11px] font-semibold text-[#737373]">
            {cases.length} {cases.length === 1 ? 'atleta' : 'atletas'}
          </span>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
        {cases.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-[#F0F9F4]">
              <MoodCheck className="size-5 text-[#2A6B4A]" stroke={1.5} />
            </div>
            <p className="text-[14px] font-semibold text-[#0A0A0A]">Nada que revisar hoy</p>
            <p className="max-w-[320px] text-[12px] leading-5 text-[#525252]">
              Ningún atleta del plantel disparó señales. Cuando alguno reporte bienestar bajo,
              esfuerzo alto, un cambio de disponibilidad o tenga la ficha por vencer, lo vas a ver acá.
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y divide-[#F5F5F5]">
              {visible.map((item) => (
                <CaseRow
                  key={item.id}
                  item={item}
                  slug={slug}
                  clubId={clubId}
                  token={token}
                  canEditRoster={ctx.canEditRoster}
                  notasEnabled={ctx.notasEnabled}
                  onResolved={resolver}
                />
              ))}
            </div>
            {restantes > 0 && (
              <Link
                href={`/club/${slug}/plantel`}
                className="flex items-center justify-center border-t border-[#F5F5F5] px-4 py-3 text-[12px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#FAFAFA]"
              >
                Ver {restantes} {restantes === 1 ? 'atleta más' : 'atletas más'} en el plantel
              </Link>
            )}
          </>
        )}
      </div>

      {/* Cobertura: el motor solo puede leer lo que el plantel responde. Sin
          esto, "nada que revisar" se lee como "todo bien" cuando en realidad
          puede ser "nadie contestó". */}
      {snapshot.metrics.totalAthletes > 0 && (
        <p className={cn(
          'mt-2 px-1 text-[11px] leading-4',
          snapshot.metrics.pulseCoveragePercent < 40 ? 'text-[#B76A00]' : 'text-[#737373]',
        )}>
          {snapshot.metrics.pulseCoveragePercent < 40 && (
            <AlertTriangle className="mr-1 inline size-3 align-[-1px]" stroke={2} />
          )}
          {snapshot.metrics.athletesWithRecentPulse} de {snapshot.metrics.totalAthletes} respondieron
          el Pulse esta semana.
          {snapshot.metrics.pulseCoveragePercent < 40 && ' Con poca respuesta, las señales muestran menos de lo que pasa.'}
        </p>
      )}
    </div>
  )
}
