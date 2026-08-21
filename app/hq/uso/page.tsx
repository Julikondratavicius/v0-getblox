import Link from 'next/link'
import { HqChart } from '@/components/hq/chart'
import { PageHeader, Section, Warnings, fmtNum, hace } from '@/components/hq/ui'
import { getMetrics, hqQuery, parseParams, refreshHref } from '@/lib/hq/load'

export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function UsoPage({ searchParams }: Props) {
  const params = parseParams(await searchParams)
  const m = await getMetrics(params)
  const q = hqQuery(params)

  const maxAcciones = Math.max(1, ...m.adopcion.map((a) => a.acciones))
  const topCuentas = m.accounts.slice(0, 12)
  const topAtletas = m.athletes.filter((a) => a.acciones28 > 0).slice(0, 12)

  return (
    <>
      <PageHeader
        title="Uso"
        sub="Qué se usa de verdad, quién lo usa y con qué frecuencia. Sirve para decidir qué construir después y qué dejar de mantener."
        fetchedAt={m.fetchedAt}
        refreshHref={refreshHref('/hq/uso', params)}
      />
      <Warnings items={m.warnings} />

      <Section>Volumen de acciones por semana</Section>
      <div className="hq-card">
        <HqChart
          data={m.series}
          series={[
            { key: 'accionesAtleta', label: 'Acciones de atletas', color: '#34c98a' },
            { key: 'accionesAdmin', label: 'Acciones del staff', color: '#5b8cff' },
          ]}
        />
        <details className="hq-why">
          <summary>Cómo leerlo</summary>
          <p>
            La relación entre las dos curvas es el diagnóstico. Si el staff trabaja mucho y los atletas no
            responden, el producto es un Excel más lindo. Cuando la curva verde crece más rápido que la azul, el
            loop empieza a girar solo: eso es lo que hay que perseguir.
          </p>
        </details>
      </div>

      <Section>Adopción por superficie (últimos 28 días)</Section>
      <div className="hq-table-wrap">
        <table className="hq-table">
          <thead>
            <tr>
              <th>Acción</th>
              <th className="hq-num">Acciones</th>
              <th className="hq-num">Cuentas</th>
              <th className="hq-num">Atletas</th>
              <th style={{ width: '34%' }}>Peso relativo</th>
            </tr>
          </thead>
          <tbody>
            {m.adopcion.map((a) => (
              <tr key={a.type}>
                <td>{a.label}</td>
                <td className="hq-num">{fmtNum(a.acciones)}</td>
                <td className="hq-num">{a.cuentas}</td>
                <td className="hq-num">{a.atletas || '—'}</td>
                <td>
                  <div
                    style={{
                      height: 8,
                      borderRadius: 4,
                      background: 'rgba(91,140,255,0.35)',
                      width: `${Math.max(2, (a.acciones / maxAcciones) * 100)}%`,
                    }}
                  />
                </td>
              </tr>
            ))}
            {m.adopcion.length === 0 && (
              <tr>
                <td colSpan={5} className="hq-empty">
                  Sin actividad en los últimos 28 días con los filtros actuales.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="hq-sub" style={{ marginTop: 10 }}>
        Una superficie con muchas acciones pero pocas cuentas es una feature de un solo cliente: útil para ese
        cliente, peligrosa como base de roadmap. Una con muchas cuentas y pocas acciones es un hábito que no
        cuajó todavía.
      </p>

      <Section>Cuentas más activas (28 días)</Section>
      <div className="hq-table-wrap">
        <table className="hq-table">
          <thead>
            <tr>
              <th>Cuenta</th>
              <th>Tipo</th>
              <th className="hq-num">Acciones staff</th>
              <th className="hq-num">Respuestas de atletas</th>
              <th className="hq-num">Atletas activos (7d)</th>
              <th>Última acción</th>
            </tr>
          </thead>
          <tbody>
            {topCuentas.map((a) => (
              <tr key={a.key}>
                <td>
                  <Link href={`/hq/cuentas/${encodeURIComponent(a.key)}${q}`}>{a.name}</Link>
                </td>
                <td className="hq-muted">{a.kind === 'club' ? 'Club' : 'Coach'}</td>
                <td className="hq-num">{fmtNum(a.accionesAdmin28)}</td>
                <td className="hq-num">{fmtNum(a.respuestasAtleta28)}</td>
                <td className="hq-num">
                  {a.atletasActivos7}
                  <span className="hq-faint"> / {a.atletas}</span>
                </td>
                <td className="hq-faint">{hace(a.ultimaAccionAdmin)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Section>Atletas más activos (28 días)</Section>
      <div className="hq-table-wrap">
        <table className="hq-table">
          <thead>
            <tr>
              <th>Atleta</th>
              <th>Cuenta</th>
              <th className="hq-num">Acciones</th>
              <th>Última</th>
            </tr>
          </thead>
          <tbody>
            {topAtletas.map((a) => (
              <tr key={a.key}>
                <td>{a.name}</td>
                <td className="hq-muted">
                  <Link href={`/hq/cuentas/${encodeURIComponent(a.account)}${q}`}>{a.accountName}</Link>
                </td>
                <td className="hq-num">{a.acciones28}</td>
                <td className="hq-faint">{hace(a.ultimaAccion)}</td>
              </tr>
            ))}
            {topAtletas.length === 0 && (
              <tr>
                <td colSpan={4} className="hq-empty">
                  Ningún atleta registró acciones en los últimos 28 días.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}
