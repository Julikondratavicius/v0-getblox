import Link from 'next/link'
import { PageHeader, Section, Warnings, fmtNum, hace } from '@/components/hq/ui'
import { getMetrics, hqQuery, parseParams, refreshHref } from '@/lib/hq/load'
import { TYPE_LABELS } from '@/lib/hq/metrics'

export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function VozPage({ searchParams }: Props) {
  const params = parseParams(await searchParams)
  const m = await getMetrics(params)
  const q = hqQuery(params)

  return (
    <>
      <PageHeader
        title="Voz y actividad"
        sub="Todo lo que la gente escribió adentro del producto, y el pulso en vivo de lo que está pasando ahora mismo."
        fetchedAt={m.fetchedAt}
        refreshHref={refreshHref('/hq/voz', params)}
      />
      <Warnings items={m.warnings} />

      <Section>Lo que escribieron ({fmtNum(m.voz.length)} más recientes)</Section>
      <div className="hq-grid-2">
        {m.voz.map((v, i) => (
          <article className="hq-card" key={`${v.at}-${i}`}>
            <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>{v.text}</p>
            <p className="hq-faint" style={{ margin: '10px 0 0', fontSize: 11.5 }}>
              {v.who} · {v.source} · {v.accountName} · {hace(v.at)}
            </p>
          </article>
        ))}
        {m.voz.length === 0 && (
          <p className="hq-empty">
            Nadie escribió comentarios, notas ni feedback en la ventana analizada. Vale la pena revisar si los
            campos de texto son visibles donde tienen que serlo.
          </p>
        )}
      </div>

      <Section>Últimas acciones en la plataforma</Section>
      <div className="hq-table-wrap">
        <table className="hq-table">
          <thead>
            <tr>
              <th>Cuándo</th>
              <th>Acción</th>
              <th>Quién</th>
              <th>Cuenta</th>
              <th>Lado</th>
            </tr>
          </thead>
          <tbody>
            {m.eventosRecientes.map((e, i) => (
              <tr key={`${e.at}-${i}`}>
                <td className="hq-faint">{hace(e.at)}</td>
                <td>{TYPE_LABELS[e.type] ?? e.type}</td>
                <td className="hq-muted">{e.actorName}</td>
                <td className="hq-muted">
                  <Link href={`/hq/cuentas/${encodeURIComponent(e.account)}${q}`}>{e.accountName}</Link>
                </td>
                <td className="hq-faint">{e.side === 'admin' ? 'Staff' : 'Atleta'}</td>
              </tr>
            ))}
            {m.eventosRecientes.length === 0 && (
              <tr>
                <td colSpan={5} className="hq-empty">
                  Sin actividad registrada con los filtros actuales.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}
