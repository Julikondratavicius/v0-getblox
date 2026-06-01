import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

/** Valida que el destino sea una ruta relativa del mismo sitio.
 *  Previene open redirect: rechaza URLs absolutas, protocol-relative (//) y data: */
function isSafeRedirectPath(next: string): boolean {
  return (
    typeof next === 'string' &&
    next.startsWith('/') &&
    !next.startsWith('//') &&
    !next.startsWith('/\\') // backslash bypass
  )
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')

  // next solo se acepta si es una ruta relativa segura; nunca confiar en user input sin validar
  const rawNext = searchParams.get('next')
  const next =
    rawNext && isSafeRedirectPath(rawNext) ? rawNext : '/dashboard'

  if (code) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options),
              )
            } catch {
              // Route handler — ignorar si los headers ya se enviaron
            }
          },
        },
      },
    )

    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        // Upsert seguro: RLS garantiza que solo el usuario puede insertar su propio registro
        const { data: existing } = await supabase
          .from('athletes')
          .select('id, username')
          .eq('user_id', user.id)
          .single()

        if (!existing) {
          await supabase.from('athletes').insert({
            user_id: user.id,
            email: user.email!,
            full_name:
              user.user_metadata?.full_name ??
              user.user_metadata?.name ??
              null,
            avatar_url: user.user_metadata?.avatar_url ?? null,
          })
        }

        const destination = (!existing || !existing.username) ? '/onboarding' : next
        const forwardedHost = request.headers.get('x-forwarded-host')
        const isLocalEnv = process.env.NODE_ENV === 'development'

        if (isLocalEnv) {
          return NextResponse.redirect(`${origin}${destination}`)
        } else if (forwardedHost) {
          return NextResponse.redirect(`https://${forwardedHost}${destination}`)
        } else {
          return NextResponse.redirect(`${origin}${destination}`)
        }
      }

      const forwardedHost = request.headers.get('x-forwarded-host')
      const isLocalEnv = process.env.NODE_ENV === 'development'

      if (isLocalEnv) {
        return NextResponse.redirect(`${origin}${next}`)
      } else if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}${next}`)
      } else {
        return NextResponse.redirect(`${origin}${next}`)
      }
    }
  }

  // En caso de error, siempre a login — nunca exponer detalles al browser
  return NextResponse.redirect(`${origin}/login`)
}
