'use client'

/**
 * Blox Brief — qué necesita tu atención hoy.
 *
 * Regla de producto: **una tarjeta por atleta, no una por dato**. Blox agrupa
 * las observaciones, muestra la secuencia que lo llevó a elevar el caso, y
 * sugiere. No ejecuta nada.
 *
 * Sobre la forma: esta pantalla se rediseñó porque las tarjetas grandes dejaban
 * entrar una y media en pantalla. Para decidir a quién mirar primero hay que
 * poder VER a todos primero. De ahí la lista densa y la línea de tiempo dentro
 * de cada caso, en `components/shared/attention-case-row.tsx`.
 *
 * Sobre el tono: Blox acompaña, no manda. El coach decide. Por eso el veredicto
 * pregunta "¿te sirvió?" y no "¿esto era señal o ruido?".
 */

import * as React from 'react'
import { useRouter } from 'next/navigation'
import {
  IconMoodCheck as MoodCheck,
  IconRefresh as Refresh,
} from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { useCoach } from '@/components/blox-admin/coach-context'
import { useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import { AttentionCaseRow } from '@/components/shared/attention-case-row'
import { AttentionCaseGroupBlock } from '@/components/shared/attention-case-group'
import { AttentionTrendStrip } from '@/components/shared/attention-trend-strip'
import {
  defaultOpenThemes,
  groupCases,
  type AttentionTheme,
} from '@/lib/intelligence/grouping'
import { VERDICT_META } from '@/lib/intelligence/presentation'
import type {
  AthleteDecisionCase,
  IntelligenceClubOption,
  IntelligenceSnapshot,
  IntelligenceVerdict,
} from '@/lib/intelligence/types'
import { cn } from '@/lib/utils'

const FONT = { fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' } as const

export function IntelligenceBrief() {
  const supabase = React.useMemo(() => createBrowserSupabase(), [])
  const { setItems } = useBreadcrumb()
  const { is_superadmin } = useCoach()
  const router = useRouter()

  const [clubs, setClubs]       = React.useState<IntelligenceClubOption[]>([])
  const [clubId, setClubId]     = React.useState<string>('')
  const [snapshot, setSnapshot] = React.useState<IntelligenceSnapshot | null>(null)
  const [loading, setLoading]   = React.useState(true)
  const [error, setError]       = React.useState<string | null>(null)
  const [saving, setSaving]     = React.useState<string | null>(null)

  React.useEffect(() => {
    setItems([{ label: 'Blox Brief' }])
  }, [setItems])

  // El link vive escondido en el sidebar, pero la ruta se puede tipear. Sin
  // esto, cualquier coach logueado veía la pantalla (vacía, porque las APIs
  // devuelven 401) y se enteraba de que la feature existe.
  React.useEffect(() => {
    if (!is_superadmin) router.replace('/blox/admin/clientes')
  }, [is_superadmin, router])

  const authHeader = React.useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    return token ? { Authorization: `Bearer ${token}` } : null
  }, [supabase])

  // ── Clubes disponibles ──────────────────────────────────────────────────
  React.useEffect(() => {
    if (!is_superadmin) return
    let cancelled = false

    void (async () => {
      const headers = await authHeader()
      if (!headers) { setLoading(false); setError('Sesión vencida. Volvé a entrar.'); return }

      const res  = await fetch('/api/blox-admin/clubs', { headers })
      const json = await res.json().catch(() => ({}))
      if (cancelled) return

      if (!res.ok) { setLoading(false); setError(json.error ?? 'No pudimos cargar los clubes.'); return }

      const list = (json.clubs ?? []) as IntelligenceClubOption[]
      setClubs(list)
      setClubId((current) => current || list[0]?.id || '')
      if (list.length === 0) setLoading(false)
    })()

    return () => { cancelled = true }
  }, [authHeader, is_superadmin])

  // ── Snapshot del club elegido ───────────────────────────────────────────
  const load = React.useCallback(async (id: string) => {
    if (!id || !is_superadmin) return
    setLoading(true)
    setError(null)

    const headers = await authHeader()
    if (!headers) { setLoading(false); setError('Sesión vencida. Volvé a entrar.'); return }

    const res  = await fetch(`/api/blox-admin/intelligence?club_id=${encodeURIComponent(id)}`, { headers })
    const json = await res.json().catch(() => ({}))

    if (!res.ok) {
      setSnapshot(null)
      setError(json.error ?? 'No pudimos generar el Brief.')
    } else {
      setSnapshot(json.snapshot as IntelligenceSnapshot)
    }
    setLoading(false)
  }, [authHeader, is_superadmin])

  React.useEffect(() => { void load(clubId) }, [clubId, load])

  // ── Escalón intermedio: grupos por motivo ───────────────────────────────
  const grupos = React.useMemo(
    () => groupCases(snapshot?.cases ?? []),
    [snapshot],
  )

  // `null` = todavía no tocó nada, así que mandan los defaults (abrir lo
  // urgente). Una vez que abre o cierra algo, manda su elección: cambiar de
  // club no tiene por qué pisarle lo que estaba mirando.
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

  // ── Veredicto ───────────────────────────────────────────────────────────
  async function vote(item: AthleteDecisionCase, verdict: IntelligenceVerdict) {
    if (!snapshot) return
    const next = item.verdict === verdict ? null : verdict

    // Optimista: el veredicto es reversible y barato, no vale bloquear la UI.
    setSnapshot((prev) => prev && {
      ...prev,
      cases: prev.cases.map((c) => (c.id === item.id ? { ...c, verdict: next } : c)),
    })

    if (next === null) return   // des-marcar es solo visual por ahora
    setSaving(item.id)

    try {
      const headers = await authHeader()
      if (!headers) throw new Error('Sesión vencida')

      const res = await fetch('/api/blox-admin/intelligence/feedback', {
        method:  'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          club_id:   snapshot.club.id,
          player_id: item.athlete.id,
          verdict:   next,
          signature: item.signature,
          rule_ids:  item.signals.map((s) => s.rule.id),
          priority:  item.priority,
          headline:  item.headline,
        }),
      })

      if (!res.ok) {
        const json = await res.json().catch(() => ({}))
        throw new Error(json.error ?? 'No se pudo guardar')
      }
    } catch (err) {
      // Revertir: mostrar un veredicto que no se guardó sería peor que no tenerlo.
      setSnapshot((prev) => prev && {
        ...prev,
        cases: prev.cases.map((c) => (c.id === item.id ? { ...c, verdict: item.verdict } : c)),
      })
      setError(err instanceof Error ? err.message : 'No pudimos guardar tu respuesta.')
    } finally {
      setSaving(null)
    }
  }

  if (!is_superadmin) return null

  const cases = snapshot?.cases ?? []
  const sinNovedades = snapshot
    ? Math.max(0, snapshot.metrics.totalAthletes - snapshot.metrics.athletesRequiringAttention)
    : 0

  return (
    <div className="w-full p-6" style={FONT}>
      {/* ── Encabezado ─────────────────────────────────────────────────── */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {/* La frase hace el trabajo del dashboard. Se lee de un saque y ya
              decís si tenés que hacer algo o no. */}
          <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#0A0A0A]">
            {!snapshot
              ? 'Blox Brief'
              : cases.length === 0
                ? 'Hoy no hay nada urgente'
                : `${cases.length} ${cases.length === 1 ? 'atleta necesita' : 'atletas necesitan'} que los mires`}
          </h1>
          {snapshot && (
            <p className="mt-1 text-[14px] text-[#525252]">
              {sinNovedades > 0 && `${sinNovedades} sin novedades · `}
              {snapshot.metrics.athletesWithRecentPulse} de {snapshot.metrics.totalAthletes} respondieron
              el Pulse esta semana
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {clubs.length > 0 && (
            <select
              value={clubId}
              onChange={(e) => setClubId(e.target.value)}
              aria-label="Club"
              className="h-10 rounded-xl border border-[#E5E5E5] bg-white px-3 text-[13px] font-medium text-[#0A0A0A]"
            >
              {clubs.map((club) => (
                <option key={club.id} value={club.id}>{club.name}</option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => void load(clubId)}
            disabled={loading || !clubId}
            aria-label="Actualizar"
            className="flex size-10 items-center justify-center rounded-xl border border-[#E5E5E5] bg-white text-[#525252] transition-colors hover:bg-[#FAFAFA] hover:text-[#0A0A0A] disabled:opacity-40"
          >
            <Refresh className={cn('size-4', loading && 'animate-spin')} aria-hidden />
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-[#FECDD3] bg-[#FEF2F2] px-4 py-3 text-[13px] text-[#9F1239]">
          {error}
        </div>
      )}

      {loading && (
        <div className="divide-y divide-[#F5F5F5] overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3 py-3 pl-5 pr-4">
              <div className="flex-1 space-y-2">
                <div className="h-3 w-32 animate-pulse rounded bg-[#E5E5E5]" />
                <div className="h-3 w-56 animate-pulse rounded bg-[#F5F5F5]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* La franja va ANTES de la lista: primero cómo viene el conjunto,
          después a quién mirar. Sin el contexto, tres casos no se sabe si son
          un mal día o el final de una escalada. */}
      {!loading && snapshot && <AttentionTrendStrip topics={snapshot.trends} />}

      {!loading && snapshot && cases.length > 0 && (
        /* Grilla y no columna: con cuatro o cinco motivos, una sola columna
           obliga a scrollear para saber qué grupos existen. Lado a lado se ven
           todos y se elige dónde entrar. `items-start` para que una tarjeta
           abierta no estire a su vecina. */
        <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-2">
          {grupos.map((group) => (
            <AttentionCaseGroupBlock
              key={group.theme}
              group={group}
              open={abiertos.has(group.theme)}
              onToggle={() => toggleGrupo(group.theme)}
              renderCase={(item) => (
                <AttentionCaseRow
                  item={item}
                  actions={
                    <VerdictBar
                      item={item}
                      saving={saving === item.id}
                      onVote={vote}
                    />
                  }
                />
              )}
            />
          ))}
        </div>
      )}

      {!loading && snapshot && cases.length === 0 && (
        <div className="rounded-2xl border border-[#E5E5E5] bg-white px-6 py-12 text-center">
          <MoodCheck className="mx-auto size-8 text-[#2A6B4A]" aria-hidden />
          <p className="mt-3 text-[15px] font-semibold text-[#0A0A0A]">
            Ningún atleta disparó señales
          </p>
          <p className="mx-auto mt-1 max-w-[380px] text-[13px] leading-5 text-[#525252]">
            Puede ser buena noticia, o que todavía falten respuestas de Pulse y disponibilidad
            para tener con qué compararlo.
          </p>
        </div>
      )}

      {/* ── Qué mira Blox y qué no ──────────────────────────────────────── */}
      {/* Colapsado: es honestidad necesaria, pero no es lo que venís a leer. */}
      {!loading && snapshot && (
        <details className="mt-5 rounded-2xl border border-[#E5E5E5] bg-white px-4 py-3">
          <summary className="cursor-pointer list-none text-[13px] font-semibold text-[#525252] hover:text-[#0A0A0A]">
            Qué mira Blox y qué no
          </summary>
          <ul className="mt-2 space-y-1.5 border-t border-[#F5F5F5] pt-3">
            {snapshot.limitations.map((line) => (
              <li key={line} className="text-[12px] leading-5 text-[#525252]">· {line}</li>
            ))}
          </ul>
          {snapshot.truncated && (
            <p className="mt-2 text-[12px] text-[#9A3412]">
              El volumen de respuestas superó el máximo analizado: hay datos fuera de este Brief.
            </p>
          )}
        </details>
      )}
    </div>
  )
}

/**
 * ¿Te sirvió que te avisara?
 *
 * Antes decía "Útil / Ruido". "Ruido" es vocabulario de quien construye el
 * motor: al coach no le preguntás por la relación señal-ruido, le preguntás si
 * le sirvió. Y la pregunta va abajo de la evidencia, no arriba: recién después
 * de ver por qué Blox lo elevó puede opinar si estuvo bien.
 */
function VerdictBar({
  item,
  saving,
  onVote,
}: {
  item: AthleteDecisionCase
  saving: boolean
  onVote: (item: AthleteDecisionCase, verdict: IntelligenceVerdict) => void
}) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <span className="text-[12px] text-[#737373]">¿Te sirvió que te avisara?</span>

      {(['util', 'ruido'] as const).map((v) => {
        const active = item.verdict === v
        return (
          <button
            key={v}
            type="button"
            disabled={saving}
            onClick={() => onVote(item, v)}
            aria-pressed={active}
            title={VERDICT_META[v].hint}
            className={cn(
              'inline-flex h-7 cursor-pointer items-center rounded-lg border px-2.5 text-[12px] font-semibold transition-colors disabled:opacity-40',
              // El activo va con el botón canónico del admin (verde Blox). El
              // negro puro es color de TEXTO, no de marca: como fondo de botón
              // hace que la pantalla deje de parecer Blox.
              active
                ? 'border-[var(--admin-btn)] bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                : 'border-[#E5E5E5] bg-white text-[#525252] hover:border-[#D4D4D4] hover:text-[#0A0A0A]',
            )}
          >
            {VERDICT_META[v].label}
          </button>
        )
      })}

      {item.verdictStale && (
        // El veredicto se recuperó por firma vieja: el caso cambió desde que
        // opinó. Decirlo es más honesto que darlo por válido en silencio.
        <span className="text-[11px] text-[#9A3412]">
          El caso cambió desde que respondiste
        </span>
      )}
    </div>
  )
}
