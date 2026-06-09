'use client'

/**
 * Página para establecer contraseña luego de un invite de Supabase.
 *
 * Flujo:
 * 1. Coach invita al alumno → Supabase envía email con magic link.
 * 2. Alumno hace clic → Supabase redirige a esta URL con #access_token=...&type=invite
 * 3. El cliente Supabase procesa el hash automáticamente → sesión activa.
 * 4. Esta página detecta la sesión y muestra el formulario "Crear contraseña".
 * 5. Alumno ingresa y confirma contraseña → supabase.auth.updateUser({ password })
 * 6. Se vincula el token (claim_client_by_token) y se redirige a la app.
 */

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Eye, EyeOff } from 'lucide-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'

/** Valida que el destino sea una ruta relativa interna. Previene open redirect. */
function safeRedirectPath(raw: string | null): string {
  if (!raw) return '/'
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return '/'
  try {
    const u = new URL(raw, 'https://placeholder.local')
    if (u.hostname !== 'placeholder.local') return '/'
  } catch {
    return '/'
  }
  return raw
}

function SetPasswordInner() {
  const router = useRouter()
  const params = useSearchParams()
  const next = safeRedirectPath(params.get('next'))

  const [ready, setReady]           = useState(false)
  const [expired, setExpired]       = useState(false)
  const [password, setPassword]     = useState('')
  const [confirm, setConfirm]       = useState('')
  const [showPass, setShowPass]     = useState(false)
  const [saving, setSaving]         = useState(false)
  const [error, setError]           = useState<string | null>(null)
  const [userName, setUserName]     = useState<string | null>(null)

  const supabase = createBrowserSupabase()

  useEffect(() => {
    // Detectar si el link venció (Supabase manda el error en el hash de la URL)
    if (typeof window !== 'undefined') {
      const hash = window.location.hash
      if (hash.includes('error=access_denied') || hash.includes('error_code=otp_expired')) {
        setExpired(true)
        return
      }
    }

    // Esperar a que Supabase procese el hash y establezca la sesión.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === 'SIGNED_IN' || event === 'USER_UPDATED') && session) {
        setUserName(session.user.user_metadata?.full_name as string | null ?? null)
        setReady(true)
      }
    })

    // Si ya hay sesión activa (hash ya procesado antes de que el efecto corra)
    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setUserName(session.user.user_metadata?.full_name as string | null ?? null)
        setReady(true)
      }
    })

    // Timeout: si en 10s no hay sesión ni error, probablemente el link no era válido
    const timeout = setTimeout(() => {
      setExpired(true)
    }, 10_000)

    return () => {
      subscription.unsubscribe()
      clearTimeout(timeout)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres')
      return
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden')
      return
    }
    setSaving(true)
    setError(null)

    const { error: updateError } = await supabase.auth.updateUser({ password })
    if (updateError) {
      setError('No se pudo guardar la contraseña. Intentá de nuevo.')
      setSaving(false)
      return
    }

    // Vincular el cliente con este usuario (por si user_id estaba vacío)
    const token = next.match(/\/c\/([^/]+)/)?.[1]
    if (token) {
      await supabase.rpc('claim_client_by_token', { p_token: token })
    }

    router.replace(next)
  }

  const firstName = userName?.split(' ')[0]

  // ── Link vencido ──────────────────────────────────────────────────────────────
  if (expired) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center px-5"
        style={{
          background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)',
          fontFamily: "'Satoshi', system-ui, sans-serif",
        }}
      >
        <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-xl">
          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-2xl bg-[#fff7ed]">
            <span className="text-3xl">⏰</span>
          </div>
          <p className="text-[20px] font-bold text-[#302f2b]">Este link venció</p>
          <p className="mt-2 text-[14px] leading-relaxed text-[#8f8e8b]">
            Los links de invitación son válidos por 24 horas.
            Pedile a tu entrenador que te reenvíe la invitación.
          </p>
          <div className="mt-6 rounded-xl bg-[#fafaf8] px-4 py-3 text-left">
            <p className="text-[12px] font-semibold text-[#302f2b]">¿Ya tenés contraseña?</p>
            <p className="mt-0.5 text-[12px] text-[#8f8e8b]">
              Si ya creaste tu cuenta antes, podés ingresar desde el link de tu app directamente.
            </p>
          </div>
        </div>
      </div>
    )
  }

  // ── Verificando sesión ────────────────────────────────────────────────────────
  if (!ready) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-4"
        style={{ background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)' }}
      >
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
        <p className="text-[13px] font-semibold text-white/40">Verificando tu acceso…</p>
      </div>
    )
  }

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-4 pb-10 pt-16"
      style={{
        background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)',
        fontFamily: "'Satoshi', system-ui, sans-serif",
      }}
    >
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
          <span className="text-2xl font-black text-white">B</span>
        </div>
        {firstName ? (
          <>
            <p className="text-[24px] font-bold text-white">Hola, {firstName}! 👋</p>
            <p className="mt-1 max-w-xs text-[13px] text-white/60">
              Creá tu contraseña para acceder a tu plan de entrenamiento.
            </p>
          </>
        ) : (
          <>
            <p className="text-[22px] font-bold text-white">Crear contraseña</p>
            <p className="mt-1 max-w-xs text-[13px] text-white/60">
              Elegí una contraseña para acceder a tu app.
            </p>
          </>
        )}
      </div>

      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {/* Contraseña */}
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-[#302f2b]">
              Contraseña
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(null) }}
                placeholder="Mínimo 6 caracteres"
                autoComplete="new-password"
                className="h-11 w-full rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 pr-11 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8f8e8b]"
              >
                {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {/* Confirmar */}
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-[#302f2b]">
              Confirmar contraseña
            </label>
            <input
              type={showPass ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => { setConfirm(e.target.value); setError(null) }}
              placeholder="Repetí la contraseña"
              autoComplete="new-password"
              className="h-11 w-full rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-2.5 text-[13px] text-red-600">{error}</p>
          )}

          <button
            type="submit"
            disabled={saving || !password || !confirm}
            className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2a6b4a] text-[15px] font-bold text-white transition-opacity disabled:opacity-60"
          >
            {saving ? (
              <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : 'Guardar y entrar →'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default function SetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div
          className="flex min-h-screen items-center justify-center"
          style={{ background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)' }}
        >
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
        </div>
      }
    >
      <SetPasswordInner />
    </Suspense>
  )
}
