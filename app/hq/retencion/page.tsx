import Link from 'next/link'
import { HqCopy } from '@/components/hq/copy'
import { CohortTable, EstadoChip, PageHeader, Section, Warnings, fmtNum, hace } from '@/components/hq/ui'
import { getMetrics, hqQuery, parseParams, refreshHref } from '@/lib/hq/load'

export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function RetencionPage({ searchParams }: Props) {
  const params = parseParams(await searchParams)
  const m = await getMetrics(params)
  const q = hqQuery(params)

  const enRiesgo = m.riesgo.cuentasEnRiesgo
  const dormidos = m.riesgo.atletasDormidos

  return (
    <>
      <PageHeader
        title="Retención"
        sub="Quién se queda después de la primera semana y quién se está apagando ahora mismo. Es la única sección que anticipa el churn en lugar de contarlo."
        fetchedAt={m.fetchedAt}
        refreshHref={refreshHref('/hq/retencion', params)}
      />
      <Warnings items={m.warnings} />

      <Section>Retención de atletas por cohorte de activación</Section>
      <CohortTable rows={m.cohortesAtletas} />
      <p className="hq-sub" style={{ marginTop: 10 }}>
        Cada fila agrupa a los atletas por la semana en que hicieron su primera acción. S0 siempre es 100%: es la
        semana en que arrancaron. Lo que importa es S1 y S2 — si ahí cae por debajo del 30%, el producto es un
        evento aislado y no un hábito.
      </p>

      <Section>Retención de cuentas por cohorte de alta</Section>
      <CohortTable rows={m.cohortesCuentas} />

      <Section>Cuentas que se están apagando</Section>
      <div className="hq-controls" style={{ marginBottom: 10 }}>
        <HqCopy
          label="Copiar emails"
          count={enRiesgo.filter((a) => a.email).length}
          text={enRiesgo.map((a) => a.email).filter(Boolean).join(', ')}
        />
        <span className="hq-chip">En riesgo: más de 10 días sin actividad</span>
        <span className="hq-chip">Dormida: más de 21 días</span>
      </div>
      <div className="hq-table-wrap">
        <table className="hq-table">
          <thead>
            <tr>
              <th>Cuenta</th>
              <th>Tipo</th>
              <th>Email</th>
              <th className="hq-num">Atletas</th>
              <th>Última acción del staff</th>
              <th>Última respuesta de atleta</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {enRiesgo.map((a) => (
              <tr key={a.key}>
                <td>
                  <Link href={`/hq/cuentas/${encodeURIComponent(a.key)}${q}`}>{a.name}</Link>
                </td>
                <td className="hq-muted">{a.kind === 'club' ? 'Club' : 'Coach'}</td>
                <td className="hq-muted">{a.email ?? '—'}</td>
                <td className="hq-num">{a.atletas}</td>
                <td className="hq-faint">{hace(a.ultimaAccionAdmin)}</td>
                <td className="hq-faint">{hace(a.ultimaAccionAtleta)}</td>
                <td>
                  <EstadoChip estado={a.estado} />
                </td>
              </tr>
            ))}
            {enRiesgo.length === 0 && (
              <tr>
                <td colSpan={7} className="hq-empty">
                  Ninguna cuenta pasó más de 10 días sin actividad.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Section>Atletas que arrancaron y se apagaron</Section>
      <p className="hq-sub" style={{ marginBottom: 10 }}>
        Hicieron algo alguna vez y hace más de 14 días que no aparecen. Son el grupo más recuperable que existe:
        ya entendieron para qué sirve.
      </p>
      <div className="hq-table-wrap">
        <table className="hq-table">
          <thead>
            <tr>
              <th>Atleta</th>
              <th>Cuenta</th>
              <th>Última acción</th>
              <th className="hq-num">Acciones (28d)</th>
            </tr>
          </thead>
          <tbody>
            {dormidos.slice(0, 80).map((a) => (
              <tr key={a.key}>
                <td>{a.name}</td>
                <td className="hq-muted">
                  <Link href={`/hq/cuentas/${encodeURIComponent(a.account)}${q}`}>{a.accountName}</Link>
                </td>
                <td className="hq-faint">{hace(a.ultimaAccion)}</td>
                <td className="hq-num">{a.acciones28}</td>
              </tr>
            ))}
            {dormidos.length === 0 && (
              <tr>
                <td colSpan={4} className="hq-empty">
                  Nadie que haya arrancado dejó de aparecer en los últimos 14 días.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {dormidos.length > 80 && (
        <p className="hq-faint" style={{ marginTop: 8, fontSize: 12 }}>
          Mostrando 80 de {fmtNum(dormidos.length)}.
        </p>
      )}
    </>
  )
}
