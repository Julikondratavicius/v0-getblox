'use client'

/**
 * /club/unirse?token=xxx — Aceptación de invitación al club.
 *
 * Flujo sin sesión: preview → elegir contraseña (creada server-side) → signIn → panel
 * Flujo con sesión: preview → auto-aceptar → panel
 * Invitación ya aceptada + sesión: redirigir al panel directo
 * Invitación ya aceptada + sin sesión: mostrar mensaje + link a /club/acceder
 */

import Image from 'next/image'
import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEquipoSession } from '@/components/equipo/use-equipo-session'
import { CheckCircle, XCircle, Loader2, ArrowRight, LogOut, RotateCcw, Eye, EyeOff } from 'lucide-react'

// ── Constantes ───────────────────────────────────────────────────────────────

const BG: React.CSSProperties = {
  background: '#0c1e14',
  fontFamily: "'DM Sans', system-ui, sans-serif",
  minHeight:  '100svh',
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
  first_name?: string
  last_name?: string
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

  const [preview, setPreview] = useState<Preview | null>(null)
  const [phase, setPhase]     = useState<Phase>('loading_preview')

  // Formulario de contraseña (sin sesión)
  const [showForm, setShowForm]       = useState(false)
  const [password, setPassword]       = useState('')
  const [showPwd, setShowPwd]         = useState(false)
  const [joinLoading, setJoinLoading] = useState(false)
  const [joinError, setJoinError]     = useState<string | null>(null)

  // Cargar preview de la invitación
  useEffect(() => {
    if (!token) { setPhase('invalid_token'); return }
    supabase.rpc('get_club_invite_preview', { p_token: token }).then(({ data }) => {
      const p = data as Preview | null
      if (!p?.ok)                  { setPhase('invalid_token');    return }
      if (p.status === 'accepted') { setPhase('already_accepted'); setPreview(p); return }
      if (p.status === 'revoked')  { setPhase('revoked');          setPreview(p); return }
      setPreview(p)
      setPhase('preview')
    })
  }, [supabase, token])

  // Invitación ya aceptada + sesión activa → re-ejecutar accept (idempotente)
  // para garantizar que workspace_memberships exista aunque el usuario se
  // haya re-registrado con la misma dirección de email.
  useEffect(() => {
    if (phase === 'already_accepted' && ready && session?.user) {
      void acceptInvitation()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, ready, session])

  // Sesión activa en fase preview → auto-aceptar
  useEffect(() => {
    if (phase === 'preview' && ready && session?.user) {
      void acceptInvitation()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, ready, session])

  // Acepta la invitación (la sesión ya existe en este punto)
  async function acceptInvitation() {
    setPhase('accepting')

    const currentUser = session?.user
    const currentMetadata = (currentUser?.user_metadata ?? {}) as Record<string, unknown>
    const alreadyHasName = ['full_name', 'name', 'first_name'].some((key) => (
      typeof currentMetadata[key] === 'string' && currentMetadata[key].trim().length > 0
    ))
    const invitedFirstName = preview?.first_name?.trim() ?? ''
    const invitedLastName = preview?.last_name?.trim() ?? ''
    const invitedFullName = [invitedFirstName, invitedLastName].filter(Boolean).join(' ')
    const sessionMatchesInvite = currentUser?.email?.toLowerCase() === preview?.email?.toLowerCase()

    if (currentUser && sessionMatchesInvite && !alreadyHasName && invitedFullName) {
      const { error: metadataError } = await supabase.auth.updateUser({
        data: {
          ...currentMetadata,
          first_name: invitedFirstName,
          last_name: invitedLastName,
          full_name: invitedFullName,
        },
      })
      if (metadataError) {
        console.error('[unirse] profile metadata error:', metadataError)
        setPhase('error_generic')
        return
      }
    }

    const { data, error } = await supabase.rpc('accept_club_invitation', { p_token: token })

    if (error) {
      console.error('[unirse] accept_club_invitation RPC error:', error)
      setPhase('error_generic')
      return
    }

    const result = data as { ok: boolean; reason?: string; club_slug?: string } | null
    if (!result?.ok) {
      setPhase(result?.reason === 'email_mismatch' ? 'error_email' : 'error_generic')
      return
    }
    setPhase('success')
    setTimeout(() => router.push(`/club/${result.club_slug}/dashboard`), 1400)
  }

  /**
   * Crear cuenta (o verificar existente) y unirse al club.
   *
   * 1. POST /api/club/signup → crea el usuario server-side con email_confirm:true
   *    (bypasea la confirmación de email). Si ya existe, ignora el error.
   * 2. signInWithPassword → obtiene sesión.
   * 3. acceptInvitation → llama al RPC → redirige.
   */
  async function handleJoin() {
    if (!preview?.email || !password) return
    setJoinLoading(true)
    setJoinError(null)

    // Step 1: crear cuenta vía server (confirmada sin email extra)
    const res  = await fetch('/api/club/signup', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ token, password }),
    })
    const json = await res.json() as { ok?: boolean; error?: string; is_coach?: boolean }

    if (!res.ok || !json.ok) {
      setJoinLoading(false)
      setJoinError(json.error ?? 'No se pudo crear la cuenta.')
      return
    }

    // Step 2: iniciar sesión
    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email:    preview.email,
      password,
    })

    setJoinLoading(false)

    if (signInErr) {
      setJoinError(
        json.is_coach
          ? 'Esa no es tu contraseña de BLOX. Usá la misma con la que entrás al panel de entrenadores.'
          : 'Contraseña incorrecta. Intentá de nuevo.',
      )
      return
    }

    // Step 3: aceptar (la sesión recién se estableció)
    await acceptInvitation()
  }

  // ── Loading ──────────────────────────────────────────────────────────────
  if (phase === 'loading_preview' || !ready) {
    return (
      <Page>
        <Card>
          <div className="flex flex-col items-center py-10">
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
          <a href="/club/acceder" className="btn-ghost mt-7">Ir al panel de club</a>
        </Card>
      </Page>
    )
  }

  // ── Ya aceptado ──────────────────────────────────────────────────────────
  if (phase === 'already_accepted') {
    // Si hay sesión → el effect de arriba redirige al panel; mostrar spinner
    if (session?.user) {
      return (
        <Page>
          <Card>
            <div className="flex flex-col items-center py-10">
              <Loader2 className="size-7 animate-spin text-[#72e0a0]" />
              <p className="mt-4 text-[13px] text-white/40">Redirigiendo al panel…</p>
            </div>
          </Card>
        </Page>
      )
    }
    return (
      <Page>
        <Card>
          <StateIcon variant="ok"><CheckCircle className="size-7 text-[#72e0a0]" /></StateIcon>
          <h1 className="mt-5 text-[22px] font-black text-white">Ya sos parte del equipo</h1>
          <p className="mt-2 text-center text-[14px] leading-relaxed text-white/50">
            Ya aceptaste la invitación a{' '}
            <strong className="text-white">{preview?.club_name}</strong>.
          </p>
          <a href="/club/acceder" className="btn-primary mt-7">
            Ir al panel de club <ArrowRight className="size-4" />
          </a>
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
          <div className="flex flex-col items-center py-10">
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
    const invitedName = [preview.first_name, preview.last_name].filter(Boolean).join(' ')

    return (
      <Page>
        <Card>
          {/* Club hero */}
          <div
            className="w-full rounded-2xl px-5 py-5 text-center"
            style={{
              background: 'rgba(114,224,160,0.08)',
              border: '1px solid rgba(114,224,160,0.15)',
            }}
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#72e0a0]/55">
              Invitación al cuerpo técnico
            </p>
            <p className="mt-2 text-[28px] font-black leading-tight text-white">
              {preview.club_name}
            </p>
          </div>

          {/* Info rows */}
          <div
            className="mt-4 w-full divide-y divide-white/[0.06] rounded-2xl"
            style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.07)',
            }}
          >
            {invitedName && <InfoRow label="Invitación para" value={invitedName} />}
            <InfoRow label="Rol asignado" value={roleLabel ?? ''} highlight />
            {preview.invited_by_name && (
              <InfoRow label="Invitado por" value={preview.invited_by_name} />
            )}
          </div>

          {/* ── Sesión activa: auto-aceptar (spinner) ── */}
          {session?.user ? (
            <div className="mt-6 flex flex-col items-center">
              <Loader2 className="size-6 animate-spin text-[#72e0a0]" />
              <p className="mt-3 text-[13px] text-white/40">Procesando tu invitación…</p>
            </div>
          ) : !showForm ? (
            /* ── Sin sesión, paso 1: botón principal ── */
            <div className="mt-6 w-full">
              <button onClick={() => setShowForm(true)} className="btn-primary">
                Unirme al equipo <ArrowRight className="size-4" />
              </button>
            </div>
          ) : (
            /* ── Sin sesión, paso 2: elegir contraseña ── */
            <div className="mt-6 w-full">
              {/* Divisor */}
              <div className="mb-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/25">
                  Creá tu acceso
                </span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              {/* Email chip */}
              <div className="mb-4 flex items-center gap-2.5 rounded-xl px-3.5 py-2.5"
                   style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#72e0a0]/15">
                  <div className="size-2 rounded-full bg-[#72e0a0]" />
                </div>
                <span className="text-[13px] font-medium text-white/60">{preview.email}</span>
              </div>

              {/* Campo contraseña */}
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.1em] text-white/30">
                Elegí una contraseña
              </label>
              <div className="relative mb-1">
                <input
                  type={showPwd ? 'text' : 'password'}
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setJoinError(null) }}
                  onKeyDown={(e) => e.key === 'Enter' && void handleJoin()}
                  className="w-full rounded-xl px-4 py-3.5 pr-11 text-[15px] text-white placeholder:text-white/20 focus:outline-none"
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.12)',
                  }}
                  autoFocus
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                >
                  {showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>

              {/* Error */}
              {joinError && (
                <p
                  className="mb-3 mt-2 rounded-xl px-3.5 py-2.5 text-[13px] leading-snug text-[#f87171]"
                  style={{ background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.15)' }}
                >
                  {joinError}
                </p>
              )}

              {/* Botón principal */}
              <button
                onClick={() => void handleJoin()}
                disabled={joinLoading || password.length < 6}
                className="btn-primary mt-3"
              >
                {joinLoading ? (
                  <><Loader2 className="size-4 animate-spin" /> Accediendo…</>
                ) : (
                  <>Acceder al panel <ArrowRight className="size-4" /></>
                )}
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
      className="w-full max-w-[400px] rounded-3xl px-6 py-7"
      style={{
        background:     'rgba(255,255,255,0.04)',
        border:         '1px solid rgba(255,255,255,0.09)',
        boxShadow:      '0 20px 60px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06)',
        backdropFilter: 'blur(20px)',
      }}
    >
      <div className="flex flex-col items-center">{children}</div>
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
    <div className="px-4 py-4">
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/30">{label}</p>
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
        <Image
          src="/logo-blox.svg"
          alt="Blox"
          width={80}
          height={37}
          priority
          className="h-auto opacity-90 brightness-0 invert"
        />
      </a>
      <div
        className="flex w-full max-w-[400px] items-center justify-center rounded-3xl py-16"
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
        gap: 8px;
        width: 100%;
        padding: 14px 24px;
        border-radius: 100px;
        background: #1a3829;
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
      .btn-primary:disabled { opacity: 0.45; cursor: not-allowed; }
      .btn-ghost {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        width: 100%;
        padding: 12px 24px;
        border-radius: 100px;
        background: transparent;
        color: rgba(255,255,255,0.4);
        font-size: 13px;
        font-weight: 600;
        font-family: 'DM Sans', system-ui, sans-serif;
        border: 1px solid rgba(255,255,255,0.08);
        cursor: pointer;
        transition: background 0.15s, color 0.15s;
        text-decoration: none;
      }
      .btn-ghost:hover { background: rgba(255,255,255,0.05); color: rgba(255,255,255,0.6); }
    `}</style>
  )
}
