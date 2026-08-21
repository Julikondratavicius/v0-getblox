import Link from 'next/link'
import { HqChart } from '@/components/hq/chart'
import { EstadoChip, KpiCard, PageHeader, Section, Warnings, fmtNum, hace } from '@/components/hq/ui'
import { getMetrics, hqQuery, parseParams, refreshHref } from '@/lib/hq/load'

export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function VistazoPage({ searchParams }: Props) {
  const params = parseParams(await searchParams)
  const m = await getMetrics(params)
  const q = hqQuery(params)

  const loop = m.loopClub
  const semana = m.series[m.series.length - 1]

  return (
    <>
      <PageHeader
        title="Vistazo"
        sub="El estado del negocio en una pantalla. Cada número es una acción que alguien hizo dentro del producto; nada de vanity metrics."
        fetchedAt={m.fetchedAt}
        refreshHref={refreshHref('/hq', params)}
      />

      <Warnings items={m.warnings} />

      <Section>North Star y salud general</Section>
      <div className="hq-grid">
        {m.kpis.map((kpi) => (
          <KpiCard key={kpi.id} kpi={kpi} />
        ))}
      </div>

      <Section>Últimas {m.series.length} semanas</Section>
      <div className="hq-card">
        <HqChart
          data={m.series}
          series={[
            { key: 'warp', label: 'WARP (atletas que respondieron)', color: '#5b8cff' },
            { key: 'atletasActivos', label: 'Atletas activos', color: '#34c98a' },
            { key: 'cuentasActivas', label: 'Cuentas activas', color: '#f0b429' },
          ]}
          height={280}
        />
      </div>

      <Section>Dónde está el negocio hoy</Section>
      <div className="hq-grid-2">
        <article className="hq-card">
          <span className="hq-kpi-label">El loop del club (últimos 28 días)</span>
          <table className="hq-table" style={{ whiteSpace: 'normal' }}>
            <tbody>
              <tr>
                <td className="hq-muted">Eventos creados</td>
                <td className="hq-num">{fmtNum(loop.eventos28)}</td>
              </tr>
              <tr>
                <td className="hq-muted">Eventos que recibieron respuestas</td>
                <td className="hq-num">{fmtNum(loop.eventosConRespuesta)}</td>
              </tr>
              <tr>
                <td className="hq-muted">Tasa de respuesta</td>
                <td className="hq-num">{loop.tasaRespuesta === null ? '—' : `${loop.tasaRespuesta}%`}</td>
              </tr>
              <tr>
                <td className="hq-muted">Mediana hasta la primera respuesta</td>
                <td className="hq-num">
                  {loop.medianaHorasPrimeraRespuesta === null ? '—' : `${loop.medianaHorasPrimeraRespuesta} h`}
                </td>
              </tr>
              <tr>
                <td className="hq-muted">Pulse respondidos</td>
                <td className="hq-num">
                  {fmtNum(loop.pulseRespondidos)}
                  {loop.tasaPulse !== null ? ` · ${loop.tasaPulse}%` : ''}
                </td>
              </tr>
              <tr>
                <td className="hq-muted">Convocatorias decididas</td>
                <td className="hq-num">{fmtNum(loop.convocatorias28)}</td>
              </tr>
            </tbody>
          </table>
          <details className="hq-why">
            <summary>Por qué importa</summary>
            <p>
              Este es el motor del beachhead: el club crea un evento, el atleta responde, el cuerpo técnico
              decide. Si los eventos suben pero la tasa de respuesta baja, el problema es el aviso. Si la
              mediana de respuesta se estira más allá de un día, la convocatoria se decide con información
              vieja y el coach vuelve a WhatsApp.
            </p>
          </details>
        </article>

        <article className="hq-card">
          <span className="hq-kpi-label">La base instalada</span>
          <table className="hq-table" style={{ whiteSpace: 'normal' }}>
            <tbody>
              <tr>
                <td className="hq-muted">Cuentas con datos reales</td>
                <td className="hq-num">{fmtNum(m.totals.cuentas)}</td>
              </tr>
              <tr>
                <td className="hq-muted">Clubes / coaches</td>
                <td className="hq-num">
                  {fmtNum(m.totals.cuentasClub)} / {fmtNum(m.totals.cuentasCoach)}
                </td>
              </tr>
              <tr>
                <td className="hq-muted">Atletas cargados</td>
                <td className="hq-num">{fmtNum(m.totals.atletas)}</td>
              </tr>
              <tr>
                <td className="hq-muted">Atletas con cuenta propia</td>
                <td className="hq-num">
                  {fmtNum(m.totals.atletasConCuenta)}
                  {m.totals.atletas > 0
                    ? ` · ${Math.round((m.totals.atletasConCuenta / m.totals.atletas) * 100)}%`
                    : ''}
                </td>
              </tr>
              <tr>
                <td className="hq-muted">Acciones registradas esta semana</td>
                <td className="hq-num">
                  {fmtNum((semana?.accionesAdmin ?? 0) + (semana?.accionesAtleta ?? 0))}
                </td>
              </tr>
              <tr>
                <td className="hq-muted">Dispositivos con push activo</td>
                <td className="hq-num">{fmtNum(m.adquisicion.pushActivos)}</td>
              </tr>
            </tbody>
          </table>
          <details className="hq-why">
            <summary>Por qué importa</summary>
            <p>
              La brecha entre atletas cargados y atletas con cuenta propia es la deuda de activación: son
              personas que el coach ya cargó y que todavía no pueden responder nada. Es el pool más barato de
              crecimiento que existe, porque ya están adentro.
            </p>
          </details>
        </article>
      </div>

      <Section>Qué hacer esta semana</Section>
      <div className="hq-grid-2">
        <article className="hq-card">
          <span className="hq-kpi-label">Cuentas que se están apagando</span>
          {m.riesgo.cuentasEnRiesgo.length === 0 ? (
            <p className="hq-empty">Ninguna cuenta con datos reales pasó más de 10 días sin actividad.</p>
          ) : (
            <div className="hq-table-wrap" style={{ border: 'none' }}>
              <table className="hq-table">
                <tbody>
                  {m.riesgo.cuentasEnRiesgo.slice(0, 6).map((a) => (
                    <tr key={a.key}>
                      <td>
                        <Link href={`/hq/cuentas/${encodeURIComponent(a.key)}${q}`}>{a.name}</Link>
                      </td>
                      <td className="hq-muted">{a.atletas} atletas</td>
                      <td className="hq-faint">{hace(a.ultimaAccionAdmin)}</td>
                      <td>
                        <EstadoChip estado={a.estado} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="hq-why">
            <Link className="hq-toggle" href={`/hq/retencion${q}`}>
              Ver todas y sus contactos
            </Link>
          </div>
        </article>

        <article className="hq-card">
          <span className="hq-kpi-label">Lo último que dijeron los usuarios</span>
          {m.voz.length === 0 ? (
            <p className="hq-empty">Sin comentarios ni feedback en la ventana analizada.</p>
          ) : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
              {m.voz.slice(0, 4).map((v, i) => (
                <li key={`${v.at}-${i}`} style={{ borderBottom: '1px solid var(--hq-line-soft)', paddingBottom: 8 }}>
                  <div style={{ fontSize: 12.5 }}>{v.text}</div>
                  <div className="hq-faint" style={{ fontSize: 11.5, marginTop: 3 }}>
                    {v.who} · {v.source} · {hace(v.at)}
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="hq-why">
            <Link className="hq-toggle" href={`/hq/voz${q}`}>
              Ver todo lo que escribieron
            </Link>
          </div>
        </article>
      </div>
    </>
  )
}
