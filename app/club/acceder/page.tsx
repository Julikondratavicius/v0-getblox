'use client'

/**
 * /club/acceder — Login del staff del club (email + contraseña).
 *
 * Separado de /blox/admin/login (que es para coaches con plan free/pro).
 * Después del login redirige a ?next= o a /club.
 *
 * Incluye flujo de recuperación de contraseña vía OTP:
 * forgot → enviar código OTP al email → ingresar código + nueva contraseña
 */

import Image from 'next/image'
import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEquipoSession } from '@/components/equipo/use-equipo-session'
import { Loader2, Eye, EyeOff, ArrowLeft } from 'lucide-react'

const BG: React.CSSProperties = {
  background: 'linear-gradient(160deg, #061209 0%, #0c1e14 45%, #122819 100%)',
  fontFamily: "'DM Sans', system-ui, sans-serif",
  minHeight:  '100svh',
}

const CARD: React.CSSProperties = {
  background:     'linear-gradient(160deg, rgba(255,255,255,0.055) 0%, rgba(255,255,255,0.025) 100%)',
  border:         '1px solid rgba(255,255,255,0.09)',
  boxShadow:      '0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)',
  backdropFilter: 'blur(20px)',
}

const INPUT_STYLE: React.CSSProperties = {
  background: 'rgba(255,255,255,0.06)',
  border:     '1px solid rgba(255,255,255,0.1)',
}

const BTN_STYLE: React.CSSProperties = {
  background: 'linear-gradient(135deg, #3db870 0%, #2a6b4a 100%)',
  boxShadow:  '0 4px 20px rgba(61,184,112,0.25)',
}

type View = 'login' | 'forgot' | 'reset'

function AccederInner() {
  const searchParams = useSearchParams()
  const router       = useRouter()
  const { supabase, session, ready } = useEquipoSession()

  const next = searchParams.get('next') ?? '/club'

  // ── Login state ──────────────────────────────────────────────────────
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [showPwd,  setShowPwd]  = useState(false)

  // ── Recovery state ───────────────────────────────────────────────────
  const [view,        setView]        = useState<View>('login')
  const [resetEmail,  setResetEmail]  = useState('')
  const [otpCode,     setOtpCode]     = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [showNewPwd,  setShowNewPwd]  = useState(false)

  // ── Shared ───────────────────────────────────────────────────────────
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState<string | null>(null)
  const [info,    setInfo]    = useState<string | null>(null)

  // Si ya hay sesión activa → redirigir directo
  useEffect(() => {
    if (ready && session?.user) {
      router.replace(next)
    }
  }, [ready, session, router, next])

  // ── Handlers ─────────────────────────────────────────────────────────

  async function handleLogin() {
    const trimmed = email.trim().toLowerCase()
    if (!trimmed || !password) return
    setLoading(true)
    setError(null)
    const { error: authErr } = await supabase.auth.signInWithPassword({
      email:    trimmed,
      password,
    })
    setLoading(false)
    if (authErr) {
      setError('Email o contraseña incorrectos. Revisalos e intentá de nuevo.')
      return
    }
    router.replace(next)
  }

  async function handleSendOtp() {
    const trimmed = resetEmail.trim().toLowerCase()
    if (!trimmed) return
    setLoading(true)
    setError(null)
    setInfo(null)
    // shouldCreateUser: false — solo enviar OTP a cuentas existentes
    await supabase.auth.signInWithOtp({
      email:   trimmed,
      options: { shouldCreateUser: false },
    })
    setLoading(false)
    // Siempre avanzar (no revelar si el email existe o no)
    setView('reset')
    setInfo('Si el email está registrado, vas a recibir un código en tu casilla.')
  }

  async function handleResetPassword() {
    if (otpCode.trim().length < 6 || newPassword.length < 6) return
    setLoading(true)
    setError(null)
    setInfo(null)

    const { error: verifyErr } = await supabase.auth.verifyOtp({
      email: resetEmail.trim().toLowerCase(),
      token: otpCode.trim(),
      type:  'email',
    })

    if (verifyErr) {
      setLoading(false)
      setError('Código incorrecto o vencido. Revisá el email e intentá de nuevo.')
      return
    }

    const { error: updateErr } = await supabase.auth.updateUser({ password: newPassword })
    setLoading(false)

    if (updateErr) {
      setError('No se pudo actualizar la contraseña: ' + updateErr.message)
      return
    }

    // Contraseña actualizada y sesión activa → redirigir al panel
    router.replace(next)
  }

  function goBack() {
    setView('login')
    setError(null)
    setInfo(null)
    setOtpCode('')
    setNewPassword('')
    setResetEmail('')
  }

  // ── Loading / redirect ────────────────────────────────────────────────
  if (!ready || session?.user) {
    return (
      <div style={BG} className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-7 animate-spin text-[#72e0a0]" />
      </div>
    )
  }

  // ── Render ────────────────────────────────────────────────────────────
  return (
    <div style={BG} className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      {/* Logo */}
      <a href="https://getblox.io" className="mb-6 block">
        <Image
          src="/logo-blox.svg"
          alt="Blox"
          width={80}
          height={37}
          priority
          className="h-auto opacity-90 brightness-0 invert"
        />
      </a>

      {/* Card */}
      <div className="w-full max-w-[380px] rounded-3xl px-6 py-7" style={CARD}>

        {/* ── VIEW: LOGIN ─────────────────────────────────────────────── */}
        {view === 'login' && (
          <>
            <h1 className="mb-1 text-[22px] font-black text-white">Acceder al panel</h1>
            <p className="mb-6 text-[13px] text-white/40">Panel de club · BLOX</p>

            <label className="mb-1 block text-[11px] font-bold uppercase tracking-[0.1em] text-white/35">
              Email
            </label>
            <input
              type="email"
              placeholder="tu@email.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(null) }}
              onKeyDown={(e) => e.key === 'Enter' && void handleLogin()}
              className="mb-3 w-full rounded-xl px-4 py-3 text-[14px] text-white placeholder:text-white/25 focus:outline-none"
              style={INPUT_STYLE}
              autoFocus
              autoComplete="email"
            />

            <label className="mb-1 block text-[11px] font-bold uppercase tracking-[0.1em] text-white/35">
              Contraseña
            </label>
            <div className="relative mb-1">
              <input
                type={showPwd ? 'text' : 'password'}
                placeholder="Tu contraseña"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(null) }}
                onKeyDown={(e) => e.key === 'Enter' && void handleLogin()}
                className="w-full rounded-xl px-4 py-3 pr-11 text-[14px] text-white placeholder:text-white/25 focus:outline-none"
                style={INPUT_STYLE}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60"
              >
                {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>

            <button
              type="button"
              onClick={() => { setView('forgot'); setResetEmail(email.trim()); setError(null) }}
              className="mb-4 block text-right text-[12px] font-semibold text-[#72e0a0]/70 hover:text-[#72e0a0] transition-colors"
            >
              ¿Olvidaste tu contraseña?
            </button>

            {error && (
              <p className="mb-3 rounded-lg px-3 py-2 text-[12px] text-[#f87171]"
                 style={{ background: 'rgba(248,113,113,0.08)' }}>
                {error}
              </p>
            )}

            <button
              onClick={() => void handleLogin()}
              disabled={loading || !email || !password}
              className="w-full rounded-full py-3.5 text-[15px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              style={BTN_STYLE}
            >
              {loading ? <Loader2 className="mx-auto size-5 animate-spin" /> : 'Ingresar al panel'}
            </button>
          </>
        )}

        {/* ── VIEW: FORGOT — ingresar email ────────────────────────────── */}
        {view === 'forgot' && (
          <>
            <button
              onClick={goBack}
              className="mb-4 flex items-center gap-1.5 text-[12px] font-semibold text-white/40 hover:text-white/70 transition-colors"
            >
              <ArrowLeft className="size-3.5" /> Volver al login
            </button>

            <h1 className="mb-1 text-[22px] font-black text-white">Recuperar contraseña</h1>
            <p className="mb-6 text-[13px] text-white/40">
              Ingresá tu email y te enviamos un código de 6 dígitos.
            </p>

            <label className="mb-1 block text-[11px] font-bold uppercase tracking-[0.1em] text-white/35">
              Email
            </label>
            <input
              type="email"
              placeholder="tu@email.com"
              value={resetEmail}
              onChange={(e) => { setResetEmail(e.target.value); setError(null) }}
              onKeyDown={(e) => e.key === 'Enter' && void handleSendOtp()}
              className="mb-4 w-full rounded-xl px-4 py-3 text-[14px] text-white placeholder:text-white/25 focus:outline-none"
              style={INPUT_STYLE}
              autoFocus
              autoComplete="email"
            />

            {error && (
              <p className="mb-3 rounded-lg px-3 py-2 text-[12px] text-[#f87171]"
                 style={{ background: 'rgba(248,113,113,0.08)' }}>
                {error}
              </p>
            )}

            <button
              onClick={() => void handleSendOtp()}
              disabled={loading || !resetEmail.trim()}
              className="w-full rounded-full py-3.5 text-[15px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              style={BTN_STYLE}
            >
              {loading ? <Loader2 className="mx-auto size-5 animate-spin" /> : 'Enviar código'}
            </button>
          </>
        )}

        {/* ── VIEW: RESET — ingresar OTP + nueva contraseña ────────────── */}
        {view === 'reset' && (
          <>
            <button
              onClick={() => { setView('forgot'); setError(null); setInfo(null) }}
              className="mb-4 flex items-center gap-1.5 text-[12px] font-semibold text-white/40 hover:text-white/70 transition-colors"
            >
              <ArrowLeft className="size-3.5" /> Cambiar email
            </button>

            <h1 className="mb-1 text-[22px] font-black text-white">Nueva contraseña</h1>
            <p className="mb-1 text-[13px] text-white/40">
              Revisá tu casilla y copiá el código de 6 dígitos.
            </p>
            <p className="mb-5 text-[12px] font-semibold text-[#72e0a0]/80">
              {resetEmail}
            </p>

            {info && (
              <p className="mb-4 rounded-lg px-3 py-2 text-[12px] text-[#72e0a0]"
                 style={{ background: 'rgba(114,224,160,0.08)' }}>
                {info}
              </p>
            )}

            <label className="mb-1 block text-[11px] font-bold uppercase tracking-[0.1em] text-white/35">
              Código OTP
            </label>
            <input
              type="text"
              inputMode="numeric"
              placeholder="123456"
              maxLength={6}
              value={otpCode}
              onChange={(e) => { setOtpCode(e.target.value.replace(/\D/g, '')); setError(null) }}
              className="mb-3 w-full rounded-xl px-4 py-3 text-center text-[22px] font-black tracking-[0.3em] text-white placeholder:text-white/20 focus:outline-none"
              style={INPUT_STYLE}
              autoFocus
              autoComplete="one-time-code"
            />

            <label className="mb-1 block text-[11px] font-bold uppercase tracking-[0.1em] text-white/35">
              Nueva contraseña
            </label>
            <div className="relative mb-4">
              <input
                type={showNewPwd ? 'text' : 'password'}
                placeholder="Mínimo 6 caracteres"
                value={newPassword}
                onChange={(e) => { setNewPassword(e.target.value); setError(null) }}
                onKeyDown={(e) => e.key === 'Enter' && void handleResetPassword()}
                className="w-full rounded-xl px-4 py-3 pr-11 text-[14px] text-white placeholder:text-white/25 focus:outline-none"
                style={INPUT_STYLE}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowNewPwd((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60"
              >
                {showNewPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>

            {error && (
              <p className="mb-3 rounded-lg px-3 py-2 text-[12px] text-[#f87171]"
                 style={{ background: 'rgba(248,113,113,0.08)' }}>
                {error}
              </p>
            )}

            <button
              onClick={() => void handleResetPassword()}
              disabled={loading || otpCode.length < 6 || newPassword.length < 6}
              className="w-full rounded-full py-3.5 text-[15px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              style={BTN_STYLE}
            >
              {loading ? <Loader2 className="mx-auto size-5 animate-spin" /> : 'Establecer contraseña'}
            </button>

            <button
              type="button"
              onClick={() => void handleSendOtp()}
              disabled={loading}
              className="mt-3 w-full text-center text-[12px] font-semibold text-white/30 hover:text-white/60 transition-colors disabled:opacity-40"
            >
              ¿No recibiste el código? Reenviar
            </button>
          </>
        )}
      </div>

      <p className="mt-8 text-[11px] font-medium tracking-wide text-white/20">
        BLOX · Panel de Club
      </p>
    </div>
  )
}

export default function ClubAccederPage() {
  return (
    <Suspense fallback={
      <div style={BG} className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-7 animate-spin text-[#72e0a0]" />
      </div>
    }>
      <AccederInner />
    </Suspense>
  )
}
