'use client'

import { useEffect, useRef, useState } from 'react'
import { IconArrowLeft as ArrowLeft, IconArrowRight as ArrowRight, IconEye as Eye, IconEyeOff as EyeOff, IconMail as Mail } from '@tabler/icons-react'
import { IconMailbox } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { AUTH_NEXT_KEY } from '@/components/auth-hash-handler'
import { validatePhone, composePhone } from '@/lib/identity/phone'

type Screen = 'checking' | 'setup' | 'onboarding' | 'welcome' | 'login' | 'register' | 'otp' | 'forgot' | 'forgot-sent'

const ONBOARDING_COUNTRY_CODES = [
  { code: '+54', flag: '🇦🇷', label: 'AR +54' },
  { code: '+52', flag: '🇲🇽', label: 'MX +52' },
  { code: '+57', flag: '🇨🇴', label: 'CO +57' },
  { code: '+56', flag: '🇨🇱', label: 'CL +56' },
  { code: '+598', flag: '🇺🇾', label: 'UY +598' },
  { code: '+51', flag: '🇵🇪', label: 'PE +51' },
  { code: '+55', flag: '🇧🇷', label: 'BR +55' },
  { code: '+1', flag: '🇺🇸', label: 'US +1' },
  { code: '+34', flag: '🇪🇸', label: 'ES +34' },
]

type Props = {
  token?: string
  onSuccess: () => void
}

const BG = '#1a3829'
const FONT: React.CSSProperties = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }
const inputCls =
  'h-11 w-full rounded-xl border border-(color:--app-border) bg-(--app-bg) px-4 text-[14px] text-(color:--app-text) placeholder:text-(color:--app-text-muted) focus:border-(color:--app-accent) focus:outline-none focus:ring-1 focus:ring-(--app-accent)'
const WRAP = 'flex min-h-screen flex-col items-center justify-start px-4 pb-12 pt-10'

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  )
}

export function StudentAuthScreen({ token, onSuccess }: Props) {
  const [screen, setScreen] = useState<Screen>(token ? 'checking' : 'welcome')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm]   = useState('')
  const [showPass, setShowPass]     = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState<string | null>(null)
  const [otp, setOtp]           = useState(['', '', '', '', '', ''])
  const [resendCd, setResendCd] = useState(0)
  const otpRefs = useRef<Array<HTMLInputElement | null>>([null, null, null, null, null, null])
  // Onboarding (completar datos tras crear la contraseña)
  const [needsOnboarding, setNeedsOnboarding] = useState(false)
  const [askDocument, setAskDocument]         = useState(false)
  const [docType, setDocType]                 = useState('DNI')
  const [docNumber, setDocNumber]             = useState('')
  const [countryCode, setCountryCode]         = useState('+54')
  const [phone, setPhone]                     = useState('')
  const supabase = createBrowserSupabase()

  // Cuando hay token: detectar si el cliente ya tiene cuenta o es primera vez
  useEffect(() => {
    if (!token) return
    void (async () => {
      try {
        const res = await fetch(`/api/client/check?token=${encodeURIComponent(token)}`)
        if (!res.ok) { setScreen('welcome'); return }
        const data = await res.json() as {
          has_account: boolean; email: string | null
          ask_document?: boolean; needs_onboarding?: boolean
        }
        if (data.email) setEmail(data.email)
        setAskDocument(!!data.ask_document)
        setNeedsOnboarding(!!data.needs_onboarding)
        setScreen(data.has_account ? 'login' : 'setup')
      } catch {
        setScreen('welcome')
      }
    })()
  }, [token]) // eslint-disable-line react-hooks/exhaustive-deps

  function getRedirectTo() {
    if (typeof window === 'undefined') return '/auth/confirm'
    const next = token ? `/c/${token}` : window.location.pathname
    return `${window.location.origin}/auth/confirm?next=${encodeURIComponent(next)}`
  }

  function go(s: Screen) { setError(null); setScreen(s) }

  // ── Setup (primer acceso con token) ─────────────────────────────────────────

  async function handleSetup(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres'); return }
    if (password !== confirm) { setError('Las contraseñas no coinciden'); return }
    setLoading(true); setError(null)

    const res = await fetch('/api/client/setup-account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_token: token, password }),
    })
    const data = await res.json() as { ok?: boolean; error?: string; email?: string; already_exists?: boolean }

    if (!res.ok || data.error) {
      setError(data.error ?? 'No se pudo crear la cuenta. Intentá de nuevo.')
      setLoading(false)
      return
    }

    // Iniciar sesión con el email y contraseña recién creados
    const loginEmail = data.email ?? email
    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email: loginEmail.trim().toLowerCase(),
      password,
    })

    if (signInErr) {
      if (data.already_exists) {
        // La cuenta existía, pedir que inicie sesión manualmente
        setError('Ya tenés cuenta con este email. Ingresá tu contraseña.')
        setPassword(''); setConfirm('')
        setScreen('login')
      } else {
        setError('Cuenta creada, pero no se pudo iniciar sesión. Intentá con "Iniciar sesión".')
        setScreen('login')
      }
      setLoading(false)
      return
    }

    if (token) await supabase.rpc('claim_client_by_token', { p_token: token })
    // Primer acceso: si faltan datos que el admin no cargó, pedirlos antes de entrar.
    if (needsOnboarding) { setLoading(false); go('onboarding'); return }
    onSuccess()
  }

  // ── Onboarding (completar datos personales) ──────────────────────────────────

  async function handleOnboarding(e: React.FormEvent) {
    e.preventDefault()
    const phoneCheck = validatePhone(countryCode, phone)
    if (!phoneCheck.ok) { setError(phoneCheck.message ?? 'Revisá tu número.'); return }
    if (askDocument && !docNumber.trim()) { setError('Ingresá tu número de documento.'); return }
    setLoading(true); setError(null)

    const res = await fetch('/api/client/complete-onboarding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_token: token,
        document_type: askDocument ? docType : null,
        document_number: askDocument ? docNumber.trim() : null,
        whatsapp: composePhone(countryCode, phone),
      }),
    })
    const data = await res.json().catch(() => ({})) as { ok?: boolean; error?: string }
    if (!res.ok || !data.ok) {
      setError(data.error ?? 'No se pudieron guardar tus datos. Intentá de nuevo.')
      setLoading(false)
      return
    }
    onSuccess()
  }

  // ── Google OAuth ─────────────────────────────────────────────────────────────

  async function handleGoogle() {
    setLoading(true); setError(null)
    // Guardar destino ANTES del redirect para que AuthHashHandler sepa a dónde volver.
    // Supabase puede ignorar redirectTo si la URL no está en el allowlist del dashboard
    // y redirige al root — el AuthHashHandler en app/layout.tsx toma el relevo.
    if (typeof window !== 'undefined') {
      const next = token ? `/c/${token}` : window.location.pathname
      localStorage.setItem(AUTH_NEXT_KEY, next)
    }
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: getRedirectTo() },
    })
    if (err) { setError('No se pudo conectar con Google.'); setLoading(false) }
  }

  // ── Login ────────────────────────────────────────────────────────────────────

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password.trim()) { setError('Completá todos los campos'); return }
    setLoading(true); setError(null)
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(), password,
    })
    if (err) { setError('Email o contraseña incorrectos.'); setLoading(false); return }
    if (token) await supabase.rpc('claim_client_by_token', { p_token: token })
    onSuccess()
  }

  // ── Register ─────────────────────────────────────────────────────────────────

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password.trim() || !confirm.trim()) { setError('Completá todos los campos'); return }
    if (password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres'); return }
    if (password !== confirm) { setError('Las contraseñas no coinciden'); return }
    setLoading(true); setError(null)
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(), password,
      options: { emailRedirectTo: getRedirectTo() },
    })
    if (err) { setError('No se pudo crear la cuenta. Intentá de nuevo.'); setLoading(false); return }

    // Supabase devuelve "éxito" cuando el email ya existe pero no crea el usuario.
    // Lo detectamos por identities vacío.
    if (!data.session && data.user && (!data.user.identities || data.user.identities.length === 0)) {
      setError('Este email ya tiene una cuenta. Usá "Iniciar sesión" o "Olvidé mi contraseña".')
      setLoading(false); return
    }

    if (data.session) {
      if (token) await supabase.rpc('claim_client_by_token', { p_token: token })
      onSuccess(); return
    }
    setLoading(false); startResendCd(); go('otp')
  }

  // ── OTP ───────────────────────────────────────────────────────────────────────

  function handleOtpChange(i: number, raw: string) {
    const digits = raw.replace(/\D/g, '')
    if (digits.length > 1) {
      // Handles iOS OTP autofill or paste into single cell
      const filled = digits.slice(0, 6)
      setOtp(prev => {
        const n = [...prev]
        filled.split('').forEach((c, j) => { if (j < 6) n[j] = c })
        return n
      })
      otpRefs.current[Math.min(filled.length, 5)]?.focus()
      return
    }
    const char = digits.slice(-1)
    setOtp(prev => { const n = [...prev]; n[i] = char; return n })
    setError(null)
    if (char && i < 5) otpRefs.current[i + 1]?.focus()
  }

  function handleOtpKeyDown(i: number, e: React.KeyboardEvent) {
    if (e.key === 'Backspace' && !otp[i] && i > 0) otpRefs.current[i - 1]?.focus()
    if (e.key === 'ArrowLeft'  && i > 0) otpRefs.current[i - 1]?.focus()
    if (e.key === 'ArrowRight' && i < 5) otpRefs.current[i + 1]?.focus()
  }

  function handleOtpPaste(e: React.ClipboardEvent) {
    e.preventDefault()
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    setOtp(prev => { const n = [...prev]; text.split('').forEach((c, j) => { n[j] = c }); return n })
    otpRefs.current[Math.min(text.length, 5)]?.focus()
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault()
    const code = otp.join('')
    if (code.length < 6) { setError('Ingresá el código completo de 6 dígitos'); return }
    setLoading(true); setError(null)
    const { data, error: err } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(), token: code, type: 'signup',
    })
    if (err || !data.session) { setError('Código incorrecto o expirado.'); setLoading(false); return }
    if (token) await supabase.rpc('claim_client_by_token', { p_token: token })
    onSuccess()
  }

  function startResendCd() {
    setResendCd(60)
    const iv = setInterval(() => {
      setResendCd(n => { if (n <= 1) { clearInterval(iv); return 0 } return n - 1 })
    }, 1000)
  }

  async function handleResendOtp() {
    setLoading(true)
    await supabase.auth.resend({
      type: 'signup', email: email.trim().toLowerCase(),
      options: { emailRedirectTo: getRedirectTo() },
    })
    setLoading(false); startResendCd()
  }

  // ── Forgot password ──────────────────────────────────────────────────────────

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) { setError('Ingresá tu email'); return }
    setLoading(true); setError(null)
    await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: getRedirectTo(),
    })
    setLoading(false); go('forgot-sent')
  }

  // ── Shared UI helpers ─────────────────────────────────────────────────────────

  function renderSpinner() {
    return <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
  }

  function renderError() {
    return error ? (
      <p className="rounded-xl bg-red-50 px-4 py-2.5 text-[13px] text-red-600">{error}</p>
    ) : null
  }

  function renderGoogleBtn() {
    return (
      <button type="button" onClick={handleGoogle} disabled={loading}
        className="flex h-12 w-full items-center justify-center gap-2.5 rounded-lg bg-(--app-surface) px-6 text-[14px] font-semibold text-(color:--app-text) shadow-sm transition-all active:scale-[0.98] disabled:opacity-60">
        <GoogleG />
        Continuar con Google
      </button>
    )
  }

  function renderDivider() {
    return (
      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-[11px] font-bold uppercase tracking-widest text-white/30">o</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>
    )
  }

  function renderSubmitBtn(label: string) {
    return (
      <button type="submit" disabled={loading}
        className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-[15px] font-bold text-(color:--app-btn-fg) transition-opacity disabled:opacity-60"
        style={{ background: 'var(--app-btn)' }}>
        {loading ? renderSpinner() : (
          <>
            {label}
            <ArrowRight className="size-4" strokeWidth={2.25} />
          </>
        )}
      </button>
    )
  }

  function renderLogo() {
    return (
      <div className="flex h-14 w-14 items-center justify-center rounded-lg"
        style={{ background: 'rgba(255,255,255,0.10)', border: '1px solid rgba(255,255,255,0.12)' }}>
        <span className="text-2xl font-black text-white">B</span>
      </div>
    )
  }

  function renderBackBtn(to: Screen) {
    return (
      <button onClick={() => go(to)}
        className="flex size-9 items-center justify-center rounded-xl text-white/60 transition-colors active:bg-white/10">
        <ArrowLeft className="size-4" />
      </button>
    )
  }

  // ── Screen: checking ─────────────────────────────────────────────────────────

  if (screen === 'checking') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4"
        style={{ background: BG, ...FONT }}>
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-white/20 border-t-[#72e0a0]" />
        <p className="text-[13px] font-semibold text-white/40">Verificando tu acceso…</p>
      </div>
    )
  }

  // ── Screen: setup (primer acceso) ────────────────────────────────────────────

  if (screen === 'setup') {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center px-4 pb-10 pt-12"
        style={{ background: BG, ...FONT }}
      >
        <div className="w-full max-w-sm">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-4 flex h-[72px] w-[72px] items-center justify-center rounded-[22px]"
              style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}>
              <span className="text-[34px] font-black leading-none tracking-tighter text-white">B</span>
            </div>
            <p className="text-[26px] font-bold text-white">Bienvenido a BLOX</p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-white/50">
              Creá tu contraseña para acceder a tu plan de entrenamiento.
            </p>
          </div>

          <div className="rounded-lg bg-(--app-surface) p-6 shadow-sm">
            {/* Email de solo lectura */}
            {email && (
              <div className="mb-4 rounded-xl bg-(--app-surface-2) px-4 py-2.5">
                <p className="text-[11px] font-semibold text-(color:--app-text-muted)">Tu email</p>
                <p className="text-[14px] font-semibold text-(color:--app-text)">{email}</p>
              </div>
            )}

            <form onSubmit={handleSetup} className="flex flex-col gap-3">
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-(color:--app-text)">
                  Contraseña
                </label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={e => { setPassword(e.target.value); setError(null) }}
                    placeholder="Mínimo 6 caracteres"
                    autoComplete="new-password"
                    className={`${inputCls} pr-11`}
                  />
                  <button type="button" tabIndex={-1} onClick={() => setShowPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-(color:--app-text-muted)">
                    {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-(color:--app-text)">
                  Confirmar contraseña
                </label>
                <div className="relative">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={confirm}
                    onChange={e => { setConfirm(e.target.value); setError(null) }}
                    placeholder="Repetí la contraseña"
                    autoComplete="new-password"
                    className={`${inputCls} pr-11`}
                  />
                  <button type="button" tabIndex={-1} onClick={() => setShowConfirm(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-(color:--app-text-muted)">
                    {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
              {renderError()}
              <button
                type="submit"
                disabled={loading || !password || !confirm}
                className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-[15px] font-bold text-(color:--app-btn-fg) transition-opacity disabled:opacity-60"
                style={{ background: 'var(--app-btn)' }}
              >
                {loading ? renderSpinner() : (
                  <>
                    Crear contraseña y entrar
                    <ArrowRight className="size-4" strokeWidth={2.25} />
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="mt-5 text-center text-[13px] text-white/40">
            ¿Ya tenés cuenta?{' '}
            <button onClick={() => { setPassword(''); setConfirm(''); go('login') }}
              className="font-bold text-[#72e0a0]">
              Iniciá sesión
            </button>
          </p>
        </div>
      </div>
    )
  }

  // ── Screen: onboarding (completar datos personales) ──────────────────────────

  if (screen === 'onboarding') {
    const phoneValid = validatePhone(countryCode, phone).ok
    const canContinue = phoneValid && (!askDocument || !!docNumber.trim())
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center px-4 pb-10 pt-12"
        style={{ background: BG, ...FONT }}
      >
        <div className="w-full max-w-sm">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-4 flex h-[72px] w-[72px] items-center justify-center rounded-[22px]"
              style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}>
              <span className="text-[34px] font-black leading-none tracking-tighter text-white">B</span>
            </div>
            <p className="text-[26px] font-bold text-white">Un último paso</p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-white/50">
              Completá tus datos para terminar de activar tu cuenta.
            </p>
          </div>

          <div className="rounded-lg bg-(--app-surface) p-6 shadow-sm">
            <form onSubmit={handleOnboarding} className="flex flex-col gap-4">
              {askDocument && (
                <div>
                  <label className="mb-1 block text-[12px] font-semibold text-(color:--app-text)">
                    Documento
                  </label>
                  <div className="grid grid-cols-[92px_1fr] gap-2">
                    <select
                      value={docType}
                      onChange={e => { setDocType(e.target.value); setError(null) }}
                      className="h-11 rounded-xl border border-(color:--app-border) bg-(--app-bg) px-2 text-[14px] text-(color:--app-text) focus:border-(color:--app-accent) focus:outline-none focus:ring-1 focus:ring-(--app-accent)"
                    >
                      <option value="DNI">DNI</option>
                      <option value="Pasaporte">Pasaporte</option>
                      <option value="CI">CI</option>
                      <option value="Otro">Otro</option>
                    </select>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={docNumber}
                      onChange={e => { setDocNumber(e.target.value); setError(null) }}
                      placeholder="Ej: 40123456"
                      maxLength={40}
                      className={inputCls}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-[12px] font-semibold text-(color:--app-text)">
                  Teléfono
                </label>
                <div className="grid grid-cols-[104px_1fr] gap-2">
                  <select
                    value={countryCode}
                    onChange={e => { setCountryCode(e.target.value); setError(null) }}
                    className="h-11 rounded-xl border border-(color:--app-border) bg-(--app-bg) px-2 text-[14px] text-(color:--app-text) focus:border-(color:--app-accent) focus:outline-none focus:ring-1 focus:ring-(--app-accent)"
                  >
                    {ONBOARDING_COUNTRY_CODES.map(c => (
                      <option key={c.code} value={c.code}>{c.flag} {c.label}</option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={e => { setPhone(e.target.value); setError(null) }}
                    placeholder="Tu número sin el 0 ni el 15"
                    className={inputCls}
                  />
                </div>
              </div>

              {renderError()}

              <button
                type="submit"
                disabled={loading || !canContinue}
                className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-[15px] font-bold text-(color:--app-btn-fg) transition-opacity disabled:opacity-60"
                style={{ background: 'var(--app-btn)' }}
              >
                {loading ? renderSpinner() : (
                  <>
                    Entrar a mi entrenamiento
                    <ArrowRight className="size-4" strokeWidth={2.25} />
                  </>
                )}
              </button>
            </form>
          </div>

          <p className="mt-5 text-center text-[12px] leading-relaxed text-white/30">
            Usamos estos datos solo para tu ficha y para que tu club te identifique.
          </p>
        </div>
      </div>
    )
  }

  // ── Screen: welcome ───────────────────────────────────────────────────────────
  // Los atletas llegan por el link del email del coach → ya tienen invitación.
  // La pantalla de bienvenida solo ofrece login (no registro libre).

  if (screen === 'welcome') {
    return (
      <div className="relative flex min-h-screen flex-col overflow-hidden px-5" style={{
        background: BG, ...FONT,
        paddingBottom: 'max(48px, env(safe-area-inset-bottom, 48px))',
        paddingTop: 'max(64px, env(safe-area-inset-top, 64px))',
      }}>
        {/* Blobs decorativos */}
        <div className="pointer-events-none absolute -right-20 -top-10 size-80 rounded-full opacity-60"
          style={{ background: 'radial-gradient(circle, rgba(114,224,160,0.08), transparent)' }} />
        <div className="pointer-events-none absolute -left-16 bottom-1/4 size-60 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(114,224,160,0.05), transparent)' }} />

        {/* Logo + tagline */}
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="mb-6 flex h-[88px] w-[88px] items-center justify-center rounded-[26px]"
            style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', boxShadow: '0 0 40px rgba(114,224,160,0.10)' }}>
            <span className="text-[42px] font-black leading-none tracking-tighter text-white">B</span>
          </div>
          <p className="text-[38px] font-black leading-none tracking-tight text-white">BLOX</p>
          <p className="mt-3 max-w-[220px] text-[15px] leading-relaxed text-white/50">
            Ingresá para ver tu plan de entrenamiento.
          </p>
        </div>

        {/* Solo login — los atletas se registran via invitación del coach */}
        <div className="flex flex-col gap-3">
          {renderGoogleBtn()}
          <button onClick={() => go('login')}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-[15px] font-bold text-white transition-all active:scale-[0.98]"
            style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.10)' }}>
            <Mail className="size-4" strokeWidth={1.75} />
            Iniciar sesión con email
          </button>
          <p className="mt-1 text-center text-[12px] text-white/30">
            ¿Recibiste un link por email? Usalo para entrar por primera vez.
          </p>
        </div>
      </div>
    )
  }

  // ── Screen: login ─────────────────────────────────────────────────────────────

  if (screen === 'login') {
    return (
      <div className={WRAP} style={{ background: BG, ...FONT }}>
        <div className="w-full max-w-sm">
          <div className="mb-7 flex flex-col">
            {renderBackBtn('welcome')}
            <div className="mt-5 flex flex-col items-center text-center">
              {renderLogo()}
              <p className="mt-4 text-[22px] font-bold text-white">Bienvenido de vuelta</p>
              <p className="mt-1 text-[13px] text-white/50">Ingresá para ver tu entrenamiento.</p>
            </div>
          </div>

          {renderGoogleBtn()}
          <div className="my-4">{renderDivider()}</div>

          <div className="overflow-hidden rounded-lg bg-(--app-surface) shadow-sm">
            <form onSubmit={handleLogin} className="flex flex-col gap-3 p-6">
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-(color:--app-text)">Email</label>
                <input type="email" value={email} onChange={e => { setEmail(e.target.value); setError(null) }}
                  placeholder="tu@email.com" autoComplete="email" className={inputCls} />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-(color:--app-text)">Contraseña</label>
                <div className="relative">
                  <input type={showPass ? 'text' : 'password'} value={password}
                    onChange={e => { setPassword(e.target.value); setError(null) }}
                    placeholder="••••••••" autoComplete="current-password" className={`${inputCls} pr-11`} />
                  <button type="button" tabIndex={-1} onClick={() => setShowPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-(color:--app-text-muted)">
                    {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
              {renderError()}
              {renderSubmitBtn('Ingresar')}
            </form>
            <div className="border-t border-(color:--app-border-2) px-6 py-4 text-center">
              <button type="button" onClick={() => go('forgot')}
                className="text-[13px] font-semibold text-(color:--app-text-muted) transition-colors hover:text-(color:--app-accent-fg)">
                ¿Olvidaste tu contraseña?
              </button>
            </div>
          </div>

          <p className="mt-5 text-center text-[13px] text-white/40">
            ¿No tenés cuenta?{' '}
            <button onClick={() => go('register')} className="font-bold text-[#72e0a0]">Registrate</button>
          </p>
        </div>
      </div>
    )
  }

  // ── Screen: register ──────────────────────────────────────────────────────────

  if (screen === 'register') {
    return (
      <div className={WRAP} style={{ background: BG, ...FONT }}>
        <div className="w-full max-w-sm">
          <div className="mb-7 flex flex-col">
            {renderBackBtn('welcome')}
            <div className="mt-5 flex flex-col items-center text-center">
              {renderLogo()}
              <p className="mt-4 text-[22px] font-bold text-white">Creá tu cuenta</p>
              <p className="mt-1 text-[13px] text-white/50">Gratis. Sin tarjeta de crédito.</p>
            </div>
          </div>

          {renderGoogleBtn()}
          <div className="my-4">{renderDivider()}</div>

          <div className="overflow-hidden rounded-lg bg-(--app-surface) shadow-sm">
            <form onSubmit={handleRegister} className="flex flex-col gap-3 p-6">
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-(color:--app-text)">Email</label>
                <input type="email" value={email} onChange={e => { setEmail(e.target.value); setError(null) }}
                  placeholder="tu@email.com" autoComplete="email" className={inputCls} />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-(color:--app-text)">Contraseña</label>
                <div className="relative">
                  <input type={showPass ? 'text' : 'password'} value={password}
                    onChange={e => { setPassword(e.target.value); setError(null) }}
                    placeholder="Mínimo 6 caracteres" autoComplete="new-password" className={`${inputCls} pr-11`} />
                  <button type="button" tabIndex={-1} onClick={() => setShowPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-(color:--app-text-muted)">
                    {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-(color:--app-text)">Repetir contraseña</label>
                <div className="relative">
                  <input type={showConfirm ? 'text' : 'password'} value={confirm}
                    onChange={e => { setConfirm(e.target.value); setError(null) }}
                    placeholder="••••••••" autoComplete="new-password" className={`${inputCls} pr-11`} />
                  <button type="button" tabIndex={-1} onClick={() => setShowConfirm(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-(color:--app-text-muted)">
                    {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
              {renderError()}
              {renderSubmitBtn('Crear cuenta')}
            </form>
          </div>

          <p className="mt-5 text-center text-[13px] text-white/40">
            ¿Ya tenés cuenta?{' '}
            <button onClick={() => go('login')} className="font-bold text-[#72e0a0]">Iniciá sesión</button>
          </p>
        </div>
      </div>
    )
  }

  // ── Screen: OTP ───────────────────────────────────────────────────────────────

  if (screen === 'otp') {
    return (
      <div className={WRAP} style={{ background: BG, ...FONT }}>
        <div className="w-full max-w-sm">
          <div className="mb-7 flex flex-col">
            {renderBackBtn('register')}
            <div className="mt-5 flex flex-col items-center text-center">
              {renderLogo()}
              <p className="mt-4 text-[22px] font-bold text-white">Verificá tu email</p>
              <p className="mt-2 max-w-[260px] text-[13px] leading-relaxed text-white/50">
                Te mandamos un código de 6 dígitos a{' '}
                <span className="font-semibold text-white/70">{email}</span>.
                Revisá también el spam.
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg bg-(--app-surface) shadow-sm">
            <form onSubmit={handleVerifyOtp} className="flex flex-col gap-5 p-6" onPaste={handleOtpPaste}>
              {/* 6 cajas OTP */}
              <div className="flex justify-center gap-2">
                {otp.map((d, i) => (
                  <input
                    key={i}
                    ref={el => { otpRefs.current[i] = el }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={d}
                    onChange={e => handleOtpChange(i, e.target.value)}
                    onKeyDown={e => handleOtpKeyDown(i, e)}
                    autoFocus={i === 0}
                    autoComplete={i === 0 ? 'one-time-code' : 'off'}
                    className="h-[58px] w-[44px] rounded-xl border-2 bg-(--app-bg) text-center text-[26px] font-black text-(color:--app-text) transition-all focus:outline-none focus:scale-105"
                    style={{ borderColor: d ? 'var(--app-accent)' : 'var(--app-border)' }}
                  />
                ))}
              </div>

              {renderError()}
              {renderSubmitBtn('Verificar')}
            </form>

            <div className="border-t border-(color:--app-border-2) px-6 py-4 text-center">
              {resendCd > 0 ? (
                <p className="text-[13px] text-(color:--app-text-muted)">
                  Podés pedir otro código en <span className="font-semibold text-(color:--app-text)">{resendCd}s</span>
                </p>
              ) : (
                <button onClick={handleResendOtp} disabled={loading}
                  className="text-[13px] font-semibold text-(color:--app-accent-fg) disabled:opacity-50">
                  Reenviar código
                </button>
              )}
            </div>
          </div>

          <p className="mt-4 text-center text-[12px] text-white/30">
            También podés confirmar haciendo clic en el link del email.
          </p>
        </div>
      </div>
    )
  }

  // ── Screen: forgot-sent ───────────────────────────────────────────────────────

  if (screen === 'forgot-sent') {
    return (
      <div className="flex min-h-screen items-center justify-center px-4" style={{ background: BG, ...FONT }}>
        <div className="w-full max-w-sm rounded-lg bg-(--app-surface) p-8 text-center">
          <IconMailbox className="mx-auto size-12 text-(color:--app-accent-fg)" stroke={1.5} />
          <p className="mt-4 text-[20px] font-bold text-(color:--app-text)">Revisá tu email</p>
          <p className="mt-2 text-[14px] leading-relaxed text-(color:--app-text-muted)">
            Si hay una cuenta con ese email, te mandamos un link para restablecer tu contraseña.
          </p>
          <button onClick={() => go('login')}
            className="mt-6 text-[13px] font-semibold text-(color:--app-accent-fg) underline-offset-2 hover:underline">
            ← Volver al inicio de sesión
          </button>
        </div>
      </div>
    )
  }

  // ── Screen: forgot ────────────────────────────────────────────────────────────

  return (
    <div className={WRAP} style={{ background: BG, ...FONT }}>
      <div className="w-full max-w-sm">
        <div className="mb-7 flex flex-col">
          {renderBackBtn('login')}
          <div className="mt-5 flex flex-col items-center text-center">
            {renderLogo()}
            <p className="mt-4 text-[22px] font-bold text-white">Recuperar acceso</p>
            <p className="mt-1 max-w-xs text-[13px] text-white/50">
              Ingresá tu email y te mandamos un link para restablecer tu contraseña.
            </p>
          </div>
        </div>
        <div className="overflow-hidden rounded-lg bg-(--app-surface) shadow-sm">
          <form onSubmit={handleForgot} className="flex flex-col gap-3 p-6">
            <div>
              <label className="mb-1 block text-[12px] font-semibold text-(color:--app-text)">Email</label>
              <input type="email" value={email} onChange={e => { setEmail(e.target.value); setError(null) }}
                placeholder="tu@email.com" autoComplete="email" className={inputCls} />
            </div>
            {renderError()}
            {renderSubmitBtn('Enviar link')}
          </form>
        </div>
      </div>
    </div>
  )
}
