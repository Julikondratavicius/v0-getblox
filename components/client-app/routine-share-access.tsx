'use client'

import { useEffect, useState } from 'react'
import {
  IconBarbell as Dumbbell,
  IconCalendar as Calendar,
  IconListCheck as ListChecks,
  IconLoader2 as Loader2,
  IconCheck as Check,
  IconAlertCircle as AlertCircle,
  IconArrowRight as ArrowRight,
  IconEye as Eye,
} from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { StudentAuthScreen } from '@/components/client-app/student-auth-screen'
import { OpenInApp } from '@/components/client-app/open-in-app'

const PENDING_SHARE_KEY = 'blox_pending_share'
const BG = '#1a3829'
const FONT: React.CSSProperties = { fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }

type Hero = {
  name: string
  duration_weeks: number | null
  day_count: number
  exercise_count: number
  coach_name: string | null
  club_name: string | null
}

type Phase = 'resolving' | 'hero' | 'auth' | 'claiming' | 'done' | 'out_of_scope' | 'is_coach' | 'no_ficha' | 'unavailable' | 'error'

export function RoutineShareAccess({ token }: { token: string }) {
  const [hero, setHero] = useState<Hero | null>(null)
  const [phase, setPhase] = useState<Phase>('resolving')
  const [scope, setScope] = useState<{ coach: string | null; club: string | null }>({ coach: null, club: null })

  // Al abrir: guardar el token pendiente (sobrevive redirects de OAuth/OTP/email),
  // traer el hero y, si ya hay sesión, intentar tomar la rutina directo.
  useEffect(() => {
    try { localStorage.setItem(PENDING_SHARE_KEY, token) } catch { /* ignore */ }

    let cancelled = false
    void (async () => {
      // Hero público (contexto pre-login).
      try {
        const res = await fetch(`/api/routine/share-public?token=${encodeURIComponent(token)}`)
        if (cancelled) return
        if (!res.ok) { setPhase('unavailable'); return }
        setHero(await res.json() as Hero)
      } catch {
        if (!cancelled) { setPhase('error'); return }
      }

      // ¿Ya está logueado? → tomar la rutina directo.
      const supabase = createBrowserSupabase()
      const { data: { session } } = await supabase.auth.getSession()
      if (cancelled) return
      if (session) {
        void claim(session.access_token)
      } else {
        setPhase('hero')
      }
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  async function claim(accessToken: string) {
    setPhase('claiming')
    try {
      const res = await fetch('/api/routine/share-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ share_token: token }),
      })
      const data = await res.json() as {
        ok?: boolean; client_token?: string; reason?: string; coach_name?: string | null; club_name?: string | null
      }
      if (data.ok && data.client_token) {
        try { localStorage.removeItem(PENDING_SHARE_KEY) } catch { /* ignore */ }
        setPhase('done')
        setTimeout(() => { window.location.replace(`/c/${data.client_token}/rutina`) }, 900)
        return
      }
      if (data.reason === 'no_ficha') {
        // Sesión sin identidad en BLOX (p. ej. Google de alguien no cargado en
        // ningún club): la cerramos para no dejar una sesión huérfana colgada.
        try { await createBrowserSupabase().auth.signOut() } catch { /* ignore */ }
        try { localStorage.removeItem(PENDING_SHARE_KEY) } catch { /* ignore */ }
        setScope({ coach: data.coach_name ?? null, club: data.club_name ?? null })
        setPhase('no_ficha')
        return
      }
      if (data.reason === 'out_of_scope' || data.reason === 'is_coach') {
        setScope({ coach: data.coach_name ?? null, club: data.club_name ?? null })
        setPhase(data.reason)
        return
      }
      if (data.reason === 'unavailable') { setPhase('unavailable'); return }
      setPhase('error')
    } catch {
      setPhase('error')
    }
  }

  async function handleAuthSuccess() {
    const supabase = createBrowserSupabase()
    const { data: { session } } = await supabase.auth.getSession()
    if (session) void claim(session.access_token)
    else setPhase('error')
  }

  // ── Auth (login / registro por DNI) ────────────────────────────────────────
  if (phase === 'auth') {
    return <StudentAuthScreen onSuccess={handleAuthSuccess} />
  }

  // ── Estados de pantalla completa ────────────────────────────────────────────
  if (phase === 'resolving' || phase === 'claiming') {
    return (
      <FullScreen>
        <Loader2 className="size-7 animate-spin text-[#72e0a0]" />
        <p className="text-[13px] font-semibold text-white/50">
          {phase === 'claiming' ? 'Preparando tu rutina…' : 'Abriendo…'}
        </p>
      </FullScreen>
    )
  }

  if (phase === 'done') {
    return (
      <FullScreen>
        <span className="flex size-16 items-center justify-center rounded-2xl bg-[#72e0a0]/15">
          <Check className="size-8 text-[#72e0a0]" strokeWidth={2.5} />
        </span>
        <div className="text-center">
          <p className="text-[20px] font-black text-white">¡Rutina lista!</p>
          {hero && <p className="mt-1 text-[14px] text-white/55">{hero.name} ya está en tu app.</p>}
        </div>
        {/* El que llegó por WhatsApp teniendo la app puesta: acá se entera. */}
        <div className="w-full max-w-sm px-6">
          <OpenInApp />
        </div>
      </FullScreen>
    )
  }

  if (phase === 'unavailable') {
    return (
      <Screen>
        <Centered
          icon={<AlertCircle className="size-7 text-[#d4a024]" />}
          title="Este link ya no está disponible"
          subtitle="El link fue desactivado o la rutina cambió. Pedile uno nuevo a tu coach."
          tone="warn"
        />
      </Screen>
    )
  }

  if (phase === 'out_of_scope') {
    const who = scope.club ?? (scope.coach ? `${scope.coach}` : 'tu coach')
    return (
      <Screen>
        {hero && <HeroCard hero={hero} />}
        <Centered
          icon={<AlertCircle className="size-7 text-[#d4a024]" />}
          title="Esta rutina no es para tu cuenta"
          subtitle={`Es de ${who}. Si entrenás ahí, pedile que te sume con tu documento y volvé a abrir el link.`}
          tone="warn"
        />
      </Screen>
    )
  }

  if (phase === 'is_coach') {
    return (
      <Screen>
        {hero && <HeroCard hero={hero} />}
        <Centered
          icon={<Eye className="size-7 text-[#2a6b4a]" />}
          title="Sos el coach de esta rutina"
          subtitle="Así la ven tus atletas cuando abren el link. Compartilo en tu grupo para que la tomen y empiecen a entrenar."
          tone="ok"
        />
      </Screen>
    )
  }

  if (phase === 'no_ficha') {
    const who = scope.club ?? scope.coach ?? 'tu coach'
    return (
      <Screen>
        {hero && <HeroCard hero={hero} />}
        <Centered
          icon={<AlertCircle className="size-7 text-[#d4a024]" />}
          title="No pudimos identificarte"
          subtitle={`Si ${who} te cargó, entrá con tu documento. Si no estás en el plantel, pedile que te sume.`}
          tone="warn"
        />
        <button
          type="button"
          onClick={() => setPhase('auth')}
          className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-bold text-(color:--app-btn-fg) transition-transform active:scale-[0.98]"
          style={{ background: 'var(--app-btn)' }}
        >
          Entrar con mi documento <ArrowRight className="size-4" />
        </button>
      </Screen>
    )
  }

  if (phase === 'error') {
    return (
      <Screen>
        <Centered
          icon={<AlertCircle className="size-7 text-[#dc2626]" />}
          title="No se pudo abrir"
          subtitle="Probá de nuevo en un momento."
          tone="error"
        />
      </Screen>
    )
  }

  // ── Hero (logged out) ───────────────────────────────────────────────────────
  return (
    <Screen>
      {hero && <HeroCard hero={hero} />}
      <div className="mt-6">
        <p className="text-[14px] font-bold text-[#0A0A0A]">Entrá para empezar tu rutina</p>
        <p className="mt-1 text-[12px] text-[#525252]">
          Iniciá sesión o creá tu cuenta con tu documento. Es gratis.
        </p>
        <button
          type="button"
          onClick={() => setPhase('auth')}
          className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-5 text-[15px] font-bold text-(color:--app-btn-fg) transition-transform active:scale-[0.98]"
          style={{ background: 'var(--app-btn)' }}
        >
          Entrar y empezar <ArrowRight className="size-4" />
        </button>
      </div>
    </Screen>
  )
}

// ── UI ──────────────────────────────────────────────────────────────────────

function HeroCard({ hero }: { hero: Hero }) {
  const chips: string[] = []
  if (hero.duration_weeks) chips.push(`${hero.duration_weeks} ${hero.duration_weeks === 1 ? 'semana' : 'semanas'}`)
  if (hero.day_count) chips.push(`${hero.day_count} ${hero.day_count === 1 ? 'día' : 'días'}`)
  if (hero.exercise_count) chips.push(`${hero.exercise_count} ejercicios`)
  const from = hero.club_name ?? hero.coach_name

  return (
    <div className="overflow-hidden rounded-2xl" style={{ background: BG }}>
      <div className="flex flex-col gap-3 p-5">
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#72e0a0]/30 bg-[#72e0a0]/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#72e0a0]">
          <Dumbbell className="size-3" strokeWidth={2.5} /> Tu rutina
        </span>
        <p className="text-[24px] font-black leading-tight text-white">{hero.name}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-white/60">
          {chips.map((c, i) => (
            <span key={i} className="flex items-center gap-1">
              {i === 0 ? <Calendar className="size-3" /> : i === 2 ? <ListChecks className="size-3" /> : null}
              {c}
            </span>
          ))}
        </div>
        {from && <p className="text-[12px] font-bold text-[#72e0a0]">de {from}</p>}
      </div>
    </div>
  )
}

function FullScreen({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 px-6" style={{ background: BG, ...FONT }}>
      {children}
    </div>
  )
}

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-[100dvh] bg-[#FAFAFA]" style={FONT}>
      <div className="mx-auto w-full max-w-md px-4 pt-[max(2rem,env(safe-area-inset-top))] pb-10">
        <p className="mb-5 text-center text-[13px] font-black uppercase tracking-[0.2em] text-[#2a6b4a]">BLOX</p>
        {children}
      </div>
    </div>
  )
}

function Centered({
  icon, title, subtitle, tone = 'ok',
}: {
  icon: React.ReactNode
  title: string
  subtitle: string
  tone?: 'ok' | 'warn' | 'error'
}) {
  const bg = tone === 'error' ? '#fee2e2' : tone === 'warn' ? '#fef3c7' : '#f0f9f4'
  return (
    <div className="mt-6 flex flex-col items-center gap-4 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl" style={{ background: bg }}>{icon}</span>
      <div>
        <p className="text-[17px] font-black text-[#0A0A0A]">{title}</p>
        <p className="mt-1.5 text-[13px] leading-5 text-[#525252]">{subtitle}</p>
      </div>
    </div>
  )
}
