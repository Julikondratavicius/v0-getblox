'use client'

import * as React from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { BloxLogoLink } from '@/components/blox-logo-link'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { CoachProvider } from '@/components/blox-admin/coach-context'

type Mode = 'login' | 'register'

type AuthState =
  | { kind: 'loading' }
  | { kind: 'unauthenticated' }
  | { kind: 'authenticated'; trainerId: string; email: string }

export function BloxAdminAccessGate({ children }: { children: React.ReactNode }) {
  const [authState, setAuthState] = React.useState<AuthState>({ kind: 'loading' })
  const [mode, setMode] = React.useState<Mode>('login')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [showPass, setShowPass] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [pendingConfirm, setPendingConfirm] = React.useState(false)

  // Instancia estable — se crea una sola vez
  const supabase = React.useMemo(() => createBrowserSupabase(), [])

  // Verificar sesión al montar + escuchar cambios
  React.useEffect(() => {
    // Sesión inicial
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setAuthState({
          kind: 'authenticated',
          trainerId: session.user.id,
          email: session.user.email ?? '',
        })
      } else {
        setAuthState({ kind: 'unauthenticated' })
      }
    })

    // Escuchar cambios de auth (login / logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setAuthState({
          kind: 'authenticated',
          trainerId: session.user.id,
          email: session.user.email ?? '',
        })
      } else {
        setAuthState({ kind: 'unauthenticated' })
      }
    })

    return () => subscription.unsubscribe()
  }, [supabase])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password.trim() || submitting) return
    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres')
      return
    }

    setSubmitting(true)
    setError(null)

    if (mode === 'register') {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(window.location.pathname)}`,
        },
      })

      if (authError) {
        const msg = authError.message.toLowerCase()
        setError(
          msg.includes('already registered') || msg.includes('already exists') || msg.includes('email address is already')
            ? 'Ya existe una cuenta con ese email. Iniciá sesión.'
            : 'Error al crear la cuenta. Intentá de nuevo.',
        )
        setSubmitting(false)
        return
      }

      // Detección de email duplicado: Supabase devuelve identities vacío cuando
      // el email ya existe pero la confirmación está habilitada
      if (authData.user && (authData.user.identities?.length ?? 0) === 0) {
        setError('Ya existe una cuenta con ese email. Iniciá sesión.')
        setSubmitting(false)
        return
      }

      // Si Supabase requiere confirmación de email (sin sesión inmediata)
      if (!authData.session) {
        setPendingConfirm(true)
        setSubmitting(false)
        return
      }

      // Sesión inmediata — registrar perfil en trainers
      if (authData.user) {
        await supabase
          .from('trainers')
          .upsert(
            { id: authData.user.id, email: authData.user.email ?? '', name: '' },
            { onConflict: 'id', ignoreDuplicates: true },
          )
      }
      // onAuthStateChange dispara el cambio de estado
    } else {
      const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      })

      if (loginError) {
        setError('Email o contraseña incorrectos')
        setSubmitting(false)
        return
      }

      // Asegurar que el perfil existe en trainers (coach ya registrado)
      if (loginData.user) {
        await supabase
          .from('trainers')
          .upsert(
            { id: loginData.user.id, email: loginData.user.email ?? '', name: '' },
            { onConflict: 'id', ignoreDuplicates: true },
          )
      }
      // onAuthStateChange dispara el cambio de estado
    }

    setSubmitting(false)
  }

  const font = { fontFamily: "'Satoshi', system-ui, sans-serif" } as const

  // ── Cargando sesión ────────────────────────────────────────────────────────
  if (authState.kind === 'loading') {
    return (
      <div
        className="blox-admin flex min-h-screen items-center justify-center bg-[#fafaf8]"
        style={font}
      />
    )
  }

  // ── Autenticado → renderizar panel ─────────────────────────────────────────
  if (authState.kind === 'authenticated') {
    return (
      <CoachProvider trainerId={authState.trainerId} email={authState.email}>
        {children}
      </CoachProvider>
    )
  }

  // ── Email pendiente de confirmación ────────────────────────────────────────
  if (pendingConfirm) {
    return (
      <div
        className="blox-admin flex min-h-screen items-center justify-center bg-[#fafaf8] px-4"
        style={font}
      >
        <div className="w-full max-w-[400px] rounded-2xl border border-[#edece7] bg-white p-8 text-center">
          <p className="text-4xl">📬</p>
          <p className="mt-4 text-[17px] font-bold text-[#302f2b]">Revisá tu email</p>
          <p className="mt-2 text-sm text-[#8f8e8b]">
            Te mandamos un link para confirmar tu cuenta. Hacé clic ahí y vas a quedar logueado automáticamente.
          </p>
          <button
            type="button"
            onClick={() => { setPendingConfirm(false); setMode('login') }}
            className="mt-6 text-sm font-medium text-[#2a6b4a] underline-offset-2 hover:underline"
          >
            Volver al inicio de sesión
          </button>
        </div>
      </div>
    )
  }

  // ── Sin sesión → formulario ────────────────────────────────────────────────
  return (
    <div
      className="blox-admin flex min-h-screen items-center justify-center bg-[#fafaf8] px-4"
      style={font}
    >
      <div className="w-full max-w-[400px] rounded-2xl border border-[#edece7] bg-white p-8">
        {/* Logo */}
        <div className="mb-6 flex justify-center">
          <BloxLogoLink href="/" widthPx={120} className="justify-center" />
        </div>

        <p className="mb-5 text-center text-[15px] font-semibold text-[#302f2b]">Panel Blox</p>

        {/* Toggle tabs */}
        <div className="mb-5 flex gap-1 rounded-xl bg-[#f3f4f2] p-1">
          {(['register', 'login'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => { setMode(m); setError(null) }}
              className="flex-1 rounded-lg py-2 text-[13px] font-semibold transition-all"
              style={{
                backgroundColor: mode === m ? '#ffffff' : 'transparent',
                color: mode === m ? '#302f2b' : '#8f8e8b',
                boxShadow: mode === m ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              {m === 'register' ? 'Crear cuenta' : 'Ya tengo cuenta'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {/* Email */}
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-[#302f2b]">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(null) }}
              placeholder="tu@email.com"
              autoComplete="email"
              required
              className="h-11 w-full rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
            />
          </div>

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
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
                minLength={6}
                className="h-11 w-full rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 pr-11 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8f8e8b] hover:text-[#302f2b]"
                aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                tabIndex={-1}
              >
                {showPass ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <p className="text-[13px] text-red-600" role="alert">
              {error}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting || !email.trim() || !password.trim()}
            className="mt-1 h-11 w-full rounded-xl bg-[#2a6b4a] text-[15px] font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-50"
          >
            {submitting
              ? mode === 'register' ? 'Creando cuenta…' : 'Iniciando…'
              : mode === 'register' ? 'Crear cuenta' : 'Ingresar'}
          </button>
        </form>
      </div>
    </div>
  )
}
