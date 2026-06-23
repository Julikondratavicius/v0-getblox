'use client'

/**
 * set-password/page.tsx
 *
 * Flujo:
 * 1. Coach invita → alumno recibe email → clickea link
 * 2. Supabase verifica OTP → redirige acá con #access_token=...&type=invite
 * 3. Esta página extrae los tokens del hash ANTES de que Supabase los borre
 * 4. Llama setSession() explícitamente → sesión establecida
 * 5. Muestra formulario "Crear contraseña" con contexto del coach
 * 6. Alumno guarda → updateUser({ password }) + claim_client_by_token → /c/{token}
 *
 * Problema resuelto:
 *   El cliente Supabase (detectSessionInUrl: true) procesa y limpia el hash
 *   con history.replaceState() ANTES de que el useEffect pueda leerlo.
 *   Solución: capturar el hash a nivel de módulo, que corre al cargar el JS,
 *   antes de que React o Supabase toquen la URL.
 */

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Eye, EyeOff } from 'lucide-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'

// ── Capturar hash ANTES de que Supabase lo elimine ───────────────────────────
const INITIAL_HASH = typeof window !== 'undefined' ? window.location.hash : ''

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

  const [ready, setReady]               = useState(false)
  const [expired, setExpired]           = useState(false)
  const [password, setPassword]         = useState('')
  const [confirm, setConfirm]           = useState('')
  const [showPass, setShowPass]         = useState(false)
  const [saving, setSaving]             = useState(false)
  const [error, setError]               = useState<string | null>(null)
  const [athleteFirstName, setAthleteFirstName] = useState<string | null>(null)
  const [coachFirstName, setCoachFirstName]     = useState<string | null>(null)

  const supabase = createBrowserSupabase()

  async function fetchCoachName(session: { user: { id: string } }) {
    const token = next.match(/\/c\/([^/]+)/)?.[1]
    if (!token || !session.user.id) return
    try {
      // Por RPC (resuelve clients+trainers por token, seguro bajo RLS). Fallback
      // al query directo si el RPC aún no está desplegado. Es cosmético: si todo
      // falla, el form se muestra sin el nombre del coach.
      const { data: rpcName, error: rpcErr } = await supabase.rpc('get_coach_name_by_client_token', { p_token: token })
      const rpcMissing = !!rpcErr && /get_coach_name_by_client_token|PGRST202|does not exist|Could not find the function/i.test(rpcErr.message ?? '')

      let fullName: string | null = null
      if (rpcMissing) {
        const { data } = await supabase
          .from('clients')
          .select('trainers(name)')
          .eq('client_token', token)
          .maybeSingle()
        fullName = (data?.trainers as { name?: string } | null)?.name ?? null
      } else {
        fullName = typeof rpcName === 'string' ? rpcName : null
      }

      if (fullName?.trim()) {
        setCoachFirstName(fullName.trim().split(/\s+/)[0] ?? null)
      }
    } catch { /* no-op — se muestra el form sin el nombre del coach */ }
  }

  useEffect(() => {
    if (
      INITIAL_HASH.includes('error=access_denied') ||
      INITIAL_HASH.includes('otp_expired')
    ) {
      setExpired(true)
      return
    }

    const hashParams   = new URLSearchParams(INITIAL_HASH.replace(/^#/, ''))
    const accessToken  = hashParams.get('access_token')
    const refreshToken = hashParams.get('refresh_token')

    if (accessToken && refreshToken) {
      void supabase.auth
        .setSession({ access_token: accessToken, refresh_token: refreshToken })
        .then(({ data: { session }, error: sessionErr }) => {
          if (sessionErr || !session) { setExpired(true); return }
          const fullName =
            (session.user.user_metadata?.full_name as string | null) ??
            session.user.email?.split('@')[0] ?? null
          setAthleteFirstName(fullName?.trim().split(/\s+/)[0] ?? null)
          setReady(true)
          void fetchCoachName(session)
        })
      return
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (
          session &&
          (event === 'SIGNED_IN' || event === 'USER_UPDATED' || event === 'INITIAL_SESSION')
        ) {
          const fullName =
            (session.user.user_metadata?.full_name as string | null) ??
            session.user.email?.split('@')[0] ?? null
          setAthleteFirstName(fullName?.trim().split(/\s+/)[0] ?? null)
          setReady(true)
          void fetchCoachName(session)
        }
      },
    )

    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        const fullName =
          (session.user.user_metadata?.full_name as string | null) ??
          session.user.email?.split('@')[0] ?? null
        setAthleteFirstName(fullName?.trim().split(/\s+/)[0] ?? null)
        setReady(true)
        void fetchCoachName(session)
      }
    })

    const timeout = setTimeout(() => setExpired(true), 30_000)
    return () => { subscription.unsubscribe(); clearTimeout(timeout) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres'); return }
    if (password !== confirm) { setError('Las contraseñas no coinciden'); return }
    setSaving(true)
    setError(null)

    // Verificar que la sesión sigue activa antes de intentar updateUser
    const { data: { session: currentSession } } = await supabase.auth.getSession()
    if (!currentSession) {
      setError('Tu sesión venció. Pedile a tu entrenador que reenvíe la invitación.')
      setSaving(false)
      return
    }

    const { error: updateError } = await supabase.auth.updateUser({ password })
    if (updateError) {
      console.error('[set-password] updateUser error:', updateError.message, updateError)
      if (
        updateError.message.toLowerCase().includes('session') ||
        updateError.message.toLowerCase().includes('token') ||
        updateError.message.toLowerCase().includes('expired')
      ) {
        setError('Tu sesión venció. Pedile a tu entrenador que reenvíe la invitación.')
      } else {
        setError(`No se pudo guardar la contraseña: ${updateError.message}`)
      }
      setSaving(false)
      return
    }

    const token = next.match(/\/c\/([^/]+)/)?.[1]
    if (token) await supabase.rpc('claim_client_by_token', { p_token: token })

    router.replace(next)
  }

  const BG = {
    background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)',
    fontFamily: "'DM Sans', system-ui, sans-serif",
  } as const

  // ── Link vencido ──────────────────────────────────────────────────────────
  if (expired) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-5" style={BG}>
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

  // ── Verificando sesión ────────────────────────────────────────────────────
  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4" style={BG}>
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
        <p className="text-[13px] font-semibold text-white/40">Verificando tu acceso…</p>
      </div>
    )
  }

  // ── Formulario crear contraseña ───────────────────────────────────────────
  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-4 pb-10 pt-12"
      style={BG}
    >
      <div className="w-full max-w-sm">

        {/* ── Card del coach ─────────────────────────────────────────────── */}
        {coachFirstName && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur-sm">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#72e0a0]/20 text-[15px] font-bold text-[#72e0a0]">
              {coachFirstName[0]?.toUpperCase()}
            </span>
            <p className="text-[14px] font-medium leading-tight text-white/90">
              <span className="font-bold">{coachFirstName}</span>{' '}
              te invitó a BLOX
            </p>
          </div>
        )}

        {/* ── Greeting ───────────────────────────────────────────────────── */}
        <div className="mb-6 text-center">
          {athleteFirstName ? (
            <>
              <p className="text-[26px] font-bold text-white">Hola, {athleteFirstName}! 👋</p>
              <p className="mt-1.5 text-[14px] leading-relaxed text-white/60">
                {coachFirstName
                  ? <>{coachFirstName} preparó tu plan de entrenamiento.<br />Creá tu acceso para verlo.</>
                  : <>Creá tu acceso para ver tu plan de entrenamiento.</>
                }
              </p>
            </>
          ) : (
            <>
              <p className="text-[22px] font-bold text-white">Crear acceso</p>
              <p className="mt-1.5 text-[14px] text-white/60">
                Elegí una contraseña para ver tu plan.
              </p>
            </>
          )}
        </div>

        {/* ── Form card ──────────────────────────────────────────────────── */}
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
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
                  aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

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
              {saving
                ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                : 'Guardar y entrar →'
              }
            </button>
          </form>
        </div>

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
