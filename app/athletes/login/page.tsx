'use client'

import { createBrowserSupabase } from '@/lib/supabase/browser'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export default function AthletesLoginPage() {
  const [loading, setLoading] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    // Timeout de 4 segundos: si Supabase no responde (CORS, red, proyecto pausado),
    // mostramos el formulario de login en lugar de quedarnos en el spinner para siempre
    const timeout = setTimeout(() => setCheckingSession(false), 4000)

    const supabase = createBrowserSupabase()
    supabase.auth.getUser()
      .then(({ data: { user } }) => {
        clearTimeout(timeout)
        if (user) {
          router.replace('/athletes/dashboard')
        } else {
          setCheckingSession(false)
        }
      })
      .catch(() => {
        clearTimeout(timeout)
        setCheckingSession(false)
      })

    return () => clearTimeout(timeout)
  }, [router])

  async function handleGoogleLogin() {
    setLoading(true)
    setAuthError(null)
    const supabase = createBrowserSupabase()

    // La URL de callback apunta a /auth/callback (sin prefijo /athletes),
    // que el middleware reescribe a /athletes/auth/callback internamente.
    // Registrar https://athletes.getblox.io/auth/callback en Supabase Dashboard.
    const redirectTo =
      typeof window !== 'undefined'
        ? `${window.location.origin}/auth/callback`
        : 'https://athletes.getblox.io/auth/callback'

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    })

    if (error) {
      // No exponer el mensaje técnico de error al usuario ni a la consola
      setAuthError('No pudimos iniciar sesión con Google. Intentá de nuevo.')
      setLoading(false)
    }
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0c0c0a]">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#1a1a18] border-t-[#4db87a]" />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0c0c0a] px-4">
      <div className="w-full max-w-[380px]">
        {/* Logo */}
        <div className="mb-10 text-center">
          <h1 className="text-[28px] font-semibold tracking-tight text-white">
            Blox <span className="text-[#4db87a]">Athletes</span>
          </h1>
          <p className="mt-2 text-[14px] text-[#8f8e8b]">
            Tu identidad deportiva en un solo lugar
          </p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl border p-8"
          style={{
            background: '#141412',
            borderColor: 'rgba(255,255,255,0.08)',
          }}
        >
          <h2 className="mb-2 text-[18px] font-medium text-white">
            Creá tu perfil de atleta
          </h2>
          <p className="mb-8 text-[14px] leading-[1.6] text-[#8f8e8b]">
            Registrate con tu cuenta de Google para reclamar tu URL gratuita.
          </p>

          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="flex w-full items-center justify-center gap-3 rounded-xl bg-white px-4 py-3 text-[14px] font-semibold text-[#1a1a18] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <GoogleIcon />
            {loading ? 'Redirigiendo…' : 'Continuar con Google'}
          </button>

          {/* Error visible para el usuario — nunca técnico ni de stack */}
          {authError && (
            <p className="mt-4 text-center text-[13px] text-red-400">
              {authError}
            </p>
          )}

          <p className="mt-6 text-center text-[12px] leading-[1.5] text-[#5a5a56]">
            Al continuar, aceptás nuestros{' '}
            <a href="https://www.getblox.io/terminos" className="underline hover:text-white" target="_blank" rel="noopener noreferrer">
              Términos
            </a>{' '}
            y{' '}
            <a href="https://www.getblox.io/privacidad" className="underline hover:text-white" target="_blank" rel="noopener noreferrer">
              Política de Privacidad
            </a>
            .
          </p>
        </div>

        {/* URL preview */}
        <div className="mt-8 text-center">
          <div
            className="mx-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-[13px]"
            style={{
              background: '#141412',
              border: '1px solid rgba(255,255,255,0.08)',
              color: '#8f8e8b',
            }}
          >
            athletes.getblox.io/
            <span className="font-semibold text-[#4db87a]">tu-nombre</span>
          </div>
          <p className="mt-3 text-[12px] text-[#5a5a56]">
            Sin tarjeta de crédito · Gratis para siempre
          </p>
        </div>
      </div>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z"
        fill="#4285F4"
      />
      <path
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"
        fill="#34A853"
      />
      <path
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.997 8.997 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z"
        fill="#FBBC05"
      />
      <path
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z"
        fill="#EA4335"
      />
    </svg>
  )
}
