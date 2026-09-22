/**
 * Diagnóstico y auto-test de Web Push.
 *
 * GET  /api/push/test           → estado del sistema para el usuario que llama.
 *   Auth: Bearer <supabase access_token>  (coach)  ó  ?client_token=<token> (atleta).
 *   Responde: si el server tiene las claves VAPID, si la tabla existe, y cuántas
 *   suscripciones tiene ESTE usuario. Sirve para saber si el device se suscribió.
 *
 * POST /api/push/test           → manda un push de prueba a los devices del usuario.
 *   Mismo esquema de auth. Devuelve el statusCode real de cada envío, así se ve
 *   si el navegador rechaza (403 = claves no coinciden, 410 = suscripción vencida).
 *
 * Pensado para debug: cualquier usuario puede probar SU propio device.
 */

import { NextRequest, NextResponse } from 'next/server'
import webpush from 'web-push'
import { configureWebPush, pushAdmin } from '@/lib/push/webpush'

type Admin = ReturnType<typeof pushAdmin>

async function resolveUserId(supabase: Admin, req: NextRequest): Promise<string | null> {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (token) {
    const { data: { user } } = await supabase.auth.getUser(token)
    if (user) return user.id
  }
  const clientToken =
    req.nextUrl.searchParams.get('client_token') ||
    (req.method === 'POST' ? (await safeJson(req))?.client_token : null)
  if (clientToken) {
    const { data: client } = await supabase
      .from('clients')
      .select('user_id')
      .eq('client_token', clientToken)
      .maybeSingle()
    const uid = (client as { user_id?: string | null } | null)?.user_id
    if (uid) return uid
  }
  return null
}

async function safeJson(req: NextRequest): Promise<{ client_token?: string } | null> {
  try { return await req.clone().json() } catch { return null }
}

/**
 * ¿El error es "no llegué al servidor" y no "la consulta falló"?
 *
 * PostgREST devuelve códigos/mensajes de Postgres cuando la base contesta. Si en
 * cambio el fetch se cae a nivel red (DNS que no resuelve, TLS que no cierra),
 * supabase-js sube un TypeError sin código. Eso NO es una migración que falta:
 * es que NEXT_PUBLIC_SUPABASE_URL apunta a un host que ya no existe — el caso
 * clásico es haber dado de baja el custom domain de Supabase sin actualizar la
 * env var en Vercel. Distinguirlos evita mandar a correr migraciones al pedo.
 */
function looksUnreachable(err: { message?: string; code?: string } | null): boolean {
  if (!err) return false
  if (err.code) return false
  return /fetch failed|network|ENOTFOUND|ECONNREFUSED|EAI_AGAIN|timeout|socket/i.test(
    err.message ?? '',
  )
}

/** Host de Supabase al que está pegando el server, sin exponer keys. */
function supabaseHost(): string | null {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).host
  } catch {
    return null
  }
}

// Acorta el endpoint para no exponer la URL completa del push service en la respuesta.
function shorten(endpoint: string): string {
  try {
    const u = new URL(endpoint)
    return `${u.host}/…${endpoint.slice(-8)}`
  } catch {
    return endpoint.slice(0, 24) + '…'
  }
}

function keyStatus() {
  const pub  = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ''
  const priv = process.env.VAPID_PRIVATE_KEY ?? ''
  return {
    hasPublicKey:  pub.length > 0,
    hasPrivateKey: priv.length > 0,
    publicKeyLength: pub.length,      // debe ser ~87
    subject: process.env.VAPID_SUBJECT || 'mailto:getbloxapp@gmail.com',
  }
}

// Sin URL + service role key el server no puede tocar la base: ni guardar
// suscripciones ni enviar. Reportarlo es más útil que tirar 500.
function supabaseConfigured(): { url: boolean; serviceRole: boolean; ok: boolean } {
  const url = !!process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRole = !!process.env.SUPABASE_SERVICE_ROLE_KEY
  return { url, serviceRole, ok: url && serviceRole }
}

export async function GET(req: NextRequest) {
  const keys = keyStatus()
  const supa = supabaseConfigured()

  if (!supa.ok) {
    return NextResponse.json({
      ok: false,
      keys,
      keysConfigured: keys.hasPublicKey && keys.hasPrivateKey,
      supabase: supa,
      hint: 'Falta configuración de Supabase en el server: ' +
        (!supa.url ? 'NEXT_PUBLIC_SUPABASE_URL ' : '') +
        (!supa.serviceRole ? 'SUPABASE_SERVICE_ROLE_KEY ' : '') +
        '— sin esto el push no puede guardar suscripciones ni enviar. Cargalas en Vercel (y descomentala en .env.local para local).',
    }, { status: 500 })
  }

  const supabase = pushAdmin()
  const userId = await resolveUserId(supabase, req)

  // ¿Existe la tabla? (si la migración no corrió, esto tira error)
  const { count, error: tableErr } = await supabase
    .from('push_subscriptions')
    .select('id', { count: 'exact', head: true })

  // Si ni siquiera llegamos al host, el error de arriba no dice nada sobre la tabla.
  const unreachable = looksUnreachable(tableErr)

  let mySubs = 0
  if (userId && !tableErr) {
    const { count: c } = await supabase
      .from('push_subscriptions')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
    mySubs = c ?? 0
  }

  return NextResponse.json({
    ok: true,
    keys,
    keysConfigured: keys.hasPublicKey && keys.hasPrivateKey,
    tableExists: !tableErr,
    tableError: tableErr?.message ?? null,
    supabaseHost: supabaseHost(),
    supabaseReachable: !unreachable,
    totalSubscriptions: tableErr ? null : (count ?? 0),
    authResolved: !!userId,
    userId: userId ?? null,
    mySubscriptions: mySubs,
    hint: !keys.hasPublicKey || !keys.hasPrivateKey
      ? 'Faltan las claves VAPID en el entorno del server (Vercel). Cargá NEXT_PUBLIC_VAPID_PUBLIC_KEY y VAPID_PRIVATE_KEY.'
      : unreachable
        ? `El server no llega a Supabase (host: ${supabaseHost() ?? 'sin URL'}). No es una migración: revisá NEXT_PUBLIC_SUPABASE_URL en Vercel — si diste de baja el custom domain, tiene que volver a la URL nativa del proyecto (https://<ref>.supabase.co) y hay que redeployar.`
        : tableErr
          ? 'La tabla push_subscriptions no existe: corré la migración 20260701120000_push_subscriptions.sql en Supabase.'
          : !userId
            ? 'No se pudo identificar al usuario. Mandá el Bearer token (coach) o ?client_token=... (atleta).'
            : mySubs === 0
              ? 'Este usuario no tiene ningún device suscripto. Activá las notificaciones desde la app y reintentá.'
              : 'Todo en orden para recibir. Probá POST a este mismo endpoint para recibir un push de prueba.',
  })
}

export async function POST(req: NextRequest) {
  const supa = supabaseConfigured()
  if (!supa.ok) {
    return NextResponse.json(
      { ok: false, error: 'Supabase no configurado en el server (falta URL o SERVICE_ROLE_KEY)', supabase: supa },
      { status: 500 },
    )
  }
  if (!configureWebPush()) {
    return NextResponse.json(
      { ok: false, error: 'VAPID no configurado en el server', keys: keyStatus() },
      { status: 500 },
    )
  }

  const supabase = pushAdmin()

  const userId = await resolveUserId(supabase, req)
  if (!userId) {
    return NextResponse.json({ ok: false, error: 'No autorizado (falta Bearer o client_token)' }, { status: 401 })
  }

  const { data: subs, error } = await supabase
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('user_id', userId)

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }
  const rows = (subs ?? []) as { id: string; endpoint: string; p256dh: string; auth: string }[]
  if (rows.length === 0) {
    return NextResponse.json({
      ok: false,
      error: 'Sin suscripciones para este usuario. Activá las notificaciones en la app primero.',
    }, { status: 404 })
  }

  const payload = JSON.stringify({
    title: '🔔 Push de prueba — BLOX',
    body:  'Si ves esto, las notificaciones funcionan. 🎉',
    tag:   'blox-test',
    url:   '/',
  })

  const results = await Promise.all(rows.map(async (s) => {
    try {
      const res = await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        payload,
      )
      return { endpoint: shorten(s.endpoint), statusCode: res.statusCode, ok: true }
    } catch (err) {
      const statusCode = (err as { statusCode?: number })?.statusCode ?? null
      const body = (err as { body?: string })?.body ?? (err as Error)?.message ?? 'error'
      // 404/410 = suscripción muerta → limpiar
      if (statusCode === 404 || statusCode === 410) {
        await supabase.from('push_subscriptions').delete().eq('id', s.id)
      }
      return { endpoint: shorten(s.endpoint), statusCode, ok: false, error: String(body).slice(0, 200) }
    }
  }))

  const sent = results.filter((r) => r.ok).length
  return NextResponse.json({
    ok: sent > 0,
    sent,
    total: rows.length,
    results,
    hint: sent > 0
      ? 'Enviado. Debería aparecer en tu pantalla en unos segundos.'
      : 'El navegador rechazó el envío. Si el statusCode es 403, las claves VAPID de Vercel no coinciden con las que usó el device al suscribirse (regenerá la suscripción o alineá las claves). 410 = suscripción vencida (se limpió sola).',
  })
}
