import { HqCopy } from '@/components/hq/copy'
import { PageHeader, Section, Warnings, fmtDate, fmtNum, hace } from '@/components/hq/ui'
import { loadSessionRegistrations } from '@/lib/sessions/registrations-admin'

export const dynamic = 'force-dynamic'

/**
 * Inscripciones a Blox Sessions.
 *
 * El mail dejó de ser el registro de quién se anotó: acá está la lista real,
 * leída de Postgres. Si un aviso no salió, se ve — con nombre y email — en vez
 * de perderse en una casilla.
 */
export default async function HqSessionsPage() {
  const { diagnostics, rows, byEvent, fetchedAt } = await loadSessionRegistrations()

  const sinAviso = rows.filter((r) => !r.notifiedAt)

  return (
    <>
      <PageHeader
        title="Sessions"
        sub="Quién se anotó a cada experiencia presencial. Esta lista es la fuente de verdad: el mail es sólo un aviso."
        fetchedAt={fetchedAt}
        refreshHref="/hq/sessions"
      />
      <Warnings items={diagnostics.problems} />

      <Section>Estado del sistema</Section>
      <div className="hq-grid">
        <article className="hq-card">
          <span className="hq-kpi-label">Inscripciones</span>
          <div className="hq-kpi-value">{fmtNum(rows.length)}</div>
        </article>
        <article className="hq-card">
          <span className="hq-kpi-label">Sin aviso enviado</span>
          <div className="hq-kpi-value">{fmtNum(sinAviso.length)}</div>
        </article>
        <article className="hq-card">
          <span className="hq-kpi-label">Tabla de inscripciones</span>
          <div className="hq-kpi-value">{diagnostics.tableExists ? 'OK' : 'FALTA'}</div>
        </article>
        <article className="hq-card">
          <span className="hq-kpi-label">Confirmación al inscripto</span>
          <div className="hq-kpi-value">{diagnostics.canEmailRegistrant ? 'Activa' : 'Bloqueada'}</div>
        </article>
      </div>

      <Section>Correo</Section>
      <div className="hq-table-wrap">
        <table className="hq-table">
          <tbody>
            <tr>
              <th style={{ width: 220 }}>Remitente</th>
              <td>{diagnostics.from}</td>
            </tr>
            <tr>
              <th>Aviso interno llega a</th>
              <td>{diagnostics.notificationEmail}</td>
            </tr>
            <tr>
              <th>Aviso interno sale desde</th>
              <td>{diagnostics.notificationFrom}</td>
            </tr>
            <tr>
              <th>RESEND_API_KEY</th>
              <td>{diagnostics.resendConfigured ? 'configurada' : 'FALTA'}</td>
            </tr>
            <tr>
              <th>Le puede escribir al inscripto</th>
              <td>
                {diagnostics.canEmailRegistrant
                  ? 'sí'
                  : 'no — remitente compartido, hace falta un dominio verificado'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {byEvent.length > 0 && (
        <>
          <Section>Por Session</Section>
          <div className="hq-table-wrap">
            <table className="hq-table">
              <thead>
                <tr>
                  <th>Session</th>
                  <th>Inscripciones</th>
                  <th>Sin aviso</th>
                </tr>
              </thead>
              <tbody>
                {byEvent.map((e) => (
                  <tr key={e.eventId}>
                    <td>{e.edition}</td>
                    <td>{fmtNum(e.total)}</td>
                    <td>{fmtNum(e.sinAviso)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Section>Inscriptos</Section>
      {rows.length === 0 ? (
        <p className="hq-empty">
          {diagnostics.tableExists
            ? 'Todavía no se anotó nadie.'
            : 'No se puede leer: falta correr la migración de session_registrations.'}
        </p>
      ) : (
        <>
          <div className="hq-controls" style={{ marginBottom: 10 }}>
            <HqCopy
              label="Copiar todos los emails"
              count={rows.length}
              text={rows.map((r) => r.email).join(', ')}
            />
          </div>
          <div className="hq-table-wrap">
            <table className="hq-table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Email</th>
                  <th>Session</th>
                  <th>Cuándo se anotó</th>
                  <th>Aviso</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {r.firstName} {r.lastName}
                    </td>
                    <td>{r.email}</td>
                    <td>{r.eventId}</td>
                    <td title={fmtDate(r.createdAt)}>{hace(r.createdAt)}</td>
                    <td>{r.notifiedAt ? 'enviado' : 'sin enviar'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  )
}
