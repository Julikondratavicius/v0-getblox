'use client'

/**
 * Blox Brief — Nivel 1 (observa) + Nivel 2 (recomienda).
 *
 * Regla de producto de esta entrega: **una tarjeta por atleta, no una por
 * dato**. Blox agrupa las observaciones, muestra exactamente por qué elevó el
 * caso, y redacta una recomendación prudente. No ejecuta nada.
 *
 * El veredicto útil/ruido es lo que habilita todo lo que viene después: antes
 * de automatizar hay que saber qué señales producen decisiones reales.
 */

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  IconAlertTriangle as AlertTriangle,
  IconChevronDown as ChevronDown,
  IconChevronUp as ChevronUp,
  IconEye as Eye,
  IconMoodCheck as MoodCheck,
  IconRefresh as Refresh,
  IconThumbDown as ThumbDown,
  IconThumbUp as ThumbUp,
} from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { useCoach } from '@/components/blox-admin/coach-context'
import { useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import type {
  AthleteDecisionCase,
  IntelligenceClubOption,
  IntelligencePriority,
  IntelligenceSnapshot,
  IntelligenceVerdict,
} from '@/lib/intelligence/types'

const FONT = { fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' } as const

/**
 * La gravedad nunca se comunica solo con color: cada prioridad lleva ícono,
 * etiqueta escrita y color. Si alguien no distingue el matiz, la etiqueta
 * sigue diciendo lo mismo.
 */
const PRIORITY_META: Record<IntelligencePriority, {
  label: string
  bg: string
  fg: string
  border: string
}> = {
  alta:        { label: 'Alta prioridad', bg: '#FEF2F2', fg: '#9F1239', border: '#FECDD3' },
  media:       { label: 'Para revisar',   bg: '#FFF7ED', fg: '#9A3412', border: '#FED7AA' },
  seguimiento: { label: 'Seguimiento',    bg: '#F0F9F4', fg: '#2A6B4A', border: '#C8ECD8' },
}

const SOURCE_LABEL: Record<string, string> = {
  plantel:        'Plantel',
  pulse:          'Pulse',
  disponibilidad: 'Disponibilidad',
}

function fmtDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
}

function fmtRelative(iso: string): string {
  const then = new Date(iso).getTime()
  if (!Number.isFinite(then)) return ''
  const hours = Math.floor((Date.now() - then) / 3_600_000)
  if (hours < 1) return 'recién'
  if (hours < 24) return `hace ${hours} h`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'ayer'
  if (days < 7) return `hace ${days} días`
  return fmtDate(iso)
}

export function IntelligenceBrief() {
  const supabase = React.useMemo(() => createBrowserSupabase(), [])
  const { setItems } = useBreadcrumb()
  const { is_superadmin } = useCoach()
  const router = useRouter()

  const [clubs, setClubs]         = React.useState<IntelligenceClubOption[]>([])
  const [clubId, setClubId]       = React.useState<string>('')
  const [snapshot, setSnapshot]   = React.useState<IntelligenceSnapshot | null>(null)
  const [loading, setLoading]     = React.useState(true)
  const [error, setError]         = React.useState<string | null>(null)
  const [saving, setSaving]       = React.useState<string | null>(null)

  React.useEffect(() => {
    setItems([{ label: 'Blox Brief' }])
  }, [setItems])

  // El link vive escondido en el sidebar, pero la ruta se puede tipear. Sin
  // esto, cualquier coach logueado veía la pantalla (vacía, porque las APIs
  // devuelven 401) y se enteraba de que la feature existe. Mismo patrón que
  // Partners y Organizaciones.
  React.useEffect(() => {
    if (!is_superadmin) router.replace('/blox/admin/clientes')
  }, [is_superadmin, router])

  const authHeader = React.useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    return token ? { Authorization: `Bearer ${token}` } : null
  }, [supabase])

  // ── Clubes disponibles ────────────────────────────────────────────────────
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

  // ── Snapshot del club elegido ─────────────────────────────────────────────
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

  // ── Veredicto ─────────────────────────────────────────────────────────────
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

  const alta  = snapshot?.cases.filter((c) => c.priority === 'alta') ?? []
  const resto = snapshot?.cases.filter((c) => c.priority !== 'alta') ?? []
  const sinNovedades = snapshot
    ? Math.max(0, snapshot.metrics.totalAthletes - snapshot.metrics.athletesRequiringAttention)
    : 0

  return (
    <div className="w-full p-6" style={FONT}>
      {/* ── Encabezado ──────────────────────────────────────────────────── */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1A1D1B]">Blox Brief</h1>
          <p className="mt-1 text-sm text-[#667069]">
            Qué requiere atención ahora. Blox agrupa las observaciones por atleta y explica por qué las elevó.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {clubs.length > 0 && (
            <select
              value={clubId}
              onChange={(e) => setClubId(e.target.value)}
              aria-label="Club"
              className="h-11 rounded-xl border border-[#E7EAE6] bg-white px-3 text-sm font-medium text-[#1A1D1B]"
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
            className="flex h-11 items-center gap-2 rounded-xl border border-[#E7EAE6] bg-white px-4 text-sm font-semibold text-[#1A1D1B] disabled:opacity-50"
          >
            <Refresh className="size-4" aria-hidden />
            Actualizar
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-[#FECDD3] bg-[#FEF2F2] px-4 py-3 text-sm text-[#9F1239]">
          {error}
        </div>
      )}

      {loading && (
        <p className="py-16 text-center text-sm text-[#8A928C]">Generando el Brief…</p>
      )}

      {!loading && snapshot && (
        <>
          {/* ── Resumen ───────────────────────────────────────────────── */}
          <div className="mb-6 rounded-2xl border border-[#E7EAE6] bg-white p-5">
            <p className="text-lg font-semibold text-[#1A1D1B]">
              {snapshot.metrics.athletesRequiringAttention === 0
                ? 'Ningún atleta requiere atención'
                : `${snapshot.metrics.athletesRequiringAttention} ${snapshot.metrics.athletesRequiringAttention === 1 ? 'atleta requiere' : 'atletas requieren'} atención`}
            </p>
            <p className="mt-1 text-sm text-[#667069]">
              {sinNovedades} sin cambios relevantes · {snapshot.metrics.pulseCoveragePercent}% respondió el Pulse esta semana
            </p>
          </div>

          {alta.length > 0 && (
            <Section title="Alta prioridad">
              {alta.map((item) => (
                <CaseCard key={item.id} item={item} saving={saving === item.id} onVote={vote} />
              ))}
            </Section>
          )}

          {resto.length > 0 && (
            <Section title="Para revisar y seguimiento">
              {resto.map((item) => (
                <CaseCard key={item.id} item={item} saving={saving === item.id} onVote={vote} />
              ))}
            </Section>
          )}

          {snapshot.cases.length === 0 && (
            <div className="rounded-2xl border border-[#E7EAE6] bg-white p-8 text-center">
              <MoodCheck className="mx-auto size-8 text-[#2A6B4A]" aria-hidden />
              <p className="mt-3 font-semibold text-[#1A1D1B]">Sin señales en la ventana analizada</p>
              <p className="mt-1 text-sm text-[#667069]">
                Puede ser buena noticia, o que todavía falten datos de Pulse y disponibilidad.
              </p>
            </div>
          )}

          {/* ── Honestidad sobre el alcance ────────────────────────────── */}
          <div className="mt-8 rounded-2xl border border-[#E7EAE6] bg-[#FAFBF8] p-5">
            <p className="text-sm font-semibold text-[#1A1D1B]">Qué mira Blox y qué no</p>
            <ul className="mt-2 space-y-1">
              {snapshot.limitations.map((line) => (
                <li key={line} className="text-sm leading-relaxed text-[#667069]">· {line}</li>
              ))}
            </ul>
            {snapshot.truncated && (
              <p className="mt-2 text-sm text-[#9A3412]">
                El volumen de respuestas superó el máximo analizado: hay datos fuera de este Brief.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#8A928C]">{title}</h2>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  )
}

function CaseCard({
  item,
  saving,
  onVote,
}: {
  item: AthleteDecisionCase
  saving: boolean
  onVote: (item: AthleteDecisionCase, verdict: IntelligenceVerdict) => void
}) {
  const [open, setOpen] = React.useState(false)
  const meta = PRIORITY_META[item.priority]

  return (
    <article className="rounded-2xl border border-[#E7EAE6] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-[#1A1D1B]">{item.athlete.name}</h3>
          {item.athlete.squadName && (
            <p className="text-sm text-[#8A928C]">{item.athlete.squadName}</p>
          )}
        </div>

        {/* Ícono + texto: la prioridad nunca depende solo del color */}
        <span
          className="flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold"
          style={{ background: meta.bg, color: meta.fg, borderColor: meta.border }}
        >
          {item.priority === 'alta' && <AlertTriangle className="size-3.5" aria-hidden />}
          {meta.label}
        </span>
      </div>

      <p className="mt-3 font-semibold text-[#1A1D1B]">{item.headline}</p>
      <p className="mt-1 text-sm leading-relaxed text-[#667069]">{item.summary}</p>

      {/* ── Por qué se elevó: la evidencia, no un puntaje ─────────────── */}
      <ul className="mt-4 flex flex-col gap-2">
        {item.signals.flatMap((signal) =>
          signal.evidence.map((ev) => (
            <li key={ev.id} className="flex flex-wrap items-baseline gap-x-2 text-sm">
              <span className="font-semibold text-[#1A1D1B]">{ev.label}:</span>
              <span className="text-[#1A1D1B]">{ev.value}</span>
              {ev.detail && <span className="text-[#8A928C]">· {ev.detail}</span>}
              <span className="text-xs text-[#8A928C]">
                {SOURCE_LABEL[ev.source] ?? ev.source} · {fmtRelative(ev.observedAt)}
              </span>
            </li>
          )),
        )}
      </ul>

      {/* ── Recomendación ─────────────────────────────────────────────── */}
      <div className="mt-4 rounded-xl bg-[#FAFBF8] p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-[#8A928C]">Blox sugiere</p>
        <p className="mt-1 text-sm leading-relaxed text-[#1A1D1B]">{item.recommendation}</p>
      </div>

      {/* ── Acciones ──────────────────────────────────────────────────── */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex h-11 items-center gap-2 rounded-xl border border-[#E7EAE6] bg-white px-4 text-sm font-semibold text-[#1A1D1B]"
        >
          <Eye className="size-4" aria-hidden />
          Ver contexto
          {open ? <ChevronUp className="size-4" aria-hidden /> : <ChevronDown className="size-4" aria-hidden />}
        </button>

        <Link
          href={`/blox/admin/brief/${item.athlete.id}`}
          className="flex h-11 items-center gap-2 rounded-xl border border-[#E7EAE6] bg-white px-4 text-sm font-semibold text-[#1A1D1B]"
        >
          Ficha completa
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-[#8A928C]">¿Sirvió?</span>
          <VoteButton
            active={item.verdict === 'util'}
            disabled={saving}
            onClick={() => onVote(item, 'util')}
            icon={<ThumbUp className="size-4" aria-hidden />}
            label="Útil"
            activeBg="#F0F9F4"
            activeFg="#2A6B4A"
            activeBorder="#C8ECD8"
          />
          <VoteButton
            active={item.verdict === 'ruido'}
            disabled={saving}
            onClick={() => onVote(item, 'ruido')}
            icon={<ThumbDown className="size-4" aria-hidden />}
            label="Ruido"
            activeBg="#FEF2F2"
            activeFg="#9F1239"
            activeBorder="#FECDD3"
          />
        </div>
      </div>

      {open && (
        <div className="mt-4 border-t border-[#E7EAE6] pt-4">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#8A928C]">Contexto reciente</p>
          {item.timeline.length === 0 ? (
            <p className="text-sm text-[#8A928C]">Sin registros recientes.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {item.timeline.map((entry) => (
                <li key={entry.id} className="text-sm">
                  <span className="text-xs text-[#8A928C]">{fmtRelative(entry.observedAt)}</span>
                  <span className="ml-2 font-medium text-[#1A1D1B]">{entry.title}</span>
                  {entry.detail && <p className="text-[#667069]">{entry.detail}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </article>
  )
}

function VoteButton({
  active, disabled, onClick, icon, label, activeBg, activeFg, activeBorder,
}: {
  active: boolean
  disabled: boolean
  onClick: () => void
  icon: React.ReactNode
  label: string
  activeBg: string
  activeFg: string
  activeBorder: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className="flex h-11 items-center gap-1.5 rounded-xl border px-3 text-sm font-semibold disabled:opacity-50"
      style={active
        ? { background: activeBg, color: activeFg, borderColor: activeBorder }
        : { background: '#fff', color: '#667069', borderColor: '#E7EAE6' }}
    >
      {icon}
      {label}
    </button>
  )
}
