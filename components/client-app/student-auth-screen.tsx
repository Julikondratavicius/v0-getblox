'use client'

import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { AUTH_NEXT_KEY } from '@/components/auth-hash-handler'

type Mode = 'register' | 'login'

type Props = {
  /** token del link compartido por el PT (para vincular al registrarse) */
  token: string
  /** callback cuando la auth fue exitosa */
  onSuccess: () => void
  /** nombre del cliente cargado por el coach (para personalizar la pantalla) */
  clientName?: string
  /** email del cliente cargado por el coach (pre-rellena el campo) */
  clientEmail?: string
}

export function StudentAuthScreen({ token, onSuccess, clientName, clientEmail }: Props) {
  const [mode, setMode] = useState<Mode>('register')
  const [email, setEmail] = useState(clientEmail ?? '')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const supabase = createBrowserSupabase()

  async function handleGoogle() {
    localStorage.setItem(AUTH_NEXT_KEY, window.location.pathname)
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(window.location.pathname)}`,
      },
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      setError('Completá todos los campos')
      return
    }
    if (mode === 'register' && password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres')
      return
    }

    setLoading(true)
    setError(null)

    if (mode === 'register') {
      // Guardar destino para el caso en que Supabase redirija al root con el hash
      // (cuando /auth/confirm no está en el allowlist del Dashboard)
      localStorage.setItem(AUTH_NEXT_KEY, window.location.pathname)

      // 1) Crear usuario en Supabase Auth
      //    emailRedirectTo: volver a la URL actual de la app (no al localhost del Supabase Dashboard)
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          // Redirigir a /auth/confirm con el path actual como destino.
          // /auth/confirm procesa los tokens del hash y luego manda al alumno
          // de vuelta a su /c/[token] ya logueado.
          // IMPORTANTE: agregar https://www.getblox.io/auth/confirm en
          // Supabase Dashboard → Authentication → URL Configuration → Redirect URLs
          emailRedirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(window.location.pathname)}`,
        },
      })

      if (authError) {
        const msg = authError.message.toLowerCase()
        setError(
          msg.includes('already registered') || msg.includes('already exists') || msg.includes('email address is already')
            ? 'Ese email ya tiene una cuenta. Usá "Ya tengo cuenta" para iniciar sesión.'
            : 'Error al crear la cuenta. Intentá de nuevo.',
        )
        setLoading(false)
        return
      }

      // Detección de email duplicado: Supabase devuelve identities vacío cuando
      // el email ya existe pero la confirmación está habilitada (no revela el error por seguridad)
      if (authData.user && (authData.user.identities?.length ?? 0) === 0) {
        setError('Ese email ya tiene una cuenta. Usá "Ya tengo cuenta" para iniciar sesión.')
        setLoading(false)
        return
      }

      // 2) Vincular el usuario al registro del cliente (vía client_token)
      // Usamos la función SECURITY DEFINER para poder actualizar filas donde user_id es NULL
      // (la RLS no permite UPDATE directo desde el cliente cuando user_id es NULL)
      if (authData.user && token) {
        await supabase.rpc('claim_client_by_token', { p_token: token })
      }

      // Si Supabase requiere confirmación de email (sin sesión inmediata)
      if (!authData.session) {
        setSuccessMsg(
          'Te mandamos un email para confirmar tu cuenta. Hacé clic en el link y vas a quedar logueado automáticamente.',
        )
        setLoading(false)
        return
      }

      onSuccess()
    } else {
      // Login
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      })

      if (loginError) {
        setError('Email o contraseña incorrectos')
        setLoading(false)
        return
      }

      onSuccess()
    }
  }

  if (successMsg) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fafaf8] px-4">
        <div className="w-full max-w-sm rounded-2xl border border-[#edece7] bg-white p-8 text-center">
          <p className="text-4xl">📬</p>
          <p className="mt-4 text-[17px] font-bold text-[#302f2b]">Revisá tu email</p>
          <p className="mt-2 text-sm text-[#8f8e8b]">{successMsg}</p>
        </div>
      </div>
    )
  }

  const firstName = clientName?.split(' ')[0]

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#fafaf8] px-4 pb-10 pt-16">
      {/* Header personalizado si hay nombre, genérico si no */}
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2a6b4a]">
          <span className="text-2xl font-black text-white">B</span>
        </div>
        {firstName ? (
          <>
            <p className="text-[22px] font-bold text-[#302f2b]">Hola, {firstName}! 👋</p>
            <p className="mt-1 max-w-xs text-[14px] text-[#8f8e8b]">
              Tu entrenador te compartió tu plan personalizado.
              {clientEmail ? '' : ' Creá tu cuenta para acceder.'}
            </p>
          </>
        ) : (
          <p className="text-[22px] font-bold text-[#302f2b]">BloxApp</p>
        )}
      </div>

      {/* Card */}
      <div className="w-full max-w-sm rounded-2xl border border-[#edece7] bg-white p-6 shadow-sm">
        {/* Google */}
        <button
          type="button"
          onClick={handleGoogle}
          className="mb-4 flex h-11 w-full items-center justify-center gap-3 rounded-xl border border-[#edece7] bg-white text-[14px] font-semibold text-[#302f2b] transition-colors hover:bg-[#fafaf8]"
        >
          <GoogleIcon />
          Continuar con Google
        </button>

        {/* Divisor */}
        <div className="mb-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#edece7]" />
          <span className="text-[12px] text-[#8f8e8b]">o con email</span>
          <div className="h-px flex-1 bg-[#edece7]" />
        </div>

        {/* Toggle tabs */}
        <div className="mb-5 flex gap-1 rounded-xl bg-[#f3f4f2] p-1">
          {(['register', 'login'] as Mode[]).map((m) => (
            <button
              key={m}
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
              className="h-11 w-full rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
            />
            {clientEmail && email === clientEmail && (
              <p className="mt-1 text-[11px] text-[#8f8e8b]">
                ✓ Email registrado por tu entrenador
              </p>
            )}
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
                placeholder={mode === 'register' ? 'Mínimo 6 caracteres' : '••••••••'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                className="h-11 w-full rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 pr-11 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8f8e8b]"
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
            className="mt-1 h-12 w-full rounded-xl bg-[#2a6b4a] text-[15px] font-bold text-white transition-opacity disabled:opacity-60"
          >
            {loading
              ? 'Cargando...'
              : mode === 'register'
                ? 'Crear mi cuenta →'
                : 'Iniciar sesión →'}
          </button>
        </form>
      </div>

    </div>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
      <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
      <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
      <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"/>
      <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
    </svg>
  )
}
