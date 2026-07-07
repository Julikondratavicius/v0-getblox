'use client'

/**
 * EquipoLogin — tarjeta de acceso para colaboradores.
 *
 * Tres vías, para cubrir todos los casos del invitado:
 *  1. Email + contraseña (si la creó al aceptar).
 *  2. Continuar con Google (si su cuenta es de Google, mismo email).
 *  3. Recibir un link por mail (magic link) — siempre funciona, sin contraseña.
 *
 * No necesita callback: el cliente supabase-js detecta la sesión en la URL
 * (hash) al volver de Google / magic link, y el hook de sesión re-renderiza.
 */

import * as React from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { IconEye as Eye, IconEyeOff as EyeOff, IconMail as Mail, IconArrowLeft as ArrowLeft, IconCheck as Check } from '@tabler/icons-react'
import { BloxTeamLockup } from '@/components/equipo/brand'

type Mode = 'password' | 'magic'

export function EquipoLogin({
  supabase,
  redirectPath = '/equipo',
}: {
  supabase: SupabaseClient
  redirectPath?: string
}) {
  const [mode, setMode] = React.useState<Mode>('password')

  // password
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [showPass, setShowPass] = React.useState(false)
  const [signing, setSigning] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  // google / magic
  const [googleLoading, setGoogleLoading] = React.useState(false)
  const [magicSent, setMagicSent] = React.useState(false)
  const [magicSending, setMagicSending] = React.useState(false)

  function redirectUrl() {
    return `${window.location.origin}${redirectPath}`
  }

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault()
    if (signing) return
    setSigning(true)
    setError(null)
    const { error: e2 } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })
    if (e2) {
      setError('Email o contraseña incorrectos.')
      setSigning(false)
    }
    // éxito → onAuthStateChange re-renderiza el padre
  }

  async function handleGoogle() {
    setGoogleLoading(true)
    setError(null)
    const { error: e2 } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: redirectUrl() },
    })
    if (e2) {
      setError('No pudimos conectar con Google. Probá de nuevo.')
      setGoogleLoading(false)
    }
  }

  async function handleMagic(e: React.FormEvent) {
    e.preventDefault()
    if (magicSending) return
    const mail = email.trim().toLowerCase()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) {
      setError('Ingresá un email válido.')
      return
    }
    setMagicSending(true)
    setError(null)
    const { error: e2 } = await supabase.auth.signInWithOtp({
      email: mail,
      options: { emailRedirectTo: redirectUrl(), shouldCreateUser: false },
    })
    setMagicSending(false)
    if (e2) {
      setError('No pudimos enviar el link. Revisá el email e intentá de nuevo.')
      return
    }
    setMagicSent(true)
  }

  const inputCls =
    'h-11 w-full rounded-xl border border-[#E7EAE6] bg-[#FAFBF8] px-4 text-[14px] text-[#0C0E0C] placeholder:text-[#667069] focus:border-[#2a6b4a] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]'

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4" style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <div className="w-full max-w-sm">
        <div className="mb-6">
          <BloxTeamLockup subtitle="Ingresá para ver tu equipo." />
        </div>

        <div className="rounded-3xl bg-white p-6 shadow-xl shadow-black/10">
          {magicSent ? (
            <div className="flex flex-col items-center py-4 text-center">
              <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-[#f0f9f4]">
                <Check className="size-7 text-[#2a6b4a]" />
              </div>
              <p className="text-[16px] font-bold text-[#0C0E0C]">Revisá tu mail</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#667069]">
                Te enviamos un link de acceso a <span className="font-semibold text-[#0C0E0C]">{email.trim().toLowerCase()}</span>. Abrilo desde este dispositivo.
              </p>
              <button
                onClick={() => { setMagicSent(false); setMode('password') }}
                className="mt-5 flex items-center gap-1.5 text-[13px] font-semibold text-[#2a6b4a] hover:underline"
              >
                <ArrowLeft className="size-3.5" /> Volver
              </button>
            </div>
          ) : mode === 'password' ? (
            <>
              <form onSubmit={handlePasswordLogin} className="flex flex-col gap-3">
                <input
                  type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(null) }}
                  placeholder="tu@email.com" autoComplete="email" required className={inputCls}
                />
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'} value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(null) }}
                    placeholder="Contraseña" autoComplete="current-password" required
                    className={`${inputCls} pr-11`}
                  />
                  <button type="button" tabIndex={-1} onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#667069]">
                    {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {error && <p className="text-[13px] text-red-600">{error}</p>}
                <button type="submit" disabled={signing} className="mt-1 flex h-12 w-full items-center justify-center rounded-xl bg-[var(--color-mint)] text-[15px] font-bold text-[var(--color-on-mint)] transition-opacity hover:opacity-95 disabled:opacity-60">
                  {signing ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'Ingresar'}
                </button>
              </form>

              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-[#E7EAE6]" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8A928C]">o</span>
                <div className="h-px flex-1 bg-[#E7EAE6]" />
              </div>

              <button
                onClick={handleGoogle} disabled={googleLoading}
                className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-[#E7EAE6] bg-white text-[14px] font-semibold text-[#0C0E0C] transition-colors hover:bg-[#FAFBF8] disabled:opacity-60"
              >
                <GoogleIcon />
                {googleLoading ? 'Redirigiendo…' : 'Continuar con Google'}
              </button>

              <button
                onClick={() => { setMode('magic'); setError(null) }}
                className="mt-3 w-full text-center text-[13px] font-semibold text-[#2a6b4a] hover:underline"
              >
                Entrar con un link a mi mail
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => { setMode('password'); setError(null) }}
                className="mb-3 flex items-center gap-1.5 text-[13px] font-semibold text-[#667069] hover:text-[#0C0E0C]"
              >
                <ArrowLeft className="size-3.5" /> Volver
              </button>
              <p className="mb-1 text-[16px] font-bold text-[#0C0E0C]">Acceso por link</p>
              <p className="mb-4 text-[13px] leading-relaxed text-[#667069]">
                Te mandamos un link a tu mail para entrar sin contraseña.
              </p>
              <form onSubmit={handleMagic} className="flex flex-col gap-3">
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#a8a7a3]" />
                  <input
                    type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(null) }}
                    placeholder="tu@email.com" autoComplete="email" required
                    className={`${inputCls} pl-10`}
                  />
                </div>
                {error && <p className="text-[13px] text-red-600">{error}</p>}
                <button type="submit" disabled={magicSending} className="mt-1 flex h-12 w-full items-center justify-center rounded-xl bg-[var(--color-mint)] text-[15px] font-bold text-[var(--color-on-mint)] transition-opacity hover:opacity-95 disabled:opacity-60">
                  {magicSending ? <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'Enviarme el link'}
                </button>
              </form>
            </>
          )}
        </div>

        <p className="mt-5 text-center text-[12px] text-white/40">
          ¿Problemas para entrar? Pedile a quien te invitó que reenvíe la invitación.
        </p>
      </div>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z" fill="#4285F4" />
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853" />
      <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.997 8.997 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z" fill="#FBBC05" />
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z" fill="#EA4335" />
    </svg>
  )
}
