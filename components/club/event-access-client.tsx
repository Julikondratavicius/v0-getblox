'use client'

import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { IconTrophy as Trophy, IconMapPin as MapPin, IconLoader2 as Loader2, IconMail as Mail, IconCheck as Check, IconAlertCircle as AlertCircle, IconArrowRight as ArrowRight } from '@tabler/icons-react'
const CLIENT_TOKEN_KEY = 'blox_ct'

interface PublicEvent {
  id:          string
  type:        string
  title:       string
  starts_at:   string
  time_tbd:    boolean
  location:    string | null
  opponent:    string | null
  is_home:     boolean | null
  club_name:   string | null
  club_slug:   string | null
}

type Phase = 'resolving' | 'email' | 'submitting' | 'sent' | 'not_found' | 'no_access' | 'error'

const FONT: React.CSSProperties = { fontFamily: "'DM Sans', system-ui, sans-serif" }

export function EventAccessClient({ eventId }: { eventId: string }) {
  const [event, setEvent] = useState<PublicEvent | null>(null)
  const [phase, setPhase] = useState<Phase>('resolving')
  const [email, setEmail] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  // Fast-path: si el device ya tiene el token del jugador, ir directo a su agenda.
  useEffect(() => {
    let stored: string | null = null
    try { stored = localStorage.getItem(CLIENT_TOKEN_KEY) } catch { stored = null }
    if (stored) {
      // Directo a responder ESTE partido. Antes caía en la agenda completa y el
      // jugador tenía que buscar solo cuál era el partido del link.
      window.location.replace(`/c/${stored}/convocatoria/${eventId}`)
      return
    }
    void (async () => {
      try {
        const res = await fetch(`/api/club/event-public?event_id=${eventId}`)
        const data = await res.json() as { event?: PublicEvent; error?: string }
        if (!res.ok || !data.event) {
          setPhase('error')
          setErrorMsg(data.error ?? 'No encontramos este evento.')
          return
        }
        setEvent(data.event)
        setPhase('email')
      } catch {
        setPhase('error')
        setErrorMsg('Sin conexión. Probá de nuevo.')
      }
    })()
  }, [eventId])

  async function submitEmail(e: React.FormEvent) {
    e.preventDefault()
    if (phase === 'submitting' || !email.trim()) return
    setPhase('submitting')
    setErrorMsg('')
    try {
      const res = await fetch('/api/club/event-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_id: eventId, email: email.trim() }),
      })
      const data = await res.json() as { found?: boolean; sent?: boolean; reason?: string; error?: string }
      if (!res.ok) { setPhase('error'); setErrorMsg(data.error ?? 'Algo salió mal.'); return }
      if (data.found === false) { setPhase('not_found'); return }
      if (data.sent === false)  { setPhase('no_access'); return }
      setPhase('sent')
    } catch {
      setPhase('error'); setErrorMsg('Sin conexión. Probá de nuevo.')
    }
  }

  // ── Estados de carga / redirección ─────────────────────────────────────────
  if (phase === 'resolving') {
    return (
      <Screen>
        <div className="flex flex-col items-center gap-3 py-16">
          <Loader2 className="size-6 animate-spin text-[#2a6b4a]" />
          <p className="text-[13px] font-semibold text-[#667069]">Abriendo el partido…</p>
        </div>
      </Screen>
    )
  }

  if (phase === 'error') {
    return (
      <Screen>
        <Centered icon={<AlertCircle className="size-7 text-[#dc2626]" />} title="No se pudo abrir"
          subtitle={errorMsg || 'Probá de nuevo más tarde.'} tone="error" />
      </Screen>
    )
  }

  const matchTitle = event?.opponent ? `vs ${event.opponent}` : (event?.title ?? 'Partido')
  const dateStr = event
    ? cap(format(
        new Date(event.starts_at),
        event.time_tbd ? "EEEE d 'de' MMMM · 'Horario a definir'" : "EEEE d 'de' MMMM · HH:mm 'hs'",
        { locale: es },
      ))
    : ''

  return (
    <Screen>
      {/* Card del partido */}
      {event && (
        <div
          className="overflow-hidden rounded-2xl"
          style={{ background: '#1a3829' }}
        >
          <div className="flex flex-col gap-3 p-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#72e0a0]/30 bg-[#72e0a0]/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-[#72e0a0]">
                <Trophy className="size-3" strokeWidth={2.5} /> Convocatoria
              </span>
              {event.club_name && <span className="text-[11px] font-bold text-white/55">{event.club_name}</span>}
            </div>
            <p className="text-[22px] font-black leading-tight text-white">{matchTitle}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-white/60">
              <span className="font-bold text-[#72e0a0]">{dateStr}</span>
              {event.location && (
                <span className="flex items-center gap-1"><MapPin className="size-3" /> {event.location}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Identificación */}
      {phase === 'sent' ? (
        <Centered
          icon={<Check className="size-7 text-[#2a6b4a]" strokeWidth={2.5} />}
          title="Te enviamos el acceso"
          subtitle="Revisá tu correo: te mandamos tu link personal para entrar y responder si vas a estar."
        />
      ) : phase === 'not_found' ? (
        <Centered
          icon={<AlertCircle className="size-7 text-[#d4a024]" />}
          title="No te encontramos en el plantel"
          subtitle="Ese email no figura en este club. Revisá que sea el mismo que le pasaste a tu coach, o pedile que te agregue."
          tone="warn"
        />
      ) : phase === 'no_access' ? (
        <Centered
          icon={<AlertCircle className="size-7 text-[#d4a024]" />}
          title="Falta activar tu acceso"
          subtitle="Estás en el plantel pero todavía no tenés app. Pedile a tu coach que te reenvíe la invitación."
          tone="warn"
        />
      ) : (
        <form onSubmit={submitEmail} className="mt-5">
          <p className="text-[14px] font-bold text-[#0C0E0C]">¿Sos del plantel? Poné tu email para responder</p>
          <p className="mt-1 text-[12px] text-[#667069]">Te mandamos tu acceso personal al correo que cargó tu coach.</p>
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#E7EAE6] bg-white px-3">
            <Mail className="size-4 shrink-0 text-[#b8b7b2]" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@email.com"
              autoComplete="email"
              className="min-h-[48px] w-full bg-transparent text-[15px] text-[#0C0E0C] outline-none placeholder:text-[#b8b7b2]"
            />
          </div>
          <button
            type="submit"
            disabled={phase === 'submitting'}
            className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--admin-btn)] px-5 text-[15px] font-bold text-[var(--admin-btn-fg)] transition-[background-color,transform] hover:bg-[var(--admin-btn-hover)] active:scale-[0.98] disabled:opacity-60"
          >
            {phase === 'submitting'
              ? <Loader2 className="size-4 animate-spin" />
              : <>Enviarme el acceso <ArrowRight className="size-4" /></>}
          </button>
        </form>
      )}
    </Screen>
  )
}

// ── UI helpers ─────────────────────────────────────────────────────────────────

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#FAFBF8]" style={FONT}>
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
        <p className="text-[17px] font-black text-[#0C0E0C]">{title}</p>
        <p className="mt-1.5 text-[13px] leading-5 text-[#667069]">{subtitle}</p>
      </div>
    </div>
  )
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}
