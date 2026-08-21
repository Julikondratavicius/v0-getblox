/**
 * HQ — Piezas de interfaz compartidas.
 *
 * Todo server component salvo lo que necesita interacción: el dashboard se
 * renderiza entero en el servidor y llega como HTML.
 */

import type { AccountRow, AthleteRow, CohortRow, FunnelStep, Kpi } from '@/lib/hq/metrics'

// ── Formato ─────────────────────────────────────────────────────────────────

export function fmtNum(n: number): string {
  return new Intl.NumberFormat('es-AR').format(n)
}

/** "hace 3 d" / "hace 2 h" / "—". Es lo que se quiere leer en una tabla. */
export function hace(iso: string | null): string {
  if (!iso) return '—'
  const ms = Date.now() - new Date(iso).getTime()
  if (Number.isNaN(ms)) return '—'
  const min = Math.floor(ms / 60_000)
  if (min < 1) return 'recién'
  if (min < 60) return `hace ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `hace ${h} h`
  const d = Math.floor(h / 24)
  if (d < 30) return `hace ${d} d`
  const m = Math.floor(d / 30)
  return `hace ${m} ${m === 1 ? 'mes' : 'meses'}`
}

export function fmtDate(iso: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit' })
}

// ── Bloques ─────────────────────────────────────────────────────────────────

export function Section({ children }: { children: React.ReactNode }) {
  return <h2 className="hq-section">{children}</h2>
}

export function PageHeader({
  title,
  sub,
  fetchedAt,
  refreshHref,
}: {
  title: string
  sub: string
  fetchedAt: string
  refreshHref: string
}) {
  return (
    <header className="hq-head">
      <div>
        <h1 className="hq-title">{title}</h1>
        <p className="hq-sub">{sub}</p>
      </div>
      <div className="hq-controls">
        <span className="hq-chip">Datos {hace(fetchedAt)}</span>
        <a className="hq-toggle" href={refreshHref}>
          Actualizar
        </a>
      </div>
    </header>
  )
}

export function KpiCard({ kpi }: { kpi: Kpi }) {
  const delta =
    kpi.previous === null || kpi.previous === 0
      ? null
      : Math.round(((kpi.value - kpi.previous) / kpi.previous) * 100)
  const dir = delta === null ? 'flat' : delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat'

  return (
    <article className="hq-card">
      <span className="hq-kpi-label">{kpi.label}</span>
      <div className="hq-kpi-row">
        <span className="hq-kpi-value">
          {fmtNum(kpi.value)}
          {kpi.unit ? <small>{kpi.unit}</small> : null}
        </span>
        {delta !== null && (
          <span className="hq-delta" data-dir={dir}>
            {delta > 0 ? '+' : ''}
            {delta}% vs. semana previa
          </span>
        )}
        {kpi.previous !== null && kpi.previous === 0 && kpi.value > 0 && (
          <span className="hq-delta" data-dir="up">
            desde 0
          </span>
        )}
      </div>
      <details className="hq-why">
        <summary>Por qué importa</summary>
        <p>{kpi.why}</p>
      </details>
    </article>
  )
}

export function Funnel({ steps }: { steps: FunnelStep[] }) {
  const top = steps[0]?.count ?? 0
  return (
    <div className="hq-funnel">
      {steps.map((step, i) => {
        const prev = i === 0 ? step.count : (steps[i - 1]?.count ?? 0)
        const pctOfTop = top > 0 ? Math.round((step.count / top) * 100) : 0
        const pctOfPrev = prev > 0 ? Math.round((step.count / prev) * 100) : 0
        return (
          <div className="hq-step" key={step.label}>
            <div className="hq-step-bar">
              <div className="hq-step-fill" style={{ width: `${Math.max(pctOfTop, 2)}%` }} />
              <div className="hq-step-text">
                <span>
                  <b>{step.label}</b> <em>· {step.hint}</em>
                </span>
                <span className="hq-step-side">
                  {fmtNum(step.count)} · {pctOfTop}%
                </span>
              </div>
            </div>
            <div className="hq-step-side">
              {i === 0 ? '—' : `${pctOfPrev}% del paso previo`}
              <br />
              <span className="hq-faint">
                {step.medianDays === null ? 'sin dato' : i === 0 ? 'día 0' : `mediana ${step.medianDays} d`}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function CohortTable({ rows, span = 8 }: { rows: CohortRow[]; span?: number }) {
  if (rows.length === 0) return <p className="hq-empty">Todavía no hay cohortes en la ventana analizada.</p>

  const shade = (v: number | null): React.CSSProperties => {
    if (v === null) return { background: 'transparent', color: 'var(--hq-line)' }
    const alpha = 0.06 + (v / 100) * 0.42
    return { background: `rgba(91, 140, 255, ${alpha})` }
  }

  return (
    <div className="hq-table-wrap">
      <table className="hq-table">
        <thead>
          <tr>
            <th>Cohorte</th>
            <th className="hq-num">Tamaño</th>
            {Array.from({ length: span }, (_, i) => (
              <th key={i} className="hq-num">
                S{i}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.cohort}>
              <td className="hq-muted">semana del {row.label}</td>
              <td className="hq-num">{row.size}</td>
              {row.retention.map((v, i) => (
                <td key={i} style={{ padding: '4px 6px' }}>
                  <div className="hq-cell" style={shade(v)}>
                    {v === null ? '' : `${v}%`}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function EstadoChip({ estado }: { estado: AccountRow['estado'] | AthleteRow['estado'] }) {
  const tone =
    estado === 'activa' || estado === 'activo'
      ? 'good'
      : estado === 'en riesgo' || estado === 'dormido'
        ? 'warn'
        : estado === 'dormida' || estado === 'nunca activó'
          ? 'bad'
          : 'neutral'
  return (
    <span className="hq-chip" data-tone={tone}>
      {estado}
    </span>
  )
}

export function Warnings({ items }: { items: string[] }) {
  if (items.length === 0) return null
  return (
    <div className="hq-warning">
      <strong>Estas fuentes no respondieron.</strong> El resto de las métricas se calculó igual, pero las que
      dependen de estas tablas están incompletas.
      <ul>
        {items.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
    </div>
  )
}
