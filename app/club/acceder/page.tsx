'use client'

/**
 * /club/acceder — Login del staff del club (email + contraseña).
 *
 * Visual unificada con el resto de los paneles BLOX (tarjeta clara sobre
 * #FAFBF8, ver components/blox-admin/blox-admin-access-gate.tsx). La lógica de
 * auth es propia del club: Supabase Auth (equipo session) + recupero por OTP.
 *
 * Flujo de recuperación de contraseña:
 * forgot → POST /api/club/reset-password { action:'send' } → OTP 6 dígitos por Resend
 * reset  → POST /api/club/reset-password { action:'verify' } → actualiza contraseña server-side
 * Sin depender de la config de email de Supabase Auth.
 */

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEquipoSession } from '@/components/equipo/use-equipo-session'
import { IconLoader2 as Loader2, IconEye as Eye, IconEyeOff as EyeOff, IconArrowLeft as ArrowLeft } from '@tabler/icons-react'
import { BloxLogoLink } from '@/components/blox-logo-link'

const FONT = { fontFamily: 'var(--font-dm-sans), system-ui, sans-serif' } as const

const INPUT_CLS =
  'h-11 w-full rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] px-4 text-[14px] text-[#0C0E0C] placeholder:text-[#667069] focus:border-[#2a6b4a] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]'
const BTN_CLS =
  'mt-1 flex h-11 w-full items-center justify-center rounded-xl bg-[var(--admin-btn)] text-[15px] font-semibold text-[var(--admin-btn-fg)] transition-opacity hover:opacity-95 disabled:opacity-50'
const LABEL_CLS = 'mb-1 block text-[12px] font-semibold text-[#0C0E0C]'

type View = 'login' | 'forgot' | 'reset'

function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFBF8]" style={FONT}>
      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#E7EAE6] border-t-[#2a6b4a]" />
    </div>
  )
}

function AccederInner() {
  const searchParams = useSearchParams()
  const router       = useRouter()
  const { supabase, session, ready } = useEquipoSession()

  const next = searchParams.get('next') ?? '/club'

  // ── Login ────────────────────────────────────────────────────────────
  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [showPwd,  setShowPwd]  = useState(false)

  // ── Recovery ─────────────────────────────────────────────────────────
  const [view,        setView]        = useState<View>('login')
  const [resetEmail,  setResetEmail]  = useState('')
  const [otpCode,     setOtpCode]     = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [showNewPwd,  setShowNewPwd]  = useState(false)

  // ── Shared ───────────────────────────────────────────────────────────
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState<string | null>(null)
  const [info,    setInfo]    = useState<string | null>(null)

  useEffect(() => {
    if (ready && session?.user) router.replace(next)
  }, [ready, session, router, next])

  // ── Handlers ─────────────────────────────────────────────────────────

  async function handleLogin() {
    const trimmed = email.trim().toLowerCase()
    if (!trimmed || !password) return
    setLoading(true)
    setError(null)
    const { error: authErr } = await supabase.auth.signInWithPassword({ email: trimmed, password })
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
    const res  = await fetch('/api/club/reset-password', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ action: 'send', email: trimmed }),
    })
    const json = await res.json() as { ok?: boolean; error?: string }
    setLoading(false)
    if (!res.ok || !json.ok) {
      setError(json.error ?? 'No se pudo enviar el código. Intentá de nuevo.')
      return
    }
    setView('reset')
    setInfo('Si el email está registrado, vas a recibir un código en tu casilla en instantes.')
  }

  async function handleVerifyOtp() {
    if (otpCode.trim().length < 6 || newPassword.length < 6) return
    setLoading(true)
    setError(null)
    const res  = await fetch('/api/club/reset-password', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        action:       'verify',
        email:        resetEmail.trim().toLowerCase(),
        token:        otpCode.trim(),
        new_password: newPassword,
      }),
    })
    const json = await res.json() as { ok?: boolean; error?: string }
    setLoading(false)
    if (!res.ok || !json.ok) {
      setError(json.error ?? 'Código incorrecto o vencido. Revisá el email e intentá de nuevo.')
      return
    }
    // Contraseña actualizada — volver al login con mensaje de éxito
    setView('login')
    setInfo('¡Listo! Tu contraseña fue actualizada. Ya podés ingresar.')
    setOtpCode('')
    setNewPassword('')
    setResetEmail('')
  }

  function goToForgot() {
    setView('forgot')
    setResetEmail(email.trim())
    setError(null)
    setInfo(null)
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
  if (!ready || session?.user) return <Loading />

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAFBF8] px-4 py-10" style={FONT}>
      <div className="w-full max-w-[400px] rounded-lg border border-[#E7EAE6] bg-white p-8">

        {/* Logo */}
        <div className="mb-6 flex justify-center">
          <BloxLogoLink href="https://getblox.io" widthPx={120} className="justify-center" />
        </div>

        {/* ── LOGIN ───────────────────────────────────────────────────── */}
        {view === 'login' && (
          <>
            <p className="mb-5 text-center text-[15px] font-semibold text-[#0C0E0C]">Panel de club</p>

            {info && (
              <div className="mb-4 rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3">
                <p className="text-[13px] font-medium text-[#166534]">{info}</p>
              </div>
            )}

            <div className="flex flex-col gap-3">
              <div>
                <label className={LABEL_CLS}>Email</label>
                <input type="email" placeholder="tu@email.com" value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(null) }}
                  onKeyDown={(e) => e.key === 'Enter' && void handleLogin()}
                  className={INPUT_CLS} autoFocus autoComplete="email" />
              </div>

              <div>
                <label className={LABEL_CLS}>Contraseña</label>
                <div className="relative">
                  <input type={showPwd ? 'text' : 'password'} placeholder="Tu contraseña" value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(null) }}
                    onKeyDown={(e) => e.key === 'Enter' && void handleLogin()}
                    className={INPUT_CLS + ' pr-11'} autoComplete="current-password" />
                  <button type="button" onClick={() => setShowPwd((v) => !v)} tabIndex={-1}
                    aria-label={showPwd ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667069] hover:text-[#0C0E0C]">
                    {showPwd ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                  </button>
                </div>
              </div>

              <button type="button" onClick={goToForgot}
                className="-mt-1 self-end text-[12px] font-medium text-[#2a6b4a] underline-offset-2 hover:underline">
                Olvidé mi contraseña
              </button>

              {error && <p className="text-[13px] text-red-600" role="alert">{error}</p>}

              <button onClick={() => void handleLogin()} disabled={loading || !email || !password} className={BTN_CLS}>
                {loading ? <Loader2 className="size-5 animate-spin" /> : 'Ingresar al panel'}
              </button>
            </div>
          </>
        )}

        {/* ── FORGOT ──────────────────────────────────────────────────── */}
        {view === 'forgot' && (
          <>
            <button onClick={goBack}
              className="mb-5 flex items-center gap-1.5 text-[13px] font-medium text-[#667069] transition-colors hover:text-[#0C0E0C]">
              <ArrowLeft className="size-4" /> Volver al inicio de sesión
            </button>

            <h2 className="text-[18px] font-bold text-[#0C0E0C]">Recuperar acceso</h2>
            <p className="mt-1 text-[13px] text-[#667069]">
              Ingresá tu email y te enviamos un código de 6 dígitos.
            </p>

            <div className="mt-5 flex flex-col gap-3">
              <div>
                <label className={LABEL_CLS}>Email</label>
                <input type="email" placeholder="tu@email.com" value={resetEmail}
                  onChange={(e) => { setResetEmail(e.target.value); setError(null) }}
                  onKeyDown={(e) => e.key === 'Enter' && void handleSendOtp()}
                  className={INPUT_CLS} autoFocus autoComplete="email" />
              </div>

              {error && <p className="text-[13px] text-red-600" role="alert">{error}</p>}

              <button onClick={() => void handleSendOtp()} disabled={loading || !resetEmail.trim()} className={BTN_CLS}>
                {loading ? <Loader2 className="size-5 animate-spin" /> : 'Enviar código'}
              </button>
            </div>
          </>
        )}

        {/* ── RESET — OTP + nueva contraseña ──────────────────────────── */}
        {view === 'reset' && (
          <>
            <button onClick={() => { setView('forgot'); setError(null); setInfo(null) }}
              className="mb-5 flex items-center gap-1.5 text-[13px] font-medium text-[#667069] transition-colors hover:text-[#0C0E0C]">
              <ArrowLeft className="size-4" /> Cambiar email
            </button>

            <h2 className="text-[18px] font-bold text-[#0C0E0C]">Nueva contraseña</h2>
            <p className="mt-1 text-[13px] text-[#667069]">
              Revisá tu casilla y copiá el código de 6 dígitos que enviamos a{' '}
              <span className="font-semibold text-[#0C0E0C]">{resetEmail}</span>.
            </p>

            {info && (
              <div className="mt-4 rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] px-4 py-3">
                <p className="text-[13px] font-medium text-[#166534]">{info}</p>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-3">
              <div>
                <label className={LABEL_CLS}>Código de verificación</label>
                <input
                  type="text" inputMode="numeric" placeholder="123456" maxLength={6}
                  value={otpCode}
                  onChange={(e) => { setOtpCode(e.target.value.replace(/\D/g, '')); setError(null) }}
                  className={INPUT_CLS + ' text-center text-[20px] font-bold tracking-[0.3em]'}
                  autoFocus autoComplete="one-time-code" />
              </div>

              <div>
                <label className={LABEL_CLS}>Nueva contraseña</label>
                <div className="relative">
                  <input type={showNewPwd ? 'text' : 'password'} placeholder="Mínimo 6 caracteres"
                    value={newPassword}
                    onChange={(e) => { setNewPassword(e.target.value); setError(null) }}
                    onKeyDown={(e) => e.key === 'Enter' && void handleVerifyOtp()}
                    className={INPUT_CLS + ' pr-11'} autoComplete="new-password" />
                  <button type="button" onClick={() => setShowNewPwd((v) => !v)} tabIndex={-1}
                    aria-label={showNewPwd ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667069] hover:text-[#0C0E0C]">
                    {showNewPwd ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                  </button>
                </div>
              </div>

              {error && <p className="text-[13px] text-red-600" role="alert">{error}</p>}

              <button onClick={() => void handleVerifyOtp()}
                disabled={loading || otpCode.length < 6 || newPassword.length < 6} className={BTN_CLS}>
                {loading ? <Loader2 className="size-5 animate-spin" /> : 'Establecer contraseña'}
              </button>

              <button type="button" onClick={() => void handleSendOtp()} disabled={loading}
                className="mt-1 text-center text-[13px] font-medium text-[#2a6b4a] underline-offset-2 hover:underline disabled:opacity-40">
                ¿No recibiste el código? Reenviar
              </button>
            </div>
          </>
        )}

        <p className="mt-6 text-center text-[11px] font-medium tracking-wide text-[#8A928C]">
          BLOX · Panel de Club
        </p>
      </div>
    </div>
  )
}

export default function ClubAccederPage() {
  return (
    <Suspense fallback={<Loading />}>
      <AccederInner />
    </Suspense>
  )
}
