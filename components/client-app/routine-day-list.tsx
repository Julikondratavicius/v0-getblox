'use client'

import Link from 'next/link'
import { useState } from 'react'
import { IconChevronDown as ChevronDown, IconChevronUp as ChevronUp, IconPlayerPlay as Play, IconVideo as Video } from '@tabler/icons-react'
import type { ClientAppRoutine } from '@/lib/supabase/clientAppRepo'
import { sectionIcon, type AppIcon } from '@/components/client-app/app-icons'
import { validVideoUrl } from '@/lib/utils'
import { blockTypeMeta, blockConfigSummary } from '@/lib/blox-admin/block-types'
import { formatPrescription, isPrescription } from '@/lib/blox-admin/prescription'

type Day = ClientAppRoutine['days'][number]
type Section = Day['sections'][number]
type Exercise = Section['exercises'][number]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatSetsReps(ex: Exercise): string {
  // Builder v2: prescripción adaptativa (reps/rango/al fallo/rpe/duración/…).
  if (isPrescription(ex.set_specs)) return formatPrescription(ex.set_specs)
  if (ex.sets && ex.time_seconds) return `${ex.sets}×${ex.time_seconds}seg`
  if (ex.time_seconds) return `${ex.time_seconds}seg`
  if (ex.sets_reps_text) return ex.sets_reps_text
  if (ex.sets && ex.reps) return `${ex.sets}×${ex.reps}`
  if (ex.sets) return `${ex.sets} series`
  return '—'
}

function formatRest(ex: Exercise): string | null {
  if (ex.rest_text && !/^\s*0+\s*s(?:eg(?:undos?)?)?\s*$/i.test(ex.rest_text)) return ex.rest_text
  if (ex.rest_seconds) return `${ex.rest_seconds}s descanso`
  return null
}

function formatNote(ex: Exercise): string | null {
  if (!ex.notes) return null
  return ex.notes
    .replace(/^BW\s*(?:·\s*)?/i, 'Peso corporal · ')
    .replace(/\s*·\s*$/, '')
    .trim() || null
}

function getSectionAccent(name: string): { color: string; bg: string; Icon: AppIcon } {
  const Icon = sectionIcon(name)
  const l = name.toLowerCase()
  if (l.includes('calor') || l.includes('warm') || l.includes('movilidad'))
    return { color: '#fbbf24', bg: 'rgba(251,191,36,0.10)', Icon }
  if (l.includes('estir') || l.includes('cool') || l.includes('flex') || l.includes('recuper'))
    return { color: '#94a3b8', bg: 'rgba(148,163,184,0.10)', Icon }
  if (l.includes('cardio') || l.includes('aerob'))
    return { color: '#f87171', bg: 'rgba(248,113,113,0.10)', Icon }
  if (l.includes('core') || l.includes('abdom') || l.includes('zona'))
    return { color: '#fb923c', bg: 'rgba(251,146,60,0.10)', Icon }
  if (l.includes('conector') || l.includes('activ'))
    return { color: '#c084fc', bg: 'rgba(192,132,252,0.10)', Icon }
  if (l.includes('balist') || l.includes('potencia') || l.includes('pliom'))
    return { color: '#f97316', bg: 'rgba(249,115,22,0.10)', Icon }
  if (l.includes('equilib') || l.includes('complement'))
    return { color: '#22d3ee', bg: 'rgba(34,211,238,0.10)', Icon }
  return { color: '#34d399', bg: 'rgba(52,211,153,0.10)', Icon }
}

// ─── ExerciseCard ─────────────────────────────────────────────────────────────

function ExerciseCard({ ex, accent, last }: { ex: Exercise; accent: string; last: boolean }) {
  const rest = formatRest(ex)
  const note = formatNote(ex)
  const setsReps = formatSetsReps(ex)
  const videoUrl = validVideoUrl(ex.video_url)

  return (
    <div
      className={`flex items-start gap-3 px-4 py-3 ${last ? '' : 'border-b border-(color:--app-border)'}`}
    >
      {/* Dot acento */}
      <div
        className="mt-[7px] h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: accent, opacity: 0.7 }}
      />

      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-semibold text-(color:--app-text) leading-snug">
          {ex.name}
        </p>
        {(rest || note) && (
          <p className="mt-0.5 text-[12px] text-(color:--app-text-muted) leading-snug">
            {[rest, note].filter(Boolean).join(' · ')}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {videoUrl && (
          <a
            href={videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Ver video del ejercicio"
            className="flex size-7 items-center justify-center rounded-lg transition-opacity hover:opacity-80"
            style={{ background: `${accent}22` }}
          >
            <Video className="size-3.5" style={{ color: accent }} />
          </a>
        )}
        <span
          className="text-[13px] font-bold"
          style={{ color: accent }}
        >
          {setsReps}
        </span>
      </div>
    </div>
  )
}

// ─── SectionBlock ─────────────────────────────────────────────────────────────

function SectionBlock({ section }: { section: Section }) {
  const totalEx = section.exercises.length
  // El bloque tipado manda su color/ícono; si no, cae al acento por nombre.
  const typed = section.type ? blockTypeMeta(section.type) : null
  const color = typed ? typed.color : getSectionAccent(section.name).color
  const bg = typed ? `${typed.color}1a` : getSectionAccent(section.name).bg
  const Icon = typed ? typed.Icon : getSectionAccent(section.name).Icon
  const cfgSummary = blockConfigSummary(section.type, section.config)

  return (
    <div className="overflow-hidden rounded-xl border border-(color:--app-border) bg-(--app-surface)">
      {/* Header de sección */}
      <div
        className="flex items-center gap-2 px-4 py-3"
        style={{ background: bg, borderLeft: `3px solid ${color}` }}
      >
        <Icon className="size-[18px] shrink-0" stroke={1.75} style={{ color }} />
        <div className="flex-1 min-w-0">
          <span className="block truncate text-[13px] font-bold uppercase tracking-wide text-(color:--app-text)">
            {section.name}
          </span>
          {cfgSummary && (
            <span className="block truncate text-[11px] font-semibold" style={{ color }}>
              {cfgSummary}
            </span>
          )}
        </div>
        <span className="shrink-0 text-[12px] text-(color:--app-text-muted)">
          {totalEx} {totalEx === 1 ? 'ejercicio' : 'ejercicios'}
        </span>
      </div>

      {/* Ejercicios */}
      {section.exercises.map((ex, i) => (
        <ExerciseCard
          key={ex.id}
          ex={ex}
          accent={color}
          last={i === section.exercises.length - 1}
        />
      ))}
    </div>
  )
}

// ─── DayCard (acordeón) ───────────────────────────────────────────────────────

function DayCard({ day, index, token }: { day: Day; index: number; token: string }) {
  const [open, setOpen] = useState(false)

  const totalEx = day.sections.reduce((n, s) => n + s.exercises.length, 0)
  const totalSections = day.sections.length
  const label = day.name || `Día ${index + 1}`

  return (
    <div className="overflow-hidden rounded-lg border border-(color:--app-border) bg-(--app-surface) shadow-sm">
      {/* Encabezado del día */}
      <button
        className="flex w-full items-center gap-3 px-4 py-4 text-left transition-colors hover:bg-(--app-bg) active:bg-(--app-surface-2)"
        onClick={() => setOpen((o) => !o)}
      >
        {/* Número del día */}
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-(--app-accent-soft) text-[15px] font-bold text-(color:--app-accent-fg)">
          {index + 1}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-bold text-(color:--app-text) leading-tight">{label}</p>
          <p className="mt-0.5 text-[12px] text-(color:--app-text-muted)">
            {totalSections} {totalSections === 1 ? 'bloque' : 'bloques'} · {totalEx}{' '}
            {totalEx === 1 ? 'ejercicio' : 'ejercicios'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Preview de colores de sección */}
          <div className="flex gap-1">
            {day.sections.slice(0, 4).map((s, i) => (
              <div
                key={i}
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: getSectionAccent(s.name).color }}
              />
            ))}
          </div>
          {open
            ? <ChevronUp className="size-5 text-(color:--app-text-muted)" />
            : <ChevronDown className="size-5 text-(color:--app-text-muted)" />}
        </div>
      </button>

      {/* Contenido expandido */}
      {open && (
        <div className="border-t border-(color:--app-border) px-3 pb-3 pt-3 space-y-2">
          {day.sections.map((section) => (
            <SectionBlock key={section.id} section={section} />
          ))}
          <Link
            href={`/c/${token}/sesion?dia=${index}`}
            className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-[14px] font-black text-(color:--app-btn-fg) transition-all active:scale-[0.98]"
            style={{ background: 'var(--app-btn)' }}
          >
            <Play className="size-3.5 fill-current" strokeWidth={0} />
            Comenzar entrenamiento
          </Link>
        </div>
      )}
    </div>
  )
}

// ─── Export ───────────────────────────────────────────────────────────────────

export function RoutineDayList({ days, token }: { days: Day[]; token: string }) {
  // Si hay un solo día, expandirlo por defecto
  if (days.length === 1) {
    const day = days[0]
    const totalEx = day.sections.reduce((n, s) => n + s.exercises.length, 0)

    return (
      <div className="space-y-2">
        <div className="mb-2 flex items-center justify-between px-1">
          <p className="text-[12px] font-semibold text-(color:--app-text-muted)">
            {day.sections.length} bloques · {totalEx} ejercicios
          </p>
        </div>
        {day.sections.map((section) => (
          <SectionBlock key={section.id} section={section} />
        ))}
        <Link
          href={`/c/${token}/sesion?dia=0`}
          className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-[14px] font-black text-(color:--app-btn-fg) transition-all active:scale-[0.98]"
          style={{ background: 'var(--app-btn)' }}
        >
          <Play className="size-3.5 fill-current" strokeWidth={0} />
          Comenzar entrenamiento
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {days.map((day, i) => (
        <DayCard key={day.id} day={day} index={i} token={token} />
      ))}
    </div>
  )
}
