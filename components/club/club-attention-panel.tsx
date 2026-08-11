'use client'

/**
 * Requiere tu atención — los casos del club, agrupados por motivo.
 *
 * Reemplaza al bloque que miraba solo fichas federativas y bajas. La diferencia
 * que importa no es que mire más cosas: es que las mira JUNTAS. Antes, un
 * atleta con la ficha por vencer y bienestar bajo aparecía en dos lugares
 * distintos sin que nada dijera cuál mirar primero.
 *
 * Usa exactamente los mismos componentes que el Brief — grupo, fila y relato —
 * porque son la misma pantalla vista desde dos lados. Lo único propio del club
 * son las acciones, que entran por slot.
 *
 * El snapshot llega por props: el dashboard lo pide una sola vez y lo comparte
 * con la franja de tendencia, que va full-width más arriba.
 */

import * as React from 'react'
import Link from 'next/link'
import { IconMoodCheck as MoodCheck } from '@tabler/icons-react'
import type { AthleteDecisionCase, IntelligenceSnapshot } from '@/lib/intelligence/types'
import { AttentionCaseRow } from '@/components/shared/attention-case-row'
import { AttentionCaseGroupBlock } from '@/components/shared/attention-case-group'
import { defaultOpenThemes, groupCases, type AttentionTheme } from '@/lib/intelligence/grouping'
import { ClubAttentionCaseActions } from '@/components/club/club-attention-case-actions'
import type { AttentionContext } from '@/hooks/useClubIntelligence'

export function ClubAttentionPanel({
  snapshot,
  ctx,
  loading,
  clubId,
  slug,
  token,
}: {
  snapshot: IntelligenceSnapshot | null
  ctx: AttentionContext
  loading: boolean
  clubId: string
  slug: string
  token: string
}) {
  // Casos ya resueltos en esta sesión. Se sacan de la lista sin recargar todo:
  // el motor los recalcula igual en el próximo refresh.
  const [resueltos, setResueltos] = React.useState<Set<string>>(new Set())

  const resolver = React.useCallback((caseId: string) => {
    setResueltos((prev) => new Set(prev).add(caseId))
  }, [])

  const cases = React.useMemo(
    () => (snapshot?.cases ?? []).filter((c) => !resueltos.has(c.id)),
    [snapshot, resueltos],
  )

  const grupos = React.useMemo(() => groupCases(cases), [cases])

  const [abiertosManual, setAbiertosManual] =
    React.useState<Set<AttentionTheme> | null>(null)
  const abiertos = abiertosManual ?? defaultOpenThemes(grupos)

  const toggleGrupo = React.useCallback((theme: AttentionTheme) => {
    setAbiertosManual((prev) => {
      const base = new Set(prev ?? defaultOpenThemes(grupos))
      if (base.has(theme)) base.delete(theme)
      else base.add(theme)
      return base
    })
  }, [grupos])

  const renderCase = React.useCallback((item: AthleteDecisionCase) => (
    <AttentionCaseRow
      item={item}
      actions={
        <ClubAttentionCaseActions
          case_={item}
          clubId={clubId}
          slug={slug}
          token={token}
          canEditRoster={ctx.canEditRoster}
          notasEnabled={ctx.notasEnabled}
          onResolved={() => resolver(item.id)}
        />
      }
      footer={
        <Link
          href={`/club/${slug}/plantel`}
          className="mt-3 inline-flex text-[12px] font-semibold text-[#2a6b4a] hover:underline"
        >
          Ver en el plantel →
        </Link>
      }
    />
  ), [clubId, slug, token, ctx.canEditRoster, ctx.notasEnabled, resolver])

  if (loading) {
    return (
      <div>
        <Header />
        <div className="overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
          {[0, 1].map((i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3.5">
              <div className="flex-1 space-y-2">
                <div className="h-3 w-28 animate-pulse rounded bg-[#E5E5E5]" />
                <div className="h-3 w-44 animate-pulse rounded bg-[#F5F5F5]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // Sin snapshot no hay panel: o la feature está apagada, o el endpoint falló.
  // Callar es mejor que mostrar un error que el staff no puede resolver acá.
  if (!snapshot) return null

  return (
    <div>
      <Header count={cases.length} />

      {cases.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-[#E5E5E5] bg-white px-5 py-10 text-center">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-[#F0F9F4]">
            <MoodCheck className="size-5 text-[#2A6B4A]" stroke={1.5} />
          </div>
          <p className="text-[14px] font-semibold text-[#0A0A0A]">Nada que revisar hoy</p>
          <p className="max-w-[340px] text-[12px] leading-5 text-[#525252]">
            Ningún atleta del plantel disparó señales. Cuando alguno reporte bienestar bajo,
            esfuerzo alto, un cambio de disponibilidad o tenga la ficha por vencer, lo vas a ver acá.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-3 2xl:grid-cols-2">
          {grupos.map((group) => (
            <AttentionCaseGroupBlock
              key={group.theme}
              group={group}
              open={abiertos.has(group.theme)}
              onToggle={() => toggleGrupo(group.theme)}
              renderCase={renderCase}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function Header({ count }: { count?: number }) {
  return (
    <div className="mb-3 flex items-center justify-between px-1">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#A3A3A3]">
        Requiere tu atención
      </h2>
      {count != null && count > 0 && (
        <span className="text-[11px] font-semibold text-[#737373]">
          {count} {count === 1 ? 'atleta' : 'atletas'}
        </span>
      )}
    </div>
  )
}
