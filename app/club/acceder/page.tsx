'use client'

/**
 * /club/acceder — Login del staff del club (email + contraseña).
 *
 * Separado de /blox/admin/login (que es para coaches con plan free/pro).
 * Después del login redirige a ?next= o a /club.
 */

import Image from 'next/image'
import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEquipoSession } from '@/components/equipo/use-equipo-session'
import { Loader2, Eye, EyeOff } from 'lucide-react'

const BG: React.CSSProperties = {
  background: 'linear-gradient(160deg, #061209 0%, #0c1e14 45%, #122819 100%)',
  fontFamily: "'DM Sans', system-ui, sans-serif",
  minHeight:  '100svh',
}

function AccederInner() {
  const searchParams = useSearchParams()
  const router       = useRouter()
  const { supabase, session, ready } = useEquipoSession()

  const next = searchParams.get('next') ?? '/club'

  const [email, setEmail]     = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)

  // Si ya hay sesión activa → redirigir directo
  useEffect(() => {
    if (ready && session?.user) {
      router.replace(next)
    }
  }, [ready, session, router, next])

  async function handleLogin() {
    const trimmedEmail = email.trim().toLowerCase()
    if (!trimmedEmail || !password) return
    setLoading(true)
    setError(null)
    const { error: authErr } = await supabase.auth.signInWithPassword({
      email:    trimmedEmail,
      password,
    })
    setLoading(false)
    if (authErr) {
      setError('Email o contraseña incorrectos. Revisalos e intentá de nuevo.')
      return
    }
    router.replace(next)
  }

  if (!ready || session?.user) {
    return (
      <div style={BG} className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-7 animate-spin text-[#72e0a0]" />
      </div>
    )
  }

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
      <div
        className="w-full max-w-[380px] rounded-3xl px-6 py-7"
        style={{
          background:     'linear-gradient(160deg, rgba(255,255,255,0.055) 0%, rgba(255,255,255,0.025) 100%)',
          border:         '1px solid rgba(255,255,255,0.09)',
          boxShadow:      '0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)',
          backdropFilter: 'blur(20px)',
        }}
      >
        <h1 className="mb-1 text-[22px] font-black text-white">Acceder al panel</h1>
        <p className="mb-6 text-[13px] text-white/40">Panel de club · BLOX</p>

        {/* Email */}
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
          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
          autoFocus
          autoComplete="email"
        />

        {/* Contraseña */}
        <label className="mb-1 block text-[11px] font-bold uppercase tracking-[0.1em] text-white/35">
          Contraseña
        </label>
        <div className="relative mb-4">
          <input
            type={showPwd ? 'text' : 'password'}
            placeholder="Tu contraseña"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError(null) }}
            onKeyDown={(e) => e.key === 'Enter' && void handleLogin()}
            className="w-full rounded-xl px-4 py-3 pr-11 text-[14px] text-white placeholder:text-white/25 focus:outline-none"
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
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
          style={{ background: 'linear-gradient(135deg, #3db870 0%, #2a6b4a 100%)', boxShadow: '0 4px 20px rgba(61,184,112,0.25)' }}
        >
          {loading ? <Loader2 className="mx-auto size-5 animate-spin" /> : 'Ingresar al panel'}
        </button>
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
