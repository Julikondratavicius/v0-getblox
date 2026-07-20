'use client'

// Cierre de sesión en 3 beats (peak-end rule): el momento de mayor emoción
// del producto merece más que un tilde.
//   Beat 1 — Evidencia: lo que hiciste, en tus números. Sin celebración.
//   Beat 2 — Progreso: anillo semanal + racha. Acá vive la emoción.
//   Beat 3 — Descubrimiento: solo si hay algo real (PR, récord, hito).
// El atleta avanza con un tap; nada se auto-reproduce.

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  IconCheck,
  IconClock,
  IconBarbell,
  IconGauge,
  IconFlame,
  IconTrophy,
  IconTrendingUp,
  IconSparkles,
  IconHome,
  IconShare2,
  IconShieldCheck,
} from '@tabler/icons-react'
import {
  MILESTONE_COPY,
  type Discovery,
  type WeekState,
} from '@/lib/weekly-streak'

// ─── Anillo semanal (SVG, animado al montar) ─────────────────────────────────

function WeekRing({ done, goal, size = 120 }: { done: number; goal: number; size?: number }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    const t = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(t)
  }, [])

  const stroke = 9
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const progress = Math.min(1, goal > 0 ? done / goal : 0)
  const offset = circ * (1 - (mounted ? progress : Math.max(0, progress - 1 / Math.max(goal, 1))))

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none" strokeWidth={stroke}
          stroke="var(--app-surface-4)"
        />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none" strokeWidth={stroke} strokeLinecap="round"
          stroke="var(--app-accent)"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-[26px] font-black leading-none text-(color:--app-text)">
          {done}<span className="text-[16px] font-bold text-(color:--app-text-muted)">/{goal}</span>
        </p>
        <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-(color:--app-text-muted)">
          esta semana
        </p>
      </div>
    </div>
  )
}

// ─── Fila de stat del beat 1 ─────────────────────────────────────────────────

function StatRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-(color:--app-border-3) bg-(--app-surface) px-4 py-3.5">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-(--app-accent-soft) text-(color:--app-accent-fg)">
        {icon}
      </div>
      <p className="flex-1 text-[13px] font-semibold text-(color:--app-text-muted)">{label}</p>
      <p className="text-[16px] font-black text-(color:--app-text)">{value}</p>
    </div>
  )
}

// ─── Copy del descubrimiento ─────────────────────────────────────────────────

function discoveryContent(d: Discovery): { kicker: string; title: string; detail: string; shareText: string } {
  if (d.type === 'pr') {
    const gain = Math.round((d.weightKg - d.prevWeightKg) * 10) / 10
    return {
      kicker: 'Nuevo récord personal',
      title: `${d.exerciseName} · ${d.weightKg} kg`,
      detail: `+${gain} kg sobre tu mejor marca anterior (${d.prevWeightKg} kg).`,
      shareText: `Nuevo PR en ${d.exerciseName}: ${d.weightKg} kg 🏋️ (+${gain} kg) — entrenando con Blox`,
    }
  }
  if (d.type === 'top_volume_month') {
    return {
      kicker: 'Récord del mes',
      title: `${d.volumeKg.toLocaleString('es-AR')} kg movidos`,
      detail: 'Tu sesión de mayor volumen de los últimos 30 días.',
      shareText: `Hoy moví ${d.volumeKg.toLocaleString('es-AR')} kg — mi mejor sesión del mes 💪 entrenando con Blox`,
    }
  }
  const copy = MILESTONE_COPY[d.milestoneId]
  return {
    kicker: 'Hito desbloqueado',
    title: copy.title,
    detail: copy.subtitle,
    shareText: `${copy.title} entrenando con Blox 💪`,
  }
}

// ─── Componente principal ────────────────────────────────────────────────────

export function SessionClose({
  clientToken,
  elapsed,
  exerciseCount,
  rpe,
  volumeKg,
  dayName,
  weekIsDeload,
  weekState,
  discovery,
}: {
  clientToken: string
  elapsed: number
  exerciseCount: number
  rpe: number | null
  volumeKg: number
  dayName: string | null
  weekIsDeload: boolean
  weekState: WeekState | null
  discovery: Discovery | null
}) {
  const hasProgress = !!weekState && weekState.goal !== null
  const beats = useMemo(() => {
    const list: Array<'evidence' | 'progress' | 'discovery'> = ['evidence']
    if (hasProgress) list.push('progress')
    if (discovery) list.push('discovery')
    return list
  }, [hasProgress, discovery])

  const [beatIndex, setBeatIndex] = useState(0)
  const beat = beats[beatIndex]!
  const isLast = beatIndex === beats.length - 1

  const mm = Math.floor(elapsed / 60)
  const ss = elapsed % 60
  const timeLabel = `${mm.toString().padStart(2, '0')}:${ss.toString().padStart(2, '0')}`

  const disc = discovery ? discoveryContent(discovery) : null

  async function share() {
    if (!disc) return
    try {
      if (navigator.share) {
        await navigator.share({ text: disc.shareText })
      } else {
        window.open(`https://wa.me/?text=${encodeURIComponent(disc.shareText)}`, '_blank')
      }
    } catch {
      // El atleta canceló el share — no es un error.
    }
  }

  // La semana quedó cumplida recién con ESTA sesión → la racha merece escena.
  const justClosedWeek = !!weekState && weekState.weekDone && weekState.goal !== null
    && weekState.weekSessions === weekState.goal

  return (
    <div
      className="flex min-h-screen flex-col px-6 pb-8 text-center"
      style={{
        fontFamily: 'var(--font-dm-sans), system-ui, sans-serif',
        paddingTop: 'max(48px, env(safe-area-inset-top, 48px))',
      }}
    >
      {/* Indicador de beats */}
      {beats.length > 1 && (
        <div className="mb-8 flex justify-center gap-1.5">
          {beats.map((b, i) => (
            <span
              key={b}
              className="h-1.5 rounded-full transition-[width,background-color] duration-300"
              style={{
                width: i === beatIndex ? 20 : 6,
                background: i <= beatIndex ? 'var(--app-accent)' : 'var(--app-surface-4)',
              }}
            />
          ))}
        </div>
      )}

      {/* ── Beat 1: Evidencia ─────────────────────────────────────────────── */}
      {beat === 'evidence' && (
        <div key="evidence" className="flex flex-1 flex-col animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div
            className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl"
            style={{ background: 'var(--app-accent-soft)' }}
          >
            <IconCheck className="size-8 text-(--app-accent-fg)" stroke={2.5} />
          </div>
          <h2 className="text-[24px] font-black leading-tight text-(color:--app-text)">
            {dayName ? `Cerraste ${dayName}` : 'Sesión completada'}
          </h2>
          <p className="mt-1.5 text-[13px] text-(color:--app-text-muted)">
            Tu entrenador ya lo tiene en su panel.
          </p>

          <div className="mt-7 space-y-2 text-left">
            <StatRow icon={<IconClock className="size-4.5" stroke={2} />} label="Duración" value={timeLabel} />
            <StatRow icon={<IconBarbell className="size-4.5" stroke={2} />} label="Ejercicios" value={String(exerciseCount)} />
            {rpe !== null && (
              <StatRow icon={<IconGauge className="size-4.5" stroke={2} />} label="Esfuerzo percibido" value={`${rpe}/10`} />
            )}
            {volumeKg > 0 && (
              <StatRow
                icon={<IconTrendingUp className="size-4.5" stroke={2} />}
                label="Volumen movido"
                value={`${volumeKg.toLocaleString('es-AR')} kg`}
              />
            )}
          </div>
        </div>
      )}

      {/* ── Beat 2: Progreso semanal ──────────────────────────────────────── */}
      {beat === 'progress' && weekState && weekState.goal !== null && (
        <div key="progress" className="flex flex-1 flex-col items-center animate-in fade-in slide-in-from-bottom-2 duration-500">
          <h2 className="text-[24px] font-black leading-tight text-(color:--app-text)">
            {weekState.weekDone ? 'Semana cumplida' : 'Un paso más'}
          </h2>
          <p className="mt-1.5 text-[13px] text-(color:--app-text-muted)">
            {weekState.weekDone
              ? 'Hiciste todo lo que tu coach planificó.'
              : `Te ${weekState.goal - weekState.weekSessions === 1 ? 'falta 1 sesión' : `faltan ${weekState.goal - weekState.weekSessions} sesiones`} para cerrar la semana.`}
          </p>

          <div className="mt-8">
            <WeekRing done={weekState.weekSessions} goal={weekState.goal} />
          </div>

          {weekState.streakWeeks > 0 && (
            <div
              className="mt-8 flex items-center gap-3 rounded-2xl px-5 py-4"
              style={{ background: 'var(--app-accent-soft)' }}
            >
              <IconFlame className="size-7 shrink-0 text-(--app-accent-fg)" stroke={1.75} />
              <div className="text-left">
                <p className="text-[18px] font-black leading-none text-(color:--app-accent-strong-text)">
                  {weekState.streakWeeks} {weekState.streakWeeks === 1 ? 'semana' : 'semanas'}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-(color:--app-accent-fg)">
                  {justClosedWeek ? 'racha extendida hoy' : 'racha activa'}
                </p>
              </div>
            </div>
          )}

          {weekIsDeload && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-(color:--app-border-3) bg-(--app-surface) px-4 py-3">
              <IconShieldCheck className="size-4.5 shrink-0 text-(color:--app-text-muted)" stroke={2} />
              <p className="text-[12px] text-(color:--app-text-muted)">
                Semana de descarga. Bajar la carga también es entrenar.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ── Beat 3: Descubrimiento ────────────────────────────────────────── */}
      {beat === 'discovery' && disc && (
        <div key="discovery" className="flex flex-1 flex-col items-center animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div
            className="mb-5 flex size-16 items-center justify-center rounded-2xl"
            style={{ background: 'var(--app-accent-soft)' }}
          >
            {discovery!.type === 'pr'
              ? <IconTrophy className="size-8 text-(--app-accent-fg)" stroke={1.75} />
              : <IconSparkles className="size-8 text-(--app-accent-fg)" stroke={1.75} />}
          </div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-(color:--app-accent-fg)">
            {disc.kicker}
          </p>
          <h2 className="mt-2 text-[26px] font-black leading-tight text-(color:--app-text)">
            {disc.title}
          </h2>
          <p className="mt-2 max-w-xs text-[14px] leading-relaxed text-(color:--app-text-muted)">
            {disc.detail}
          </p>

          <button
            type="button"
            onClick={share}
            className="mt-8 flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-lg border border-(color:--app-border-3) bg-(--app-surface) px-6 text-[14px] font-bold text-(color:--app-text) transition-transform active:scale-[0.98]"
          >
            <IconShare2 className="size-4.5" stroke={2} />
            Compartir
          </button>
        </div>
      )}

      {/* ── CTA de avance / salida ────────────────────────────────────────── */}
      <div className="mt-8 space-y-2">
        {!isLast ? (
          <button
            type="button"
            onClick={() => setBeatIndex((i) => i + 1)}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-[16px] font-black text-(color:--app-btn-fg) transition-transform active:scale-[0.98]"
            style={{ background: 'var(--app-btn)' }}
          >
            Continuar
          </button>
        ) : (
          <>
            <Link
              href={`/c/${clientToken}`}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-[15px] font-black text-(color:--app-btn-fg) transition-transform active:scale-[0.98]"
              style={{ background: 'var(--app-btn)' }}
            >
              <IconHome className="size-4" stroke={2.25} />
              Volver al inicio
            </Link>
            <Link
              href={`/c/${clientToken}/historial`}
              className="block py-2 text-[13px] font-semibold text-(color:--app-accent-fg)"
            >
              Ver mi historial →
            </Link>
          </>
        )}
      </div>
    </div>
  )
}
