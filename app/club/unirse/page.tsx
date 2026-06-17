'use client'

/**
 * /club/unirse?token=xxx — Página de aceptación de invitación al club.
 *
 * Vive FUERA del (panel) layout porque el usuario puede llegar sin sesión activa.
 * Flow:
 *  1. Carga preview del invite (RPC sin auth requerida).
 *  2. Si no hay sesión → muestra login prompt.
 *  3. Si hay sesión → botón "Aceptar invitación".
 *  4. Al aceptar → RPC accept_club_invitation → redirect a /club/[slug]/plantel.
 *
 * Nota: useSearchParams requiere Suspense en Next.js App Router.
 * El default export envuelve UnirseInner en <Suspense>.
 */

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEquipoSession } from '@/components/equipo/use-equipo-session'
import { CLUB_BG } from '@/components/club/brand'
import { CheckCircle, XCircle, Loader2, ShieldCheck } from 'lucide-react'

const ROLE_LABELS: Record<string, string> = {
  head_coach:      'Head Coach',
  assistant_coach: 'Entrenador Asistente',
  strength_coach:  'Preparador Físico',
  physio:          'Kinesiólogo',
  nutritionist:    'Nutricionista',
  doctor:          'Médico',
  club_admin:      'Admin del Club',
}

type Preview = {
  ok: boolean
  reason?: string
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

function UnirseInner() {
  const searchParams  = useSearchParams()
  const router        = useRouter()
  const { supabase, session, ready } = useEquipoSession()

  const token = searchParams.get('token') ?? ''

  const [preview, setPreview] = useState<Preview | null>(null)
  const [phase, setPhase]     = useState<Phase>('loading_preview')

  // Cargar preview apenas tengamos el supabase client (no necesita sesión)
  useEffect(() => {
    if (!token) { setPhase('invalid_token'); return }

    supabase.rpc('get_club_invite_preview', { p_token: token }).then(({ data }) => {
      const p = data as Preview | null
      if (!p?.ok) { setPhase('invalid_token'); return }
      if (p.status === 'accepted') { setPhase('already_accepted'); setPreview(p); return }
      if (p.status === 'revoked')  { setPhase('revoked');          setPreview(p); return }
      setPreview(p)
      setPhase('preview')
    })
  }, [supabase, token])

  async function handleAccept() {
    if (!session?.user) return
    setPhase('accepting')

    const { data } = await supabase.rpc('accept_club_invitation', { p_token: token })
    const result = data as { ok: boolean; reason?: string; club_slug?: string } | null

    if (!result?.ok) {
      if (result?.reason === 'email_mismatch') { setPhase('error_email'); return }
      setPhase('error_generic'); return
    }

    setPhase('success')
    setTimeout(() => {
      router.push(`/club/${result.club_slug}/plantel`)
    }, 1600)
  }

  // ── Skeleton mientras carga la preview ──────────────────────────────────
  if (phase === 'loading_preview' || !ready) {
    return (
      <Shell>
        <div className="flex h-20 items-center justify-center">
          <Loader2 className="size-7 animate-spin text-[#72e0a0]" />
        </div>
      </Shell>
    )
  }

  // ── Token inválido ───────────────────────────────────────────────────────
  if (phase === 'invalid_token') {
    return (
      <Shell>
        <Icon variant="error"><XCircle className="size-8 text-[#f87171]" /></Icon>
        <h1 className="mt-4 text-[20px] font-black text-white">Link inválido</h1>
        <p className="mt-2 text-center text-[14px] leading-relaxed text-white/60">
          Este link de invitación no existe o ya expiró.
        </p>
        <a href="/club" className="mt-6 inline-block rounded-full bg-[#72e0a0] px-6 py-2.5 text-[14px] font-bold text-[#0c1e14]">
          Ir al panel de club
        </a>
      </Shell>
    )
  }

  // ── Ya aceptado ──────────────────────────────────────────────────────────
  if (phase === 'already_accepted') {
    return (
      <Shell>
        <Icon variant="ok"><CheckCircle className="size-8 text-[#72e0a0]" /></Icon>
        <h1 className="mt-4 text-[20px] font-black text-white">Invitación ya aceptada</h1>
        <p className="mt-2 text-center text-[14px] leading-relaxed text-white/60">
          Ya sos parte de <strong className="text-white">{preview?.club_name}</strong>.
        </p>
        {preview?.club_slug && (
          <a href={`/club/${preview.club_slug}/plantel`} className="mt-6 inline-block rounded-full bg-[#72e0a0] px-6 py-2.5 text-[14px] font-bold text-[#0c1e14]">
            Ir al panel →
          </a>
        )}
      </Shell>
    )
  }

  // ── Revocada ─────────────────────────────────────────────────────────────
  if (phase === 'revoked') {
    return (
      <Shell>
        <Icon variant="error"><XCircle className="size-8 text-[#f87171]" /></Icon>
        <h1 className="mt-4 text-[20px] font-black text-white">Invitación revocada</h1>
        <p className="mt-2 text-center text-[14px] leading-relaxed text-white/60">
          Esta invitación fue cancelada. Pedí que te reenvíen una nueva.
        </p>
      </Shell>
    )
  }

  // ── Éxito ────────────────────────────────────────────────────────────────
  if (phase === 'success') {
    return (
      <Shell>
        <Icon variant="ok"><CheckCircle className="size-8 text-[#72e0a0]" /></Icon>
        <h1 className="mt-4 text-[20px] font-black text-white">¡Bienvenido al equipo!</h1>
        <p className="mt-2 text-center text-[14px] text-white/60">Redirigiendo al panel…</p>
        <Loader2 className="mt-4 size-5 animate-spin text-[#72e0a0]" />
      </Shell>
    )
  }

  // ── Error email mismatch ─────────────────────────────────────────────────
  if (phase === 'error_email') {
    return (
      <Shell>
        <Icon variant="error"><XCircle className="size-8 text-[#f87171]" /></Icon>
        <h1 className="mt-4 text-[20px] font-black text-white">Email incorrecto</h1>
        <p className="mt-2 text-center text-[14px] leading-relaxed text-white/60">
          Esta invitación fue enviada a otro email. Iniciá sesión con{' '}
          <strong className="text-white">el email correcto</strong> para aceptar.
        </p>
        <button
          onClick={() => supabase.auth.signOut().then(() => router.push(`/club/unirse?token=${token}`))}
          className="mt-6 inline-block rounded-full border border-white/20 px-6 py-2.5 text-[14px] font-semibold text-white/80 hover:bg-white/10"
        >
          Cerrar sesión y reintentar
        </button>
      </Shell>
    )
  }

  // ── Error genérico ───────────────────────────────────────────────────────
  if (phase === 'error_generic') {
    return (
      <Shell>
        <Icon variant="error"><XCircle className="size-8 text-[#f87171]" /></Icon>
        <h1 className="mt-4 text-[20px] font-black text-white">Algo salió mal</h1>
        <p className="mt-2 text-center text-[14px] text-white/60">Intentalo de nuevo o contactá al admin del club.</p>
        <button
          onClick={() => setPhase('preview')}
          className="mt-6 rounded-full bg-[#72e0a0] px-6 py-2.5 text-[14px] font-bold text-[#0c1e14]"
        >
          Reintentar
        </button>
      </Shell>
    )
  }

  // ── Preview principal ────────────────────────────────────────────────────
  if ((phase as string) === 'preview' && preview) {
    const isAccepting = (phase as string) === 'accepting'
    const roleLabel = ROLE_LABELS[preview.role ?? ''] ?? preview.role

    return (
      <Shell>
        <div className="flex size-14 items-center justify-center rounded-2xl bg-[#72e0a0]/10">
          <ShieldCheck className="size-7 text-[#72e0a0]" strokeWidth={1.75} />
        </div>

        <h1 className="mt-4 text-center text-[22px] font-black leading-tight text-white">
          Invitación al cuerpo técnico
        </h1>

        <div className="mt-5 w-full rounded-2xl border border-white/10 bg-white/5 p-5">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#72e0a0]/70">Club</p>
          <p className="mt-0.5 text-[18px] font-black text-white">{preview.club_name}</p>
          <div className="mt-3 border-t border-white/10 pt-3">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#72e0a0]/70">Rol asignado</p>
            <p className="mt-0.5 text-[16px] font-bold text-white">{roleLabel}</p>
          </div>
          {preview.invited_by_name && (
            <div className="mt-3 border-t border-white/10 pt-3">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[#72e0a0]/70">Invitado por</p>
              <p className="mt-0.5 text-[14px] text-white/80">{preview.invited_by_name}</p>
            </div>
          )}
        </div>

        {!session?.user ? (
          // Sin sesión: login prompt
          <div className="mt-6 w-full text-center">
            <p className="mb-3 text-[14px] text-white/60">Necesitás iniciar sesión para aceptar la invitación.</p>
            <a
              href={`/blox/admin/login?next=${encodeURIComponent(`/club/unirse?token=${token}`)}`}
              className="inline-block w-full rounded-full bg-[#72e0a0] py-3 text-center text-[15px] font-bold text-[#0c1e14] transition-opacity hover:opacity-90"
            >
              Iniciar sesión para unirse →
            </a>
          </div>
        ) : (
          // Con sesión: botón de aceptar
          <div className="mt-6 w-full">
            <p className="mb-3 text-center text-[13px] text-white/50">
              Vas a unirte como <strong className="text-white/80">{roleLabel}</strong> con el email{' '}
              <strong className="text-white/80">{session.user.email}</strong>
            </p>
            <button
              onClick={handleAccept}
              className="w-full rounded-full bg-[#72e0a0] py-3 text-[15px] font-bold text-[#0c1e14] transition-opacity hover:opacity-90 disabled:opacity-60"
              disabled={isAccepting}
            >
              Aceptar invitación →
            </button>
            <button
              onClick={() => supabase.auth.signOut()}
              className="mt-3 w-full rounded-full border border-white/10 py-2.5 text-[13px] text-white/50 hover:bg-white/5"
            >
              Usar otra cuenta
            </button>
          </div>
        )}
      </Shell>
    )
  }

  return null
}

export default function UnirseClubPage() {
  return (
    <Suspense fallback={<ShellLoading />}>
      <UnirseInner />
    </Suspense>
  )
}

function ShellLoading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-5 py-12" style={CLUB_BG}>
      <div
        className="flex w-full max-w-sm items-center justify-center rounded-3xl border border-white/10 bg-white/[0.04] px-6 py-16 backdrop-blur-sm"
        style={{ boxShadow: '0 8px 40px rgba(0,0,0,.4)' }}
      >
        <Loader2 className="size-7 animate-spin text-[#72e0a0]" />
      </div>
      <p className="mt-6 text-[12px] text-white/30">BLOX · Panel de Club</p>
    </div>
  )
}

// ── Sub-componentes ──────────────────────────────────────────────────────────

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-5 py-12" style={CLUB_BG}>
      <div
        className="w-full max-w-sm rounded-3xl border border-white/10 bg-white/[0.04] px-6 py-8 backdrop-blur-sm"
        style={{ boxShadow: '0 8px 40px rgba(0,0,0,.4)' }}
      >
        <div className="flex flex-col items-center">
          {children}
        </div>
      </div>
      <p className="mt-6 text-[12px] text-white/30">BLOX · Panel de Club</p>
    </div>
  )
}

function Icon({ children, variant }: { children: React.ReactNode; variant: 'ok' | 'error' }) {
  const bg = variant === 'ok' ? 'bg-[#72e0a0]/10' : 'bg-[#f87171]/10'
  return (
    <div className={`flex size-14 items-center justify-center rounded-2xl ${bg}`}>
      {children}
    </div>
  )
}
