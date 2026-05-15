'use client'

import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'

type Props = {
  /** token del link compartido por el coach */
  token: string
  /** callback cuando la auth fue exitosa */
  onSuccess: () => void
  /** nombre del cliente cargado por el coach (personaliza la pantalla) */
  clientName?: string
  /** email del cliente cargado por el coach (pre-rellena el campo) */
  clientEmail?: string
}

type Screen = 'login' | 'forgot' | 'forgot-sent'

export function StudentAuthScreen({ token, onSuccess, clientName, clientEmail }: Props) {
  const [screen, setScreen]   = useState<Screen>('login')
  const [email, setEmail]     = useState(clientEmail ?? '')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)

  const supabase = createBrowserSupabase()
  const firstName = clientName?.split(' ')[0]

  // ── Login ──────────────────────────────────────────────────────────────────

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      setError('Completá todos los campos')
      return
    }
    setLoading(true)
    setError(null)

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })

    if (loginError) {
      setError('Email o contraseña incorrectos. Si es tu primera vez, usá "Olvidé mi contraseña" para crear una.')
      setLoading(false)
      return
    }

    // Intentar vincular el token al usuario si aún no está vinculado
    await supabase.rpc('claim_client_by_token', { p_token: token })
    onSuccess()
  }

  // ── Recuperar contraseña ───────────────────────────────────────────────────

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) {
      setError('Ingresá tu email primero')
      return
    }
    setLoading(true)
    setError(null)

    await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(window.location.pathname)}`,
    })

    // Siempre mostrar el mensaje de éxito (no revelar si el email existe)
    setLoading(false)
    setScreen('forgot-sent')
  }

  // ── Pantalla: link enviado ─────────────────────────────────────────────────

  if (screen === 'forgot-sent') {
    return (
      <div
        className="flex min-h-screen items-center justify-center px-4"
        style={{ background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)', fontFamily: "'Satoshi', system-ui, sans-serif" }}
      >
        <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center">
          <p className="text-4xl">📬</p>
          <p className="mt-4 text-[18px] font-bold text-[#302f2b]">Revisá tu email</p>
          <p className="mt-2 text-[14px] leading-relaxed text-[#8f8e8b]">
            Si el email existe, te mandamos un link para crear o restablecer tu contraseña.
          </p>
          <button
            type="button"
            onClick={() => { setScreen('login'); setError(null) }}
            className="mt-6 text-[13px] font-semibold text-[#2a6b4a] underline-offset-2 hover:underline"
          >
            ← Volver al inicio de sesión
          </button>
        </div>
      </div>
    )
  }

  // ── Pantalla: recuperar contraseña ────────────────────────────────────────

  if (screen === 'forgot') {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center px-4 pb-10 pt-16"
        style={{ background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)', fontFamily: "'Satoshi', system-ui, sans-serif" }}
      >
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
            <span className="text-2xl font-black text-white">B</span>
          </div>
          <p className="text-[20px] font-bold text-white">Recuperar acceso</p>
          <p className="mt-1 max-w-xs text-[13px] text-white/60">
            Te mandamos un link a tu email para que puedas crear o restablecer tu contraseña.
          </p>
        </div>

        <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm">
          <form onSubmit={handleForgot} className="flex flex-col gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-[#302f2b]">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(null) }}
                placeholder="tu@email.com"
                autoComplete="email"
                className="h-11 w-full rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-4 py-2.5 text-[13px] text-red-600">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-1 h-12 w-full rounded-xl bg-[#2a6b4a] text-[15px] font-bold text-white transition-opacity disabled:opacity-60"
            >
              {loading ? 'Enviando…' : 'Enviar link →'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => { setScreen('login'); setError(null) }}
            className="mt-4 w-full text-center text-[13px] font-semibold text-[#8f8e8b] hover:text-[#302f2b]"
          >
            ← Volver
          </button>
        </div>
      </div>
    )
  }

  // ── Pantalla principal: login ──────────────────────────────────────────────

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center px-4 pb-10 pt-16"
      style={{ background: 'linear-gradient(160deg, #0c1e14 0%, #1a3829 55%, #2a5240 100%)', fontFamily: "'Satoshi', system-ui, sans-serif" }}
    >
      {/* Header */}
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10">
          <span className="text-2xl font-black text-white">B</span>
        </div>
        {firstName ? (
          <>
            <p className="text-[24px] font-bold text-white">Hola, {firstName}! 👋</p>
            <p className="mt-1 max-w-xs text-[13px] text-white/60">
              Iniciá sesión para ver tu plan personalizado.
            </p>
          </>
        ) : (
          <p className="text-[22px] font-bold text-white">Iniciar sesión</p>
        )}
      </div>

      {/* Card */}
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-sm">
        <form onSubmit={handleLogin} className="flex flex-col gap-3">
          {/* Email */}
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-[#302f2b]">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(null) }}
              placeholder="tu@email.com"
              autoComplete="email"
              className="h-11 w-full rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
            />
            {clientEmail && email === clientEmail && (
              <p className="mt-1 text-[11px] text-[#2a6b4a]">✓ Email registrado por tu entrenador</p>
            )}
          </div>

          {/* Contraseña */}
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-[#302f2b]">Contraseña</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(null) }}
                placeholder="••••••••"
                autoComplete="current-password"
                className="h-11 w-full rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 pr-11 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8f8e8b]"
                tabIndex={-1}
              >
                {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-2.5 text-[13px] text-red-600">{error}</p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2a6b4a] text-[15px] font-bold text-white transition-opacity disabled:opacity-60"
          >
            {loading ? (
              <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : 'Ingresar →'}
          </button>
        </form>

        {/* Olvidé contraseña */}
        <button
          type="button"
          onClick={() => { setScreen('forgot'); setError(null) }}
          className="mt-4 w-full text-center text-[13px] font-semibold text-[#8f8e8b] transition-colors hover:text-[#2a6b4a]"
        >
          ¿Olvidaste tu contraseña?
        </button>
      </div>
    </div>
  )
}
