import Link from 'next/link'
import { notFound } from 'next/navigation'
import { HqChart } from '@/components/hq/chart'
import { EstadoChip, PageHeader, Section, fmtDate, fmtNum, hace } from '@/components/hq/ui'
import { getAccountDetail, getFetchedAt, hqQuery, parseParams, refreshHref } from '@/lib/hq/load'
import { TYPE_LABELS } from '@/lib/hq/metrics'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ key: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function CuentaDetallePage({ params, searchParams }: Props) {
  const sp = parseParams(await searchParams)
  const { key } = await params
  const accountKey = decodeURIComponent(key)
  const [detail, fetchedAt] = await Promise.all([getAccountDetail(accountKey, sp), getFetchedAt(sp)])
  if (!detail) notFound()

  const q = hqQuery(sp)
  const { account, resumen } = detail
  const conCuenta = detail.athletes.filter((a) => a.tieneCuenta).length
  const activos = detail.athletes.filter((a) => a.estado === 'activo').length

  return (
    <>
      <PageHeader
        title={account.name}
        sub={`${account.kind === 'club' ? 'Club' : 'Coach'} · plan ${account.plan} · alta ${fmtDate(account.createdAt)}${
          account.email ? ` · ${account.email}` : ''
        }`}
        fetchedAt={fetchedAt}
        refreshHref={refreshHref(`/hq/cuentas/${encodeURIComponent(accountKey)}`, sp)}
      />

      <div className="hq-controls" style={{ marginBottom: 18 }}>
        <Link className="hq-toggle" href={`/hq/cuentas${q}`}>
          ← Todas las cuentas
        </Link>
        {account.tier !== 'real' && <span className="hq-chip">{account.tier}</span>}
      </div>

      <Section>Estado de la cuenta</Section>
      <div className="hq-grid">
        <article className="hq-card">
          <span className="hq-kpi-label">Atletas</span>
          <div className="hq-kpi-value">
            {fmtNum(detail.athletes.length)}
            <small> · {activos} activos</small>
          </div>
          <p className="hq-sub" style={{ marginTop: 8 }}>
            {conCuenta} tienen cuenta propia y pueden responder solos.
          </p>
        </article>
        <article className="hq-card">
          <span className="hq-kpi-label">Acciones del staff (28d)</span>
          <div className="hq-kpi-value">{fmtNum(resumen.acciones28)}</div>
        </article>
        <article className="hq-card">
          <span className="hq-kpi-label">Respuestas de atletas (28d)</span>
          <div className="hq-kpi-value">{fmtNum(resumen.accionesAtleta28)}</div>
        </article>
        <article className="hq-card">
          <span className="hq-kpi-label">Días hasta el primer valor</span>
          <div className="hq-kpi-value">{resumen.diasHastaValor ?? '—'}</div>
          <p className="hq-sub" style={{ marginTop: 8 }}>
            Última actividad {hace(resumen.ultimaAccion)}.
          </p>
        </article>
      </div>

      <Section>Actividad semanal de esta cuenta</Section>
      <div className="hq-card">
        <HqChart
          data={detail.series}
          series={[
            { key: 'accionesAtleta', label: 'Acciones de atletas', color: '#34c98a' },
            { key: 'accionesAdmin', label: 'Acciones del staff', color: '#5b8cff' },
          ]}
          height={220}
        />
      </div>

      <Section>Plantel</Section>
      <div className="hq-table-wrap">
        <table className="hq-table">
          <thead>
            <tr>
              <th>Atleta</th>
              <th>Alta</th>
              <th>¿Tiene usuario?</th>
              <th className="hq-num">Acciones (28d)</th>
              <th>Última acción</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {detail.athletes.map((a) => (
              <tr key={a.key}>
                <td>{a.name}</td>
                <td className="hq-faint">{fmtDate(a.createdAt)}</td>
                <td className="hq-muted">{a.tieneCuenta ? 'Sí' : 'No'}</td>
                <td className="hq-num">{a.acciones28}</td>
                <td className="hq-faint">{hace(a.ultimaAccion)}</td>
                <td>
                  <EstadoChip estado={a.estado} />
                </td>
              </tr>
            ))}
            {detail.athletes.length === 0 && (
              <tr>
                <td colSpan={6} className="hq-empty">
                  Esta cuenta todavía no cargó ningún atleta.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Section>Lo último que pasó acá adentro</Section>
      <div className="hq-table-wrap">
        <table className="hq-table">
          <thead>
            <tr>
              <th>Cuándo</th>
              <th>Acción</th>
              <th>Quién</th>
              <th>Lado</th>
            </tr>
          </thead>
          <tbody>
            {detail.timeline.map((e, i) => (
              <tr key={`${e.at}-${i}`}>
                <td className="hq-faint">{hace(e.at)}</td>
                <td>{TYPE_LABELS[e.type] ?? e.type}</td>
                <td className="hq-muted">{e.actorName}</td>
                <td className="hq-faint">{e.side === 'admin' ? 'Staff' : 'Atleta'}</td>
              </tr>
            ))}
            {detail.timeline.length === 0 && (
              <tr>
                <td colSpan={4} className="hq-empty">
                  Sin actividad registrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}
