'use client'

/**
 * Página de callback para la confirmación de email de Supabase.
 *
 * Flujo:
 * 1. El usuario hace clic en el link del email de confirmación.
 * 2. Supabase redirige a esta URL con los tokens en el hash (#access_token=...).
 * 3. El cliente de Supabase detecta automáticamente los tokens del hash y crea la sesión.
 * 4. Esta página espera el evento SIGNED_IN y luego redirige al alumno a su app (/c/[token]).
 *
 * La URL que hay que agregar en Supabase Dashboard → Authentication → URL Configuration → Redirect URLs:
 *   https://www.getblox.io/auth/confirm
 */

import { useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { AUTH_NEXT_KEY } from '@/components/auth-hash-handler'

function ConfirmInner() {
  const router = useRouter()
  const params = useSearchParams()

  useEffect(() => {
    const supabase = createBrowserSupabase()
    // Destino: query param ?next= o fallback a localStorage o raíz
    const next = params.get('next') ?? localStorage.getItem(AUTH_NEXT_KEY) ?? '/'

    // El cliente de Supabase con detectSessionInUrl: true (default) procesa
    // automáticamente los tokens del hash al inicializarse.
    // Escuchamos el evento para saber cuando la sesión está lista.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session) {
        localStorage.removeItem(AUTH_NEXT_KEY)
        router.replace(next)
      }
    })

    // Si por alguna razón ya hay sesión (hash ya procesado), redirigir directo
    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        localStorage.removeItem(AUTH_NEXT_KEY)
        router.replace(next)
      }
    })

    return () => subscription.unsubscribe()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#fafaf8]">
      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
      <p className="text-[14px] text-[#8f8e8b]">Confirmando tu cuenta…</p>
    </div>
  )
}

export default function AuthConfirmPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#fafaf8]">
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
        </div>
      }
    >
      <ConfirmInner />
    </Suspense>
  )
}
