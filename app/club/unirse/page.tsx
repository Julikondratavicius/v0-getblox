'use client'

/**
 * /club/unirse?token=xxx — Página de aceptación de invitación al club.
 *
 * Flujo sin sesión: preview → formulario email+contraseña → crear cuenta → panel
 * Flujo con sesión: preview → aceptar directamente → panel
 *
 * useSearchParams requiere Suspense en Next.js App Router.
 */

import Image from 'next/image'
import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEquipoSession } from '@/components/equipo/use-equipo-session'
import { CheckCircle, XCircle, Loader2, ArrowRight, LogOut, RotateCcw, Eye, EyeOff } from 'lucide-react'

// ── Constantes ───────────────────────────────────────────────────────────────

const BG: React.CSSProperties = {
  background: 'linear-gradient(160deg, #061209 0%, #0c1e14 45%, #122819 100%)',
  fontFamily: "'DM Sans', system-ui, sans-serif",
  minHeight: '100svh',
}

const ROLE_LABELS: Record<string, string> = {
  head_coach:      'Head Coach',
  assistant_coach: 'Entrenador Asistente',
  strength_coach:  'Preparador Físico',
  physio:          'Kinesiólogo',
  nutritionist:    'Nutricionista',
  doctor:          'Médico',
  club_admin:      'Admin del Club',
}

// ── Tipos ────────────────────────────────────────────────────────────────────

type Preview = {
  ok: boolean
  reason?: string
  email?: string
  club_name?: string
  club_slug?: string
  role?: string
  invited_by_name?: string
  status?: string
}

type Phase =
  | 'loading_preview'
  | 'invalid_token'
  | 'already_accepted'
  | 'revoked'
  | 'preview'
  | 'accepting'
  | 'success'
  | 'error_email'
  | 'error_generic'

// ── Componente principal ─────────────────────────────────────────────────────

function UnirseInner() {
  const searchParams = useSearchParams()
  const router       = useRouter()
  const { supabase, session, ready } = useEquipoSession()

  const token = searchParams.get('token') ?? ''

  const [preview, setPreview]   = useState<Preview | null>(null)
  const [phase, setPhase]       = useState<Phase>('loading_preview')

  // Auth form (cuando no hay sesión)
  const [authMode, setAuthMode] = useState<'signup' | 'login' | null>(null)
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd]   = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError]     = useState<string | null>(null)

  useEffect(() => {
    if (!token) { setPhase('invalid_token'); return }
    supabase.rpc('get_club_invite_preview', { p_token: token }).then(({ data }) => {
      const p = data as Preview | null
      if (!p?.ok)                    { setPhase('invalid_token');    return }
      if (p.status === 'accepted')   { setPhase('already_accepted'); setPreview(p); return }
      if (p.status === 'revoked')    { setPhase('revoked');          setPreview(p); return }
      setPreview(p)
      setPhase('preview')
    })
  }, [supabase, token])

  // Si ya hay sesión activa cuando carga la invitación → auto-aceptar
  useEffect(() => {
    if (phase === 'preview' && ready && session?.user) {
      void acceptInvitation()
    }
  // acceptInvitation se define antes de este effect; OK como closure
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, ready, session])

  // Acepta la invitación (el cliente supabase ya tiene sesión en este punto)
  async function acceptInvitation() {
    setPhase('accepting')
    const { data } = await supabase.rpc('accept_club_invitation', { p_token: token })
    const result = data as { ok: boolean; reason?: string; club_slug?: string } | null
    if (!result?.ok) {
      setPhase(result?.reason === 'email_mismatch' ? 'error_email' : 'error_generic')
      return
    }
    setPhase('success')
    setTimeout(() => router.push(`/club/${result.club_slug}/plantel`), 1600)
  }

  // Crear cuenta nueva → aceptar
  async function handleSignUp() {
    if (!preview?.email) return
    setAuthLoading(true)
    setAuthError(null)
    const { data, error } = await supabase.auth.signUp({ email: preview.email, password })
    setAuthLoading(false)
    if (error) {
      if (error.message.toLowerCase().includes('already')) {
        setAuthMode('login')
        setAuthError('Ya existe una cuenta con ese email. Ingresá tu contraseña para continuar.')
      } else {
        setAuthError(error.message)
      }
      return
    }
    if (!data.session) {
      setAuthError('Confirmá tu email antes de continuar (revisá tu casilla).')
      return
    }
    await acceptInvitation()
  }

  // Iniciar sesión existente → aceptar
  async function handleSignIn() {
    if (!preview?.email) return
    setAuthLoading(true)
    setAuthError(null)
    const { data, error } = await supabase.auth.signInWithPassword({ email: preview.email, password })
    setAuthLoading(false)
    if (error) {
      setAuthError('Contraseña incorrecta. Revisala e intentá de nuevo.')
      return
    }
    if (!data.session) {
      setAuthError('No se pudo iniciar sesión. Intentá de nuevo.')
      return
    }
    await acceptInvitation()
  }

  // ── Loading ──────────────────────────────────────────────────────────────
  if (phase === 'loading_preview' || !ready) {
    return (
      <Page>
        <Card>
          <div className="flex flex-col items-center py-8">
            <Loader2 className="size-7 animate-spin text-[#72e0a0]" />
            <p className="mt-4 text-[13px] text-white/40">Cargando invitación…</p>
          </div>
        </Card>
      </Page>
    )
  }

  // ── Token inválido ───────────────────────────────────────────────────────
  if (phase === 'invalid_token') {
    return (
      <Page>
        <Card>
          <StateIcon variant="error"><XCircle className="size-7 text-[#f87171]" /></StateIcon>
          <h1 className="mt-5 text-[22px] font-black text-white">Link inválido</h1>
          <p className="mt-2 text-center text-[14px] leading-relaxed text-white/50">
            Este link de invitación no existe o ya expiró.
          </p>
          <a href="/club" className="btn-primary mt-7">
            Ir al panel de club
          </a>
        </Card>
      </Page>
    )
  }

  // ── Ya aceptado ──────────────────────────────────────────────────────────
  if (phase === 'already_accepted') {
    return (
      <Page>
        <Card>
          <StateIcon variant="ok"><CheckCircle className="size-7 text-[#72e0a0]" /></StateIcon>
          <h1 className="mt-5 text-[22px] font-black text-white">Ya sos parte del equipo</h1>
          <p className="mt-2 text-center text-[14px] text-white/50">
            Ya aceptaste la invitación a <strong className="text-white">{preview?.club_name}</strong>.
          </p>
          {preview?.club_slug && (
            <a href={`/club/${preview.club_slug}/plantel`} className="btn-primary mt-7">
              Ir al panel →
            </a>
          )}
        </Card>
      </Page>
    )
  }

  // ── Revocada ─────────────────────────────────────────────────────────────
  if (phase === 'revoked') {
    return (
      <Page>
        <Card>
          <StateIcon variant="error"><XCircle className="size-7 text-[#f87171]" /></StateIcon>
          <h1 className="mt-5 text-[22px] font-black text-white">Invitación revocada</h1>
          <p className="mt-2 text-center text-[14px] text-white/50">
            Esta invitación fue cancelada. Pedile al admin que te envíe una nueva.
          </p>
        </Card>
      </Page>
    )
  }

  // ── Procesando ───────────────────────────────────────────────────────────
  if (phase === 'accepting') {
    return (
      <Page>
        <Card>
          <div className="flex flex-col items-center py-8">
            <Loader2 className="size-7 animate-spin text-[#72e0a0]" />
            <p className="mt-4 text-[13px] text-white/40">Procesando…</p>
          </div>
        </Card>
      </Page>
    )
  }

  // ── Éxito ────────────────────────────────────────────────────────────────
  if (phase === 'success') {
    return (
      <Page>
        <Card>
          <StateIcon variant="ok"><CheckCircle className="size-7 text-[#72e0a0]" /></StateIcon>
          <h1 className="mt-5 text-[22px] font-black text-white">¡Bienvenido al equipo!</h1>
          <p className="mt-2 text-center text-[14px] text-white/50">Redirigiendo al panel…</p>
          <Loader2 className="mt-5 size-5 animate-spin text-[#72e0a0]" />
        </Card>
      </Page>
    )
  }

  // ── Error email mismatch ─────────────────────────────────────────────────
  if (phase === 'error_email') {
    return (
      <Page>
        <Card>
          <StateIcon variant="error"><XCircle className="size-7 text-[#f87171]" /></StateIcon>
          <h1 className="mt-5 text-[22px] font-black text-white">Email incorrecto</h1>
          <p className="mt-2 text-center text-[14px] leading-relaxed text-white/50">
            Esta invitación es para{' '}
            <strong className="text-white">{preview?.email}</strong>.{' '}
            Cerrá sesión e ingresá con ese email.
          </p>
          <button
            onClick={() => supabase.auth.signOut().then(() => router.push(`/club/unirse?token=${token}`))}
            className="btn-ghost mt-7"
          >
            <LogOut className="size-4" /> Cerrar sesión
          </button>
        </Card>
      </Page>
    )
  }

  // ── Error genérico ───────────────────────────────────────────────────────
  if (phase === 'error_generic') {
    return (
      <Page>
        <Card>
          <StateIcon variant="error"><XCircle className="size-7 text-[#f87171]" /></StateIcon>
          <h1 className="mt-5 text-[22px] font-black text-white">Algo salió mal</h1>
          <p className="mt-2 text-center text-[14px] text-white/50">
            Intentalo de nuevo o contactá al admin del club.
          </p>
          <button onClick={() => setPhase('preview')} className="btn-ghost mt-7">
            <RotateCcw className="size-4" /> Reintentar
          </button>
        </Card>
      </Page>
    )
  }

  // ── Preview principal ────────────────────────────────────────────────────
  if (phase === 'preview' && preview) {
    const roleLabel = ROLE_LABELS[preview.role ?? ''] ?? preview.role

    return (
      <Page>
        <Card>
          {/* Club hero */}
          <div className="w-full rounded-2xl bg-gradient-to-br from-[#72e0a0]/10 to-[#3db870]/5 px-5 py-5 text-center"
               style={{ border: '1px solid rgba(114,224,160,0.15)' }}>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#72e0a0]/60">
              Invitación al cuerpo técnico
            </p>
            <p className="mt-2 text-[26px] font-black leading-tight text-white">
              {preview.club_name}
            </p>
          </div>

          {/* Info rows */}
          <div className="mt-4 w-full divide-y divide-white/[0.06] rounded-2xl"
               style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <InfoRow label="Rol asignado" value={roleLabel ?? ''} highlight />
            {preview.invited_by_name && (
              <InfoRow label="Invitado por" value={preview.invited_by_name} />
            )}
          </div>

          {/* CTA — sin sesión */}
          {!session?.user ? (
            authMode === null ? (
              // Paso 1: botón principal
              <div className="mt-5 w-full">
                <button onClick={() => setAuthMode('signup')} className="btn-primary">
                  Unirme al equipo <ArrowRight className="size-4" />
                </button>
              </div>
            ) : (
              // Paso 2: formulario email + contraseña
              <div className="mt-5 w-full">
                {/* Email read-only */}
                <div className="mb-3 rounded-xl px-4 py-3"
                     style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-white/30">
                    {authMode === 'signup' ? 'Crear cuenta con' : 'Iniciar sesión con'}
                  </p>
                  <p className="mt-0.5 text-[14px] font-bold text-white/75">{preview.email}</p>
                </div>

                {/* Contraseña */}
                <div className="relative mb-2">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    placeholder={authMode === 'signup' ? 'Elegí una contraseña' : 'Tu contraseña'}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setAuthError(null) }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') authMode === 'signup' ? void handleSignUp() : void handleSignIn()
                    }}
                    className="w-full rounded-xl px-4 py-3 pr-11 text-[14px] text-white placeholder:text-white/25 focus:outline-none"
                    style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60"
                  >
                    {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>

                {authError && (
                  <p className="mb-2 rounded-lg px-3 py-2 text-[12px] text-[#f87171]"
                     style={{ background: 'rgba(248,113,113,0.08)' }}>
                    {authError}
                  </p>
                )}

                <button
                  onClick={() => void (authMode === 'signup' ? handleSignUp() : handleSignIn())}
                  disabled={authLoading || !password}
                  className="btn-primary"
                >
                  {authLoading ? (
                    <><Loader2 className="size-4 animate-spin" /> {authMode === 'signup' ? 'Creando cuenta…' : 'Ingresando…'}</>
                  ) : authMode === 'signup' ? (
                    <>Crear cuenta y unirme <ArrowRight className="size-4" /></>
                  ) : (
                    <>Ingresar y unirme <ArrowRight className="size-4" /></>
                  )}
                </button>

                <button
                  onClick={() => {
                    setAuthMode(authMode === 'signup' ? 'login' : 'signup')
                    setAuthError(null)
                    setPassword('')
                  }}
                  className="btn-ghost mt-2"
                >
                  {authMode === 'signup' ? '¿Ya tenés cuenta? Iniciar sesión' : 'Crear cuenta nueva'}
                </button>
              </div>
            )
          ) : (
            // CTA — con sesión activa
            <div className="mt-5 w-full">
              <p className="mb-3 text-center text-[12px] text-white/35">
                Vas a unirte con <strong className="text-white/60">{session.user.email}</strong>
              </p>
              <button onClick={() => void acceptInvitation()} className="btn-primary">
                Aceptar invitación <ArrowRight className="size-4" />
              </button>
            </div>
          )}
        </Card>
      </Page>
    )
  }

  return null
}

// ── Layout pieces ────────────────────────────────────────────────────────────

function Page({ children }: { children: React.ReactNode }) {
  return (
    <div style={BG} className="flex flex-col items-center justify-center px-4 py-10">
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
      {children}
      <p className="mt-8 text-[11px] font-medium tracking-wide text-white/20">
        BLOX · Panel de Club
      </p>
    </div>
  )
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="w-full max-w-[380px] rounded-3xl px-6 py-7"
      style={{
        background:    'linear-gradient(160deg, rgba(255,255,255,0.055) 0%, rgba(255,255,255,0.025) 100%)',
        border:        '1px solid rgba(255,255,255,0.09)',
        boxShadow:     '0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)',
        backdropFilter:'blur(20px)',
      }}
    >
      <div className="flex flex-col items-center">
        {children}
      </div>
    </div>
  )
}

function StateIcon({ children, variant }: { children: React.ReactNode; variant: 'ok' | 'error' }) {
  const colors = variant === 'ok'
    ? 'bg-[#72e0a0]/10 ring-[#72e0a0]/20'
    : 'bg-[#f87171]/10 ring-[#f87171]/20'
  return (
    <div className={`flex size-14 items-center justify-center rounded-2xl ring-4 ${colors}`}>
      {children}
    </div>
  )
}

function InfoRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="px-4 py-3.5">
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/35">{label}</p>
      <p className={`mt-0.5 text-[15px] font-bold ${highlight ? 'text-[#72e0a0]' : 'text-white/80'}`}>
        {value}
      </p>
    </div>
  )
}

// ── Exports ──────────────────────────────────────────────────────────────────

export default function UnirseClubPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <StyleOverrides />
      <UnirseInner />
    </Suspense>
  )
}

function PageLoading() {
  return (
    <div style={BG} className="flex flex-col items-center justify-center px-4 py-10">
      <a href="https://getblox.io" className="mb-6 block">
        <Image src="/logo-blox.svg" alt="Blox" width={80} height={37} priority className="h-auto opacity-90 brightness-0 invert" />
      </a>
      <div
        className="flex w-full max-w-[380px] items-center justify-center rounded-3xl py-16"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
      >
        <Loader2 className="size-7 animate-spin text-[#72e0a0]" />
      </div>
    </div>
  )
}

function StyleOverrides() {
  return (
    <style>{`
      .btn-primary {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        width: 100%;
        padding: 13px 24px;
        border-radius: 100px;
        background: linear-gradient(135deg, #3db870 0%, #2a6b4a 100%);
        color: #fff;
        font-size: 15px;
        font-weight: 700;
        font-family: 'DM Sans', system-ui, sans-serif;
        letter-spacing: -0.01em;
        border: none;
        cursor: pointer;
        transition: opacity 0.15s;
        text-decoration: none;
        box-shadow: 0 4px 20px rgba(61,184,112,0.25);
      }
      .btn-primary:hover { opacity: 0.9; }
      .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
      .btn-ghost {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        width: 100%;
        padding: 11px 24px;
        border-radius: 100px;
        background: transparent;
        color: rgba(255,255,255,0.4);
        font-size: 13px;
        font-weight: 600;
        font-family: 'DM Sans', system-ui, sans-serif;
        border: 1px solid rgba(255,255,255,0.08);
        cursor: pointer;
        transition: background 0.15s, color 0.15s;
      }
      .btn-ghost:hover { background: rgba(255,255,255,0.05); color: rgba(255,255,255,0.6); }
    `}</style>
  )
}
