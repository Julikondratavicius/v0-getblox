/**
 * POST /api/push/subscribe
 *   Guarda la suscripcion Web Push del usuario logueado o del client_token.
 *   Body: { subscription: { endpoint, keys: { p256dh, auth } }, client_token?, user_agent? }
 *
 * DELETE /api/push/subscribe
 *   Borra una suscripcion por endpoint (al desactivar).
 *   Body: { endpoint: string, client_token?: string }
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

function getAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  )
}

type SubscribeBody = {
  subscription?: { endpoint?: string; keys?: { p256dh?: string; auth?: string } }
  client_token?: string
  user_agent?: string
}

async function resolveUserId(
  supabase: ReturnType<typeof getAdmin>,
  req: NextRequest,
  clientToken?: string,
) {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (token) {
    const { data: { user }, error } = await supabase.auth.getUser(token)
    if (!error && user) return user.id
  }

  if (clientToken) {
    const { data: client } = await supabase
      .from('clients')
      .select('user_id')
      .eq('client_token', clientToken)
      .maybeSingle()

    const userId = (client as { user_id?: string | null } | null)?.user_id
    if (userId) return userId
  }

  return null
}

export async function POST(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const body = await req.json() as SubscribeBody
    const userId = await resolveUserId(supabase, req, body.client_token)
    if (!userId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    const sub = body.subscription
    if (!sub?.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) {
      return NextResponse.json({ error: 'Suscripcion invalida' }, { status: 400 })
    }

    const { error } = await supabase
      .from('push_subscriptions')
      .upsert(
        {
          user_id:    userId,
          endpoint:   sub.endpoint,
          p256dh:     sub.keys.p256dh,
          auth:       sub.keys.auth,
          user_agent: body.user_agent ?? null,
        },
        { onConflict: 'endpoint' },
      )

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[push/subscribe POST]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const supabase = getAdmin()
    const body = await req.json() as { endpoint?: string; client_token?: string }
    const userId = await resolveUserId(supabase, req, body.client_token)
    if (!userId) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

    if (!body.endpoint) return NextResponse.json({ error: 'endpoint requerido' }, { status: 400 })

    const { error } = await supabase
      .from('push_subscriptions')
      .delete()
      .eq('user_id', userId)
      .eq('endpoint', body.endpoint)

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[push/subscribe DELETE]', err)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
