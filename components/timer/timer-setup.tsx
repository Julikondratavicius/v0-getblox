'use client'

import { IconChevronLeft, IconChevronRight, IconMinus, IconPlus } from '@tabler/icons-react'
import { cn } from '@/lib/utils'
import { describeSpec, formatDuration } from '@/lib/timer/engine'
import { TIMER_MENU, timerModeMeta, type TimerField } from '@/lib/timer/presets'
import type { AppIcon } from '@/components/client-app/app-icons'
import type { TimerMode, TimerSpec } from '@/lib/timer/types'

/**
 * Elegir con qué timer entrenás.
 *
 * Se llama "Timer" y no "Cronómetro": en un box nadie dice "pasame el
 * cronómetro". La Home ya lo nombraba así — la pantalla no.
 *
 * Una sola lista vertical, sin secciones ni carruseles: cada tarjeta lleva a su
 * pantalla con la flecha de volver. El scroll horizontal que había antes era un
 * error — en una app de una sola columna nada se mueve para el costado.
 */
export function TimerMenu({ onPick }: { onPick: (spec: TimerSpec) => void }) {
  return (
    <div className="pb-4">
      {/* Header con la misma jerarquía que el resto de la app del atleta
          (ver historial: eyebrow 11px + h1 26px). Antes era más chico y
          desentonaba con "Mis sesiones" o "Mi plan". */}
      <div
        className="px-5 pb-6"
        style={{ paddingTop: 'max(40px, env(safe-area-inset-top, 40px))' }}
      >
        <p className="text-[11px] font-bold uppercase tracking-widest text-(color:--app-text-muted)">
          Entrenamiento
        </p>
        <h1 className="mt-1 text-[26px] font-black text-(color:--app-text)">Timer</h1>
        <p className="mt-1.5 text-[13px] font-medium text-(color:--app-text-muted)">
          Elegí cómo querés entrenar.
        </p>
      </div>

      <section className="px-4">
        <div className="space-y-2">
          {TIMER_MENU.map((item) => (
            <Row
              key={item.id}
              label={item.label}
              detail={item.detail}
              Icon={item.Icon}
              onClick={() => onPick(item.spec)}
            />
          ))}
        </div>
      </section>
    </div>
  )
}

function Row({
  label, detail, Icon, onClick,
}: {
  label: string
  detail: string
  Icon: AppIcon
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl border border-(--app-border) bg-(--app-surface) px-3.5 py-3.5 text-left transition-opacity active:opacity-70"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-(--app-accent-soft)">
        <Icon size={21} stroke={1.9} className="text-(color:--app-accent-fg)" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-black text-(color:--app-text)">{label}</span>
        <span className="block truncate text-[12px] font-medium text-(color:--app-text-muted)">
          {detail}
        </span>
      </span>
      <IconChevronRight size={18} stroke={2.2} className="shrink-0 text-(color:--app-text-faint)" />
    </button>
  )
}

// ── Configuración de un modo ────────────────────────────────────────────────

/**
 * Overlay a pantalla completa: tapa la nav de abajo, así el botón de Empezar
 * nunca queda escondido detrás de ella. Los campos scrollean si no entran, pero
 * el botón está siempre fijo abajo, a la vista.
 */
export function TimerConfig({
  spec, onChange, onStart, onBack,
}: {
  spec: TimerSpec
  onChange: (s: TimerSpec) => void
  onStart: () => void
  onBack: () => void
}) {
  const meta = timerModeMeta(spec.mode)
  const patch = (p: Partial<TimerSpec>) => onChange({ ...spec, ...p })
  const title = spec.label || meta.label

  return (
    <div className="fixed inset-0 z-50 mx-auto flex max-w-[430px] flex-col bg-(--app-bg)">
      <div
        className="flex items-center gap-1 px-4 pb-3"
        style={{ paddingTop: 'max(16px, env(safe-area-inset-top, 16px))' }}
      >
        <button
          type="button"
          onClick={onBack}
          className="-ml-2 flex size-10 items-center justify-center rounded-xl text-(color:--app-text) active:opacity-60"
          aria-label="Volver"
        >
          <IconChevronLeft size={24} stroke={2.2} />
        </button>
        <div className="min-w-0">
          <h1 className="text-[22px] font-black leading-tight text-(color:--app-text)">{title}</h1>
          <p className="text-[12px] font-medium text-(color:--app-text-muted)">{meta.hint}</p>
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-4">
        {meta.fields.map((field) => (
          <FieldRow key={field} field={field} mode={spec.mode} spec={spec} onPatch={patch} />
        ))}

        <div className="rounded-xl border border-(--app-border) bg-(--app-surface) px-3.5 py-3">
          <p className="text-[13px] font-bold text-(color:--app-text)">Cuenta atrás para arrancar</p>
          <div className="mt-2 flex gap-1.5">
            {[0, 5, 10].map((sec) => (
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

        <p className="px-1 pt-1 text-[12px] leading-relaxed text-(color:--app-text-faint)">
          Mientras corre, la pantalla se queda encendida sola para que no tengas que
          desbloquear el celular. Lo podés apagar desde el timer.
        </p>
      </div>

      <div
        className="border-t border-(--app-border-2) px-4 pt-3"
        style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom, 20px))' }}
      >
        <p className="pb-2 text-center text-[12px] font-bold text-(color:--app-text-muted)">
          {describeSpec(spec)}
        </p>
        <button
          type="button"
          onClick={onStart}
          className="w-full rounded-2xl py-4 text-[15px] font-black active:opacity-80"
          style={{ background: 'var(--app-accent)', color: 'var(--app-on-accent)' }}
        >
          Empezar
        </button>
      </div>
    </div>
  )
}

// ── Campos ──────────────────────────────────────────────────────────────────

/**
 * Los labels dicen QUÉ es el número, no cómo se llama el campo.
 * "Intervalo" no le dice nada a nadie: ¿intervalo de qué, en qué unidad?
 */
function fieldLabel(mode: TimerMode, field: TimerField): string {
  if (field === 'total') {
    if (mode === 'for_time') return 'Tope de tiempo'
    if (mode === 'rest') return 'Descanso'
    return 'Duración total'
  }
  if (field === 'work') {
    return mode === 'emom' || mode === 'death_by'
      ? 'Cada cuánto arranca una ronda'
      : 'Tiempo de trabajo'
  }
  if (field === 'rest') return 'Tiempo de pausa'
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
        min={1} max={60} step={1}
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
        min={1} max={50} step={1}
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
      min={min} max={90 * 60} step={step}
      // formatDuration lleva la unidad puesta ("45s", "12 min", "1:30").
      // Con formatClock, un "1:00" no dice si es un minuto o un segundo.
      // El cero significa cosas distintas según el campo: un For Time sin tope
      // no es lo mismo que un intervalo sin pausa.
      format={(v) => (v === 0 ? (field === 'rest' ? 'Sin pausa' : 'Sin tope') : formatDuration(v))}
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
        <StepBtn onClick={() => onChange(clamp(value - step))} disabled={value <= min} label={`Bajar ${label}`}>
          <IconMinus size={17} stroke={2.4} />
        </StepBtn>
        <span className="min-w-[68px] text-center text-[15px] font-black tabular-nums text-(color:--app-text)">
          {format(value)}
        </span>
        <StepBtn onClick={() => onChange(clamp(value + step))} disabled={value >= max} label={`Subir ${label}`}>
          <IconPlus size={17} stroke={2.4} />
        </StepBtn>
      </div>
    </div>
  )
}

function StepBtn({
  children, onClick, disabled, label,
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex size-9 items-center justify-center rounded-lg bg-(--app-surface-3) text-(color:--app-text) active:opacity-60 disabled:opacity-30"
    >
      {children}
    </button>
  )
}
