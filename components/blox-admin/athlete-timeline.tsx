'use client'

/**
 * Athlete Timeline — todo el contexto de una persona, en tres lentes.
 *
 *   Resumen     → cómo está hoy
 *   Decisiones  → qué se hizo con lo que Blox observó
 *   Todo        → el historial completo, comprimido para que se pueda leer
 *
 * La lente "Decisiones" es la que no existe en el mercado: el resto de las
 * herramientas muestra actividad, no la cadena que va de la observación a lo
 * que alguien decidió hacer.
 */

import * as React from 'react'
import { useRouter } from 'next/navigation'
import {
  IconActivity as Activity,
  IconAlertTriangle as AlertTriangle,
  IconCalendarEvent as CalendarEvent,
  IconChevronDown as ChevronDown,
  IconChevronUp as ChevronUp,
} from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { useCoach } from '@/components/blox-admin/coach-context'
import { useBreadcrumb } from '@/components/blox-admin/blox-admin-breadcrumb-context'
import {
  groupTimeline,
  type AthleteTimelinePayload,
  type TimelineEntry,
  type TimelineTone,
} from '@/lib/intelligence/athlete-timeline'

const FONT = { fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' } as const

const TONE: Record<TimelineTone, { dot: string; label: string }> = {
  alerta:   { dot: '#9F1239', label: 'Alerta' },
  atencion: { dot: '#9A3412', label: 'Atención' },
  neutral:  { dot: '#8A928C', label: '' },
  positivo: { dot: '#2A6B4A', label: '' },
}

const KIND_LABEL: Record<string, string> = {
  pulse:          'Pulse',
  disponibilidad: 'Disponibilidad',
  convocatoria:   'Convocatoria',
  sesion:         'Entrenamiento',
  veredicto:      'Veredicto',
}

type Lens = 'resumen' | 'decisiones' | 'todo'

function fmtDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('es-AR', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
    timeZone: 'America/Argentina/Buenos_Aires',
  })
}

export function AthleteTimeline({ playerId }: { playerId: string }) {
  const supabase = React.useMemo(() => createBrowserSupabase(), [])
  const { is_superadmin } = useCoach()
  const { setItems } = useBreadcrumb()
  const router = useRouter()

  const [payload, setPayload] = React.useState<AthleteTimelinePayload | null>(null)
  const [extra, setExtra]     = React.useState<TimelineEntry[]>([])
  const [cursor, setCursor]   = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [more, setMore]       = React.useState(false)
  const [error, setError]     = React.useState<string | null>(null)
  const [lens, setLens]       = React.useState<Lens>('resumen')

  React.useEffect(() => {
    if (!is_superadmin) router.replace('/blox/admin/clientes')
  }, [is_superadmin, router])

  const authHeader = React.useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    return token ? { Authorization: `Bearer ${token}` } : null
  }, [supabase])

  const fetchPage = React.useCallback(async (cur: string | null) => {
    const headers = await authHeader()
    if (!headers) throw new Error('Sesión vencida. Volvé a entrar.')

    const url = `/api/blox-admin/intelligence/athlete?player_id=${encodeURIComponent(playerId)}${cur ? `&cursor=${encodeURIComponent(cur)}` : ''}`
    const res  = await fetch(url, { headers })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(json.error ?? 'No pudimos cargar la ficha.')
    return json.payload as AthleteTimelinePayload
  }, [authHeader, playerId])

  React.useEffect(() => {
    if (!is_superadmin) return
    let cancelled = false

    void (async () => {
      try {
        const data = await fetchPage(null)
        if (cancelled) return
        setPayload(data)
        setCursor(data.nextCursor)
        setItems([{ label: 'Blox Brief', href: '/blox/admin/brief' }, { label: data.athlete.name }])
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Error inesperado.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => { cancelled = true }
  }, [fetchPage, is_superadmin, setItems])

  async function loadMore() {
    if (!cursor || more) return
    setMore(true)
    try {
      const data = await fetchPage(cursor)
      setExtra((prev) => [...prev, ...data.entries])
      setCursor(data.nextCursor)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos cargar más registros.')
    } finally {
      setMore(false)
    }
  }

  if (!is_superadmin) return null

  const allEntries = payload ? [...payload.entries, ...extra] : []
  const groups = groupTimeline(allEntries)

  return (
    <div className="w-full p-6" style={FONT}>
      {loading && <p className="py-16 text-center text-sm text-[#8A928C]">Cargando la ficha…</p>}

      {error && (
        <div role="alert" className="mb-4 rounded-xl border border-[#FECDD3] bg-[#FEF2F2] px-4 py-3 text-sm text-[#9F1239]">
          {error}
        </div>
      )}

      {payload && (
        <>
          <div className="mb-5">
            <h1 className="text-2xl font-bold text-[#1A1D1B]">{payload.athlete.name}</h1>
            <p className="mt-1 text-sm text-[#667069]">
              {[payload.athlete.squadName, payload.summary.statusLabel].filter(Boolean).join(' · ')}
            </p>
          </div>

          {/* ── Lentes ────────────────────────────────────────────────── */}
          <div role="tablist" aria-label="Vistas de la ficha" className="mb-5 flex gap-1 rounded-xl bg-[#F2F4F1] p-1">
            {([
              ['resumen',    'Resumen'],
              ['decisiones', 'Decisiones'],
              ['todo',       'Todo'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                role="tab"
                aria-selected={lens === key}
                onClick={() => setLens(key)}
                className={`h-11 flex-1 rounded-lg text-sm font-semibold transition-colors ${
                  lens === key ? 'bg-white text-[#1A1D1B]' : 'text-[#667069]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {lens === 'resumen' && <Resumen payload={payload} />}

          {lens === 'decisiones' && (
            payload.decisions.length === 0 ? (
              <Empty
                title="Todavía no hay decisiones registradas"
                body="Acá van a aparecer las señales que Blox elevó y qué hizo el staff con cada una. Se llena a medida que se marcan casos en el Brief."
              />
            ) : (
              <ol className="flex flex-col gap-3">
                {payload.decisions.map((d) => (
                  <li key={d.id} className="rounded-2xl border border-[#E7EAE6] bg-white p-4">
                    <p className="text-xs text-[#8A928C]">{fmtDateTime(d.at)}</p>
                    <p className="mt-1 font-semibold text-[#1A1D1B]">{d.signal}</p>
                    {d.decision && (
                      <p className="mt-1 text-sm text-[#667069]">
                        <span className="font-medium text-[#1A1D1B]">→ </span>{d.decision}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )
          )}

          {lens === 'todo' && (
            groups.length === 0 ? (
              <Empty
                title="Sin registros"
                body="Cuando el atleta responda un Pulse, declare disponibilidad o cierre una sesión, va a aparecer acá."
              />
            ) : (
              <>
                <div className="flex flex-col gap-4">
                  {groups.map((group) => (
                    <TimelineGroupBlock key={group.id} group={group} />
                  ))}
                </div>

                {cursor && (
                  <button
                    type="button"
                    onClick={() => void loadMore()}
                    disabled={more}
                    className="mt-5 h-11 w-full rounded-xl border border-[#E7EAE6] bg-white text-sm font-semibold text-[#1A1D1B] disabled:opacity-50"
                  >
                    {more ? 'Cargando…' : 'Cargar anteriores'}
                  </button>
                )}
              </>
            )
          )}
        </>
      )}
    </div>
  )
}

function Resumen({ payload }: { payload: AthleteTimelinePayload }) {
  const { summary } = payload

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Card title="Estado">
        <p className="text-lg font-bold text-[#1A1D1B]">{summary.statusLabel}</p>
        {summary.openSignals > 0 && (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-[#9A3412]">
            <AlertTriangle className="size-4" aria-hidden />
            {summary.openSignals} {summary.openSignals === 1 ? 'registro' : 'registros'} para mirar
          </p>
        )}
      </Card>

      <Card title="Último Pulse">
        {summary.lastPulse ? (
          <>
            <p className="text-lg font-bold text-[#1A1D1B]">
              {[
                summary.lastPulse.rpe != null ? `RPE ${summary.lastPulse.rpe}/10` : null,
                summary.lastPulse.feeling != null ? `sensación ${summary.lastPulse.feeling}/5` : null,
              ].filter(Boolean).join(' · ') || 'Respondido'}
            </p>
            <p className="mt-1 text-sm text-[#667069]">
              {summary.lastPulse.eventTitle} · {fmtDateTime(summary.lastPulse.at)}
            </p>
          </>
        ) : (
          <p className="text-sm text-[#8A928C]">Todavía no respondió ninguno.</p>
        )}
      </Card>

      {/* Número simple, no un gráfico: es lo que se pidió para acompañar la
          tendencia de RPE, sin comparaciones contra baseline. */}
      <Card title="Últimos 7 días">
        <p className="text-lg font-bold text-[#1A1D1B]">
          {summary.week.sessions} {summary.week.sessions === 1 ? 'registro' : 'registros'}
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-[#667069]">
          <Activity className="size-4" aria-hidden />
          {summary.week.avgRpe != null ? `RPE promedio ${String(summary.week.avgRpe).replace('.', ',')}` : 'Sin RPE cargado'}
          {summary.week.units != null && ` · ${summary.week.units} UA`}
        </p>
      </Card>

      <Card title="Próximo evento">
        {summary.nextEvent ? (
          <>
            <p className="text-lg font-bold text-[#1A1D1B]">{summary.nextEvent.title}</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-[#667069]">
              <CalendarEvent className="size-4" aria-hidden />
              {fmtDateTime(summary.nextEvent.startsAt)}
            </p>
          </>
        ) : (
          <p className="text-sm text-[#8A928C]">Sin eventos próximos en su categoría.</p>
        )}
      </Card>
    </div>
  )
}

function TimelineGroupBlock({ group }: { group: ReturnType<typeof groupTimeline>[number] }) {
  const [open, setOpen] = React.useState(group.defaultOpen)

  return (
    <section className="rounded-2xl border border-[#E7EAE6] bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#1A1D1B]">{group.label}</p>
          <p className="truncate text-sm text-[#667069]">{group.summary}</p>
        </div>
        {open
          ? <ChevronUp className="size-5 shrink-0 text-[#8A928C]" aria-hidden />
          : <ChevronDown className="size-5 shrink-0 text-[#8A928C]" aria-hidden />}
      </button>

      {open && (
        <ul className="border-t border-[#E7EAE6] px-4 py-3">
          {group.entries.map((entry) => (
            <li key={entry.id} className="flex gap-3 py-2">
              <span
                className="mt-1.5 size-2 shrink-0 rounded-full"
                style={{ background: TONE[entry.tone].dot }}
                aria-hidden
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-[#8A928C]">
                  {KIND_LABEL[entry.kind] ?? entry.kind} · {fmtDateTime(entry.observedAt)}
                  {TONE[entry.tone].label && ` · ${TONE[entry.tone].label}`}
                </p>
                <p className="font-medium text-[#1A1D1B]">{entry.title}</p>
                {entry.detail && <p className="text-sm text-[#667069]">{entry.detail}</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-[#E7EAE6] bg-white p-5">
      <p className="text-xs font-bold uppercase tracking-wider text-[#8A928C]">{title}</p>
      <div className="mt-2">{children}</div>
    </div>
  )
}

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-[#E7EAE6] bg-white p-8 text-center">
      <p className="font-semibold text-[#1A1D1B]">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[#667069]">{body}</p>
    </div>
  )
}
