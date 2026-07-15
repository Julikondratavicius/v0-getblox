import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { Resend } from 'resend'

// Vercel Cron llama este endpoint con Authorization: Bearer {CRON_SECRET}.
// Sin la variable seteada (dev local), se acepta igual para facilitar pruebas.
export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret) {
    const auth = request.headers.get('Authorization')
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ error: 'Missing env vars' }, { status: 500 })
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey)
  const today = new Date().toISOString().slice(0, 10) // YYYY-MM-DD

  // Buscar asignaciones pendientes de kickoff:
  // kickoff_sent_at IS NULL + la rutina tiene start_date
  const { data: pending, error: qErr } = await supabase
    .from('routine_assignments')
    .select(`
      id,
      client_id,
      routine_id,
      starts_on,
      routines!inner(id, name, start_date, trainer_id),
      clients!inner(id, name, email, client_token, user_id)
    `)
    .is('kickoff_sent_at', null)
    .is('unassigned_at', null)

  if (qErr) {
    console.error('[cron/routine-kickoff] query error:', qErr)
    return NextResponse.json({ error: qErr.message }, { status: 500 })
  }

  // Filtrar en JS: solo las rutinas con start_date <= today
  type PendingRow = {
    id: string
    client_id: string
    routine_id: string
    starts_on: string | null
    routines: { id: string; name: string; start_date: string | null; trainer_id: string }
    clients: { id: string; name: string; email: string | null; client_token: string | null; user_id: string | null }
  }

  const ready = ((pending ?? []) as unknown as PendingRow[]).filter((row) => {
    const sd = row.starts_on ?? row.routines?.start_date
    return sd && sd <= today
  })

  if (ready.length === 0) {
    return NextResponse.json({ processed: 0, total: 0 })
  }

  // Obtener nombres de trainers en bulk
  const trainerIds = [...new Set(ready.map((r) => r.routines.trainer_id))]
  const { data: trainers } = await supabase
    .from('trainers')
    .select('id, name')
    .in('id', trainerIds)
  const trainerNameById = new Map<string, string>(
    (trainers ?? []).map((t: { id: string; name: string }) => [t.id, t.name]),
  )

  const appOrigin = process.env.NEXT_PUBLIC_APP_URL ?? 'https://getblox.io'
  const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null

  let processed = 0
  const errors: string[] = []

  for (const row of ready) {
    try {
      const { routines: routine, clients: client } = row
      const trainerId   = routine.trainer_id
      const trainerName = trainerNameById.get(trainerId) ?? 'Tu entrenador'
      const routineName = routine.name
      const clientEmail = client.email
      const clientToken = client.client_token

      // 1. Enviar email al atleta si tiene email y token
      if (clientEmail && clientToken && resend) {
        const emailLower       = clientEmail.trim().toLowerCase()
        const firstName        = client.name.split(' ')[0] || client.name
        const directAppUrl     = `${appOrigin}/c/${clientToken}`
        const setPasswordUrl   = `${appOrigin}/auth/set-password?next=${encodeURIComponent(`/c/${clientToken}`)}`

        let actionLink = directAppUrl

        if (client.user_id) {
          // Atleta con cuenta: magic link directo
          const { data: ml } = await supabase.auth.admin.generateLink({
            type: 'magiclink',
            email: emailLower,
            options: { redirectTo: directAppUrl },
          })
          actionLink = ml?.properties?.action_link ?? directAppUrl
        } else {
          // Sin cuenta aún: link a set-password
          actionLink = setPasswordUrl
        }

        await resend.emails.send({
          from: 'Blox <noreply@getblox.io>',
          to: [emailLower],
          subject: `¡Tu rutina "${routineName}" arranca hoy!`,
          html: buildKickoffEmail({ firstName, trainerName, routineName, actionLink }),
        })
      }

      // 2. Crear notificación para el coach
      await supabase.from('notifications').insert({
        trainer_id:             trainerId,
        client_id:              row.client_id,
        routine_assignment_id:  row.id,
        message:                `La rutina "${routineName}" de ${client.name} ya está activa`,
        type:                   'routine_kickoff',
        status:                 'unread',
        severity:               'info',
      })

      // 3. Activar como rutina actual y cerrar otras asignaciones vigentes.
      await supabase
        .from('routine_assignments')
        .update({ unassigned_at: new Date().toISOString() })
        .eq('client_id', row.client_id)
        .neq('id', row.id)
        .is('unassigned_at', null)
        .lte('starts_on', today)

      await supabase
        .from('clients')
        .update({ current_routine_name: routineName })
        .eq('id', row.client_id)

      // 4. Marcar kickoff como enviado
      await supabase
        .from('routine_assignments')
        .update({ kickoff_sent_at: new Date().toISOString() })
        .eq('id', row.id)

      processed++
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      errors.push(`assignment ${row.id}: ${msg}`)
      console.error('[cron/routine-kickoff]', msg)
    }
  }

  return NextResponse.json({ processed, total: ready.length, errors })
}

// ── Template de email ─────────────────────────────────────────────────────────

function buildKickoffEmail({
  firstName,
  trainerName,
  routineName,
  actionLink,
}: {
  firstName: string
  trainerName: string
  routineName: string
  actionLink: string
}): string {
  const f = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#x27;')

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background:#f5f5f0;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f0;padding:40px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.07);">
          <tr>
            <td style="background:linear-gradient(135deg,#1a3829,#2a6b4a);padding:32px 40px;">
              <p style="margin:0;color:#72e0a0;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">BLOX · Tu app de entrenamiento</p>
              <h1 style="margin:8px 0 0;color:#ffffff;font-size:24px;font-weight:700;line-height:1.3;">
                ¡Arranca tu programa!
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;">
              <p style="margin:0 0 16px;color:#302f2b;font-size:16px;line-height:1.6;">
                Hola <strong>${f(firstName)}</strong>,
              </p>
              <p style="margin:0 0 8px;color:#5e5d5c;font-size:15px;line-height:1.6;">
                Hoy empieza <strong>${f(routineName)}</strong>, el programa que ${f(trainerName)} preparó para vos.
              </p>
              <p style="margin:0 0 28px;color:#5e5d5c;font-size:15px;line-height:1.6;">
                Ya podés ver tu rutina completa y arrancar cuando quieras.
              </p>
              <table cellpadding="0" cellspacing="0">
                <tr>
                  <td style="background:#2a6b4a;border-radius:12px;">
                    <a href="${f(actionLink)}" style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none;">
                      Ver mi rutina →
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 40px 28px;border-top:1px solid #f0efeb;">
              <p style="margin:0;color:#9ca3af;font-size:12px;">
                Recibiste este mensaje porque ${f(trainerName)} te agregó a BLOX como atleta.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}
