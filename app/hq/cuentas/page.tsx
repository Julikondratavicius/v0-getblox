import Link from 'next/link'
import { HqCopy } from '@/components/hq/copy'
import { EstadoChip, PageHeader, Section, Warnings, fmtDate, fmtNum, hace } from '@/components/hq/ui'
import { getMetrics, hqQuery, parseParams, refreshHref } from '@/lib/hq/load'

export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function CuentasPage({ searchParams }: Props) {
  const params = parseParams(await searchParams)
  const m = await getMetrics(params)
  const q = hqQuery(params)

  const activas = m.accounts.filter((a) => a.estado === 'activa').length

  return (
    <>
      <PageHeader
        title="Cuentas"
        sub="Una fila por cliente real. De acá se sale con un nombre y algo para hacer, no con un promedio."
        fetchedAt={m.fetchedAt}
        refreshHref={refreshHref('/hq/cuentas', params)}
      />
      <Warnings items={m.warnings} />

      <Section>Resumen</Section>
      <div className="hq-grid">
        <article className="hq-card">
          <span className="hq-kpi-label">Cuentas con datos reales</span>
          <div className="hq-kpi-value">{fmtNum(m.totals.cuentas)}</div>
        </article>
        <article className="hq-card">
          <span className="hq-kpi-label">Activas (10 días)</span>
          <div className="hq-kpi-value">{fmtNum(activas)}</div>
        </article>
        <article className="hq-card">
          <span className="hq-kpi-label">Clubes</span>
          <div className="hq-kpi-value">{fmtNum(m.totals.cuentasClub)}</div>
        </article>
        <article className="hq-card">
          <span className="hq-kpi-label">Coaches</span>
          <div className="hq-kpi-value">{fmtNum(m.totals.cuentasCoach)}</div>
        </article>
      </div>

      <Section>Todas las cuentas</Section>
      <div className="hq-controls" style={{ marginBottom: 10 }}>
        <HqCopy
          label="Copiar todos los emails"
          count={m.accounts.filter((a) => a.email).length}
          text={m.accounts.map((a) => a.email).filter(Boolean).join(', ')}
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
              <th className="hq-num">Activos 7d</th>
              <th className="hq-num">Acciones 7d</th>
              <th className="hq-num">Acciones 28d</th>
              <th className="hq-num">Respuestas 28d</th>
              <th>Última acción</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {m.accounts.map((a) => (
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
                <td className="hq-num">{a.atletasActivos7}</td>
                <td className="hq-num">{a.accionesAdmin7}</td>
                <td className="hq-num">{a.accionesAdmin28}</td>
                <td className="hq-num">{a.respuestasAtleta28}</td>
                <td className="hq-faint">{hace(a.ultimaAccionAdmin ?? a.ultimaAccionAtleta)}</td>
                <td>
                  <EstadoChip estado={a.estado} />
                </td>
              </tr>
            ))}
            {m.accounts.length === 0 && (
              <tr>
                <td colSpan={11} className="hq-empty">
                  No hay cuentas con los filtros actuales. Probá activando “Laboratorio y demos” en la barra
                  lateral.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}
