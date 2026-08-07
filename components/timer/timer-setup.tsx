'use client'

import { useState } from 'react'
import { IconChevronLeft, IconMinus, IconPlus, IconHistory } from '@tabler/icons-react'
import { cn } from '@/lib/utils'
import { describeSpec, formatClock } from '@/lib/timer/engine'
import {
  TIMER_PRESETS, VISIBLE_MODES, normalizeSpec, timerModeMeta,
  type TimerField,
} from '@/lib/timer/presets'
import type { TimerMode, TimerSpec } from '@/lib/timer/types'

/**
 * Elegir qué cronómetro querés.
 *
 * Dos caminos, a propósito: los presets y los "últimos usados" arrancan de un
 * tap (que es como se usa el 90% de las veces), y la grilla de modos está para
 * el que quiere armar el suyo. Nunca hay una opción pre-elegida.
 */
export function TimerSetup({
  recent,
  onStart,
  onBack,
}: {
  recent: TimerSpec[]
  /** Arranca el timer con este spec. */
  onStart: (spec: TimerSpec) => void
  /** Volver atrás desde la grilla (null = no mostrar la flecha). */
  onBack?: () => void
}) {
  const [editing, setEditing] = useState<TimerSpec | null>(null)

  if (editing) {
    return (
      <TimerConfig
        spec={editing}
        onChange={setEditing}
        onStart={() => onStart(editing)}
        onBack={() => setEditing(null)}
      />
    )
  }

  return (
    <div className="px-4 pb-6">
      <Header title="Cronómetro" onBack={onBack} />

      {recent.length > 0 && (
        <section className="mt-5">
          <SectionTitle icon={<IconHistory size={14} stroke={2.2} />}>
            Últimos usados
          </SectionTitle>
          <div className="mt-2 space-y-1.5">
            {recent.map((spec, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onStart(spec)}
                className="flex w-full items-center justify-between rounded-xl border border-(--app-border) bg-(--app-surface) px-3.5 py-3 text-left active:opacity-70"
              >
                <span className="text-[14px] font-bold text-(color:--app-text)">
                  {spec.label || timerModeMeta(spec.mode).label}
                </span>
                <span className="text-[12px] font-semibold text-(color:--app-text-muted)">
                  {describeSpec(spec)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="mt-6">
        <SectionTitle>Listos para arrancar</SectionTitle>
        <div className="mt-2 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {TIMER_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onStart(p.spec)}
              className="shrink-0 rounded-xl border border-(--app-border) bg-(--app-surface) px-3.5 py-2.5 text-left active:opacity-70"
            >
              <span className="block text-[13px] font-black text-(color:--app-text)">{p.label}</span>
              <span className="block text-[11px] font-semibold text-(color:--app-text-muted)">
                {p.detail}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <SectionTitle>Armá el tuyo</SectionTitle>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {VISIBLE_MODES.map((m) => {
            const Icon = m.Icon
            return (
              <button
                key={m.value}
                type="button"
                onClick={() => setEditing(normalizeSpec(m.defaults))}
                className="rounded-xl border border-(--app-border) bg-(--app-surface) p-3.5 text-left active:opacity-70"
              >
                <Icon size={22} stroke={1.9} className="text-(color:--app-accent-fg)" />
                <span className="mt-2 block text-[14px] font-black text-(color:--app-text)">
                  {m.label}
                </span>
                <span className="mt-0.5 block text-[11px] font-medium leading-snug text-(color:--app-text-muted)">
                  {m.hint}
                </span>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}

// ── Configuración de un modo ────────────────────────────────────────────────

function TimerConfig({
  spec, onChange, onStart, onBack,
}: {
  spec: TimerSpec
  onChange: (s: TimerSpec) => void
  onStart: () => void
  onBack: () => void
}) {
  const meta = timerModeMeta(spec.mode)
  const patch = (p: Partial<TimerSpec>) => onChange({ ...spec, ...p })

  return (
    <div className="flex min-h-screen flex-col px-4 pb-6">
      <Header title={meta.label} onBack={onBack} />
      <p className="mt-1 text-[13px] text-(color:--app-text-muted)">{meta.hint}</p>

      <div className="mt-6 flex-1 space-y-3">
        {meta.fields.map((field) => (
          <FieldRow
            key={field}
            field={field}
            mode={spec.mode}
            spec={spec}
            onPatch={patch}
          />
        ))}

        {/* Preparación: en todos los modos menos el descanso. */}
        {spec.mode !== 'rest' && (
          <div className="rounded-xl border border-(--app-border) bg-(--app-surface) px-3.5 py-3">
            <p className="text-[13px] font-bold text-(color:--app-text)">Preparación</p>
            <div className="mt-2 flex gap-1.5">
              {[0, 3, 10].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => patch({ prepareSec: sec })}
                  className={cn(
                    'flex-1 rounded-lg py-2 text-[13px] font-bold transition-colors',
                    (spec.prepareSec ?? 0) === sec
                      ? 'bg-(--app-accent) text-(color:--app-on-accent)'
                      : 'bg-(--app-surface-3) text-(color:--app-text-muted)',
                  )}
                >
                  {sec === 0 ? 'Sin' : `${sec}s`}
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="pt-1 text-center text-[12px] font-semibold text-(color:--app-text-faint)">
          {describeSpec(spec)}
        </p>
      </div>

      <button
        type="button"
        onClick={onStart}
        className="mt-6 w-full rounded-2xl py-4 text-[15px] font-black active:opacity-80"
        style={{ background: 'var(--app-accent)', color: 'var(--app-on-accent)' }}
      >
        Empezar
      </button>
    </div>
  )
}

// ── Campos ──────────────────────────────────────────────────────────────────

function fieldLabel(mode: TimerMode, field: TimerField): string {
  if (field === 'total') {
    if (mode === 'for_time') return 'Tope de tiempo (0 = sin tope)'
    if (mode === 'rest') return 'Descanso'
    return 'Duración'
  }
  if (field === 'work') return mode === 'emom' || mode === 'death_by' ? 'Intervalo' : 'Trabajo'
  if (field === 'rest') return 'Descanso'
  if (field === 'rounds') return 'Rondas'
  return 'Reps de la primera ronda'
}

function FieldRow({
  field, mode, spec, onPatch,
}: {
  field: TimerField
  mode: TimerMode
  spec: TimerSpec
  onPatch: (p: Partial<TimerSpec>) => void
}) {
  const label = fieldLabel(mode, field)

  if (field === 'rounds') {
    return (
      <Stepper
        label={label}
        value={spec.rounds ?? 1}
        min={1}
        max={60}
        step={1}
        format={(v) => String(v)}
        onChange={(v) => onPatch({ rounds: v })}
      />
    )
  }

  if (field === 'reps') {
    return (
      <Stepper
        label={label}
        value={spec.startReps ?? 1}
        min={1}
        max={50}
        step={1}
        format={(v) => String(v)}
        onChange={(v) => onPatch({ startReps: v })}
      />
    )
  }

  const key = field === 'total' ? 'totalSec' : field === 'work' ? 'workSec' : 'restSec'
  const value = (spec[key] as number | undefined) ?? 0
  // Los tramos cortos se mueven de a 5s; las duraciones largas, de a 30s.
  const step = field === 'total' ? 30 : 5
  const min = field === 'total' && mode === 'for_time' ? 0 : field === 'rest' ? 0 : 5

  return (
    <Stepper
      label={label}
      value={value}
      min={min}
      max={90 * 60}
      step={step}
      format={(v) => (v === 0 ? 'Sin tope' : formatClock(v * 1000))}
      onChange={(v) => onPatch({ [key]: v } as Partial<TimerSpec>)}
    />
  )
}

function Stepper({
  label, value, min, max, step, format, onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  format: (v: number) => string
  onChange: (v: number) => void
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v))
  return (
    <div className="flex items-center justify-between rounded-xl border border-(--app-border) bg-(--app-surface) px-3.5 py-3">
      <span className="flex-1 pr-3 text-[13px] font-bold text-(color:--app-text)">{label}</span>
      <div className="flex items-center gap-1">
        <StepBtn onClick={() => onChange(clamp(value - step))} disabled={value <= min}>
          <IconMinus size={17} stroke={2.4} />
        </StepBtn>
        <span className="min-w-[68px] text-center text-[15px] font-black tabular-nums text-(color:--app-text)">
          {format(value)}
        </span>
        <StepBtn onClick={() => onChange(clamp(value + step))} disabled={value >= max}>
          <IconPlus size={17} stroke={2.4} />
        </StepBtn>
      </div>
    </div>
  )
}

function StepBtn({
  children, onClick, disabled,
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex size-9 items-center justify-center rounded-lg bg-(--app-surface-3) text-(color:--app-text) active:opacity-60 disabled:opacity-30"
    >
      {children}
    </button>
  )
}

// ── Chrome ──────────────────────────────────────────────────────────────────

function Header({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <div
      className="flex items-center gap-2"
      style={{ paddingTop: 'max(16px, env(safe-area-inset-top, 16px))' }}
    >
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="-ml-1 flex size-9 items-center justify-center rounded-xl text-(color:--app-text) active:opacity-60"
          aria-label="Volver"
        >
          <IconChevronLeft size={22} stroke={2.2} />
        </button>
      )}
      <h1 className="text-[24px] font-black tracking-tight text-(color:--app-text)">{title}</h1>
    </div>
  )
}

function SectionTitle({
  children, icon,
}: {
  children: React.ReactNode
  icon?: React.ReactNode
}) {
  return (
    <h2 className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-(color:--app-text-faint)">
      {icon}
      {children}
    </h2>
  )
}
