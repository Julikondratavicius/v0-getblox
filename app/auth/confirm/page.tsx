'use client'

import { useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { AUTH_NEXT_KEY } from '@/components/auth-hash-handler'

/** Valida que el destino sea una ruta relativa interna. Previene open redirect. */
function safeRedirectPath(raw: string | null): string {
  if (!raw) return '/'
  // Rechazar URLs absolutas, protocol-relative (//) y backslash bypass (/\)
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return '/'
  // Solo permitir rutas internas razonables (sin saltos de protocolo)
  try {
    // Usar URL API para detectar si tiene host embebido
    const u = new URL(raw, 'https://placeholder.local')
    if (u.hostname !== 'placeholder.local') return '/'
  } catch {
    return '/'
  }
  return raw
}

function ConfirmInner() {
  const router = useRouter()
  const params = useSearchParams()

  useEffect(() => {
    const supabase = createBrowserSupabase()
    // Validar SIEMPRE el next antes de usarlo — nunca confiar en query params sin validar
    const rawNext = params.get('next') ?? localStorage.getItem(AUTH_NEXT_KEY) ?? '/'
    const next = safeRedirectPath(rawNext)

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session) {
        localStorage.removeItem(AUTH_NEXT_KEY)
        router.replace(next)
      }
    })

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
