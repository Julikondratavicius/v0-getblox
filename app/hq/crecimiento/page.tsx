import Link from 'next/link'
import { HqChart } from '@/components/hq/chart'
import { HqCopy } from '@/components/hq/copy'
import { EstadoChip, PageHeader, Section, Warnings, fmtDate, fmtNum, hace } from '@/components/hq/ui'
import { getMetrics, hqQuery, parseParams, refreshHref } from '@/lib/hq/load'

export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function CrecimientoPage({ searchParams }: Props) {
  const params = parseParams(await searchParams)
  const m = await getMetrics(params)
  const q = hqQuery(params)
  const adq = m.adquisicion

  const nuevas = [...m.accounts]
    .filter((a) => a.createdAt)
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
    .slice(0, 25)

  return (
    <>
      <PageHeader
        title="Crecimiento"
        sub="De dónde viene la gente nueva y a qué ritmo entra. Sin monetizar todavía, esta es la sección que se muestra afuera."
        fetchedAt={m.fetchedAt}
        refreshHref={refreshHref('/hq/crecimiento', params)}
      />
      <Warnings items={m.warnings} />

      <Section>Altas por semana</Section>
      <div className="hq-card">
        <HqChart
          data={m.series}
          series={[
            { key: 'cuentasNuevas', label: 'Cuentas nuevas', color: '#5b8cff' },
            { key: 'atletasNuevos', label: 'Atletas nuevos', color: '#34c98a' },
          ]}
        />
      </div>

      <Section>Canales de entrada</Section>
      <div className="hq-grid">
        <article className="hq-card">
          <span className="hq-kpi-label">Waitlist</span>
          <div className="hq-kpi-value">{fmtNum(adq.waitlistTotal)}</div>
          <p className="hq-sub" style={{ marginTop: 8 }}>
            {fmtNum(adq.waitlist28)} en los últimos 28 días. Interés declarado sin producto de por medio: es la
            demanda que todavía no se convirtió en cuenta.
          </p>
        </article>

        <article className="hq-card">
          <span className="hq-kpi-label">Inscripciones a Blox Sessions</span>
          <div className="hq-kpi-value">{fmtNum(adq.inscripcionesSessionsTotal)}</div>
          <p className="hq-sub" style={{ marginTop: 8 }}>
            {fmtNum(adq.inscripcionesSessions28)} en los últimos 28 días. Eventos presenciales: el canal más caro
            de operar y el que mejor califica.
          </p>
        </article>

        <article className="hq-card">
          <span className="hq-kpi-label">Invitaciones a staff</span>
          <div className="hq-kpi-value">
            {adq.tasaAceptacion === null ? '—' : `${adq.tasaAceptacion}`}
            {adq.tasaAceptacion !== null && <small>%</small>}
          </div>
          <p className="hq-sub" style={{ marginTop: 8 }}>
            {fmtNum(adq.invitacionesAceptadas)} aceptadas de {fmtNum(adq.invitacionesEnviadas)} enviadas. Es el
            loop de expansión dentro del club: un coach trae al resto del cuerpo técnico.
          </p>
        </article>

        <article className="hq-card">
          <span className="hq-kpi-label">Atletas por cuenta</span>
          <div className="hq-kpi-value">
            {m.totals.cuentas > 0 ? Math.round((m.totals.atletas / m.totals.cuentas) * 10) / 10 : 0}
          </div>
          <p className="hq-sub" style={{ marginTop: 8 }}>
            Cuánta gente trae cada cuenta al entrar. En el modelo B2B de club, este número es el multiplicador de
            todo lo demás: una cuenta nueva no vale uno, vale su plantel.
          </p>
        </article>
      </div>

      <Section>Últimas cuentas creadas</Section>
      <div className="hq-controls" style={{ marginBottom: 10 }}>
        <HqCopy
          label="Copiar emails de las cuentas nuevas"
          count={nuevas.filter((a) => a.email).length}
          text={nuevas.map((a) => a.email).filter(Boolean).join(', ')}
        />
      </div>
      <div className="hq-table-wrap">
        <table className="hq-table">
          <thead>
            <tr>
              <th>Cuenta</th>
              <th>Tipo</th>
              <th>Plan</th>
              <th>Alta</th>
              <th className="hq-num">Atletas</th>
              <th className="hq-num">Días a primer valor</th>
              <th>Última actividad</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {nuevas.map((a) => (
              <tr key={a.key}>
                <td>
                  <Link href={`/hq/cuentas/${encodeURIComponent(a.key)}${q}`}>{a.name}</Link>
                  {a.tier !== 'real' && (
                    <span className="hq-chip" style={{ marginLeft: 8 }}>
                      {a.tier}
                    </span>
                  )}
                </td>
                <td className="hq-muted">{a.kind === 'club' ? 'Club' : 'Coach'}</td>
                <td className="hq-muted">{a.plan}</td>
                <td className="hq-faint">{fmtDate(a.createdAt)}</td>
                <td className="hq-num">{a.atletas}</td>
                <td className="hq-num">{a.diasHastaValor ?? '—'}</td>
                <td className="hq-faint">{hace(a.ultimaAccionAdmin ?? a.ultimaAccionAtleta)}</td>
                <td>
                  <EstadoChip estado={a.estado} />
                </td>
              </tr>
            ))}
            {nuevas.length === 0 && (
              <tr>
                <td colSpan={8} className="hq-empty">
                  No hay cuentas en la ventana analizada con los filtros actuales.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}
