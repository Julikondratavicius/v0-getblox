import Link from 'next/link'
import { HqCopy } from '@/components/hq/copy'
import { EstadoChip, Funnel, PageHeader, Section, Warnings, fmtDate, fmtNum } from '@/components/hq/ui'
import { getMetrics, hqQuery, parseParams, refreshHref } from '@/lib/hq/load'

export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function ActivacionPage({ searchParams }: Props) {
  const params = parseParams(await searchParams)
  const m = await getMetrics(params)
  const q = hqQuery(params)

  const sinCuentaPropia = m.athletes.filter((a) => !a.tieneCuenta)
  const cargadosSinUsar = m.riesgo.atletasNuncaActivados

  return (
    <>
      <PageHeader
        title="Activación"
        sub="Dónde se cae la gente entre que entra y que el producto le sirve. Es la palanca más barata que hay: son personas que ya están adentro."
        fetchedAt={m.fetchedAt}
        refreshHref={refreshHref('/hq/activacion', params)}
      />
      <Warnings items={m.warnings} />

      <Section>Tiempo hasta el primer valor</Section>
      <div className="hq-grid">
        <article className="hq-card">
          <span className="hq-kpi-label">Mediana de días hasta la primera respuesta de un atleta</span>
          <div className="hq-kpi-value">
            {m.ttv.medianaDias ?? '—'}
            {m.ttv.medianaDias !== null && <small>d</small>}
          </div>
          <p className="hq-sub" style={{ marginTop: 8 }}>
            Medido desde que se crea la cuenta. Es el momento en que el cuerpo técnico ve que la herramienta
            funciona sin que nadie se lo explique.
          </p>
        </article>
        <article className="hq-card">
          <span className="hq-kpi-label">Cuentas que llegaron a ese momento</span>
          <div className="hq-kpi-value">
            {fmtNum(m.ttv.cuentasConValor)}
            <small> / {fmtNum(m.ttv.cuentasTotales)}</small>
          </div>
          <p className="hq-sub" style={{ marginTop: 8 }}>
            {m.ttv.cuentasTotales > 0
              ? `${Math.round((m.ttv.cuentasConValor / m.ttv.cuentasTotales) * 100)}% de las cuentas vio al menos una respuesta de un atleta.`
              : 'Sin cuentas en la ventana analizada.'}
          </p>
        </article>
        <article className="hq-card">
          <span className="hq-kpi-label">Atletas cargados sin cuenta propia</span>
          <div className="hq-kpi-value">{fmtNum(sinCuentaPropia.length)}</div>
          <p className="hq-sub" style={{ marginTop: 8 }}>
            Están en el plantel pero no pueden entrar solos. Cada uno es una respuesta que el club no va a
            recibir nunca.
          </p>
        </article>
      </div>

      <Section>Embudo de la cuenta</Section>
      <div className="hq-card">
        <Funnel steps={m.funnelCuentas} />
        <details className="hq-why">
          <summary>Cómo leerlo</summary>
          <p>
            El escalón que más importa es el último: que un atleta responda algo. Hasta ahí, todo el trabajo lo
            puso el coach y el producto todavía no devolvió nada. Si la caída grande está entre "puso trabajo
            adentro" y "un atleta le respondió", el problema no es el onboarding del coach: es que los atletas no
            se enteran.
          </p>
        </details>
      </div>

      <Section>Embudo del atleta</Section>
      <div className="hq-card">
        <Funnel steps={m.funnelAtletas} />
        <details className="hq-why">
          <summary>Cómo leerlo</summary>
          <p>
            Todo BLOX exige que el atleta tenga cuenta: no hay flujo sin login. Por eso el escalón "tiene cuenta
            propia" es un cuello de botella estructural, no un detalle. Si ahí se pierde la mitad del plantel,
            ninguna feature posterior puede compensarlo.
          </p>
        </details>
      </div>

      <Section>Cuentas que nunca arrancaron</Section>
      <div className="hq-controls" style={{ marginBottom: 10 }}>
        <HqCopy
          label="Copiar emails"
          count={m.riesgo.cuentasSinArrancar.filter((a) => a.email).length}
          text={m.riesgo.cuentasSinArrancar.map((a) => a.email).filter(Boolean).join(', ')}
        />
      </div>
      <div className="hq-table-wrap">
        <table className="hq-table">
          <thead>
            <tr>
              <th>Cuenta</th>
              <th>Tipo</th>
              <th>Email</th>
              <th>Alta</th>
              <th className="hq-num">Atletas</th>
            </tr>
          </thead>
          <tbody>
            {m.riesgo.cuentasSinArrancar.map((a) => (
              <tr key={a.key}>
                <td>
                  <Link href={`/hq/cuentas/${encodeURIComponent(a.key)}${q}`}>{a.name}</Link>
                </td>
                <td className="hq-muted">{a.kind === 'club' ? 'Club' : 'Coach'}</td>
                <td className="hq-muted">{a.email ?? '—'}</td>
                <td className="hq-faint">{fmtDate(a.createdAt)}</td>
                <td className="hq-num">{a.atletas}</td>
              </tr>
            ))}
            {m.riesgo.cuentasSinArrancar.length === 0 && (
              <tr>
                <td colSpan={5} className="hq-empty">
                  Todas las cuentas hicieron algo alguna vez.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Section>Atletas cargados que nunca hicieron nada</Section>
      <div className="hq-table-wrap">
        <table className="hq-table">
          <thead>
            <tr>
              <th>Atleta</th>
              <th>Cuenta</th>
              <th>Alta</th>
              <th>¿Tiene usuario?</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {cargadosSinUsar.slice(0, 60).map((a) => (
              <tr key={a.key}>
                <td>{a.name}</td>
                <td className="hq-muted">
                  <Link href={`/hq/cuentas/${encodeURIComponent(a.account)}${q}`}>{a.accountName}</Link>
                </td>
                <td className="hq-faint">{fmtDate(a.createdAt)}</td>
                <td className="hq-muted">{a.tieneCuenta ? 'Sí' : 'No'}</td>
                <td>
                  <EstadoChip estado={a.estado} />
                </td>
              </tr>
            ))}
            {cargadosSinUsar.length === 0 && (
              <tr>
                <td colSpan={5} className="hq-empty">
                  Todos los atletas cargados hicieron algo al menos una vez. Es un número muy bueno.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {cargadosSinUsar.length > 60 && (
        <p className="hq-faint" style={{ marginTop: 8, fontSize: 12 }}>
          Mostrando 60 de {fmtNum(cargadosSinUsar.length)}. El detalle completo de cada atleta está en la ficha
          de su cuenta.
        </p>
      )}
    </>
  )
}
