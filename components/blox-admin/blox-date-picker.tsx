'use client'

import * as React from 'react'
import {
  IconCalendar as Calendar,
  IconChevronLeft as ChevronLeft,
  IconChevronRight as ChevronRight,
} from '@tabler/icons-react'

type Props = {
  value: string
  onChange: (value: string) => void
  min?: string
  label?: string
}

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

function toKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function fromKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year || 2000, (month || 1) - 1, day || 1, 12, 0, 0, 0)
}

function addDays(key: string, days: number): string {
  const date = fromKey(key)
  date.setDate(date.getDate() + days)
  return toKey(date)
}

function addMonths(date: Date, months: number): Date {
  const next = new Date(date)
  next.setMonth(next.getMonth() + months)
  return next
}

function startOffset(date: Date): number {
  const first = new Date(date.getFullYear(), date.getMonth(), 1)
  return (first.getDay() + 6) % 7
}

function daysInMonth(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
}

function formatLabel(key: string): string {
  const date = fromKey(key)
  return date.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function BloxDatePicker({ value, onChange, min, label = 'Fecha' }: Props) {
  const [open, setOpen] = React.useState(false)
  const [viewDate, setViewDate] = React.useState(() => fromKey(value))
  const rootRef = React.useRef<HTMLDivElement>(null)
  const today = toKey(new Date())
  const minKey = min ?? today

  React.useEffect(() => {
    setViewDate(fromKey(value))
  }, [value])

  React.useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('pointerdown', onPointerDown)
    return () => window.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const cells = React.useMemo(() => {
    const offset = startOffset(viewDate)
    const total = daysInMonth(viewDate)
    return [
      ...Array.from({ length: offset }, () => null),
      ...Array.from({ length: total }, (_, i) => i + 1),
    ]
  }, [viewDate])

  const presets = [
    { label: 'Hoy', value: today },
    { label: 'Mañana', value: addDays(today, 1) },
    { label: 'Lunes prox.', value: addDays(today, ((8 - fromKey(today).getDay()) % 7) || 7) },
  ]

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-11 w-full items-center justify-between gap-3 rounded-[10px] border border-[#E5E5E5] bg-white px-3 text-left text-[14px] text-[#0A0A0A] transition-colors hover:border-[#2a6b4a] focus:border-[#2a6b4a] focus:outline-none focus:ring-2 focus:ring-[#2a6b4a]/15"
        aria-label={label}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Calendar className="size-4 shrink-0 text-[#2a6b4a]" strokeWidth={1.8} />
          <span className="truncate font-semibold">{formatLabel(value)}</span>
        </span>
        <span className="shrink-0 text-[11px] font-bold uppercase tracking-wide text-[#737373]">
          {fromKey(value).getFullYear()}
        </span>
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[300px] max-w-[calc(100vw-2rem)] rounded-xl border border-[#E5E5E5] bg-white p-3 shadow-[0_18px_45px_rgba(12,30,20,0.16)]">
          <div className="mb-3 grid grid-cols-3 gap-1.5">
            {presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  onChange(preset.value < minKey ? minKey : preset.value)
                  setOpen(false)
                }}
                className="h-8 rounded-lg bg-[#f0faf4] text-[12px] font-bold text-[#2a6b4a] transition-colors hover:bg-[#dff5e8]"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewDate((d) => addMonths(d, -1))}
              className="flex size-8 items-center justify-center rounded-lg text-[#525252] hover:bg-[#F5F5F5]"
              aria-label="Mes anterior"
            >
              <ChevronLeft className="size-4" />
            </button>
            <p className="text-[13px] font-black capitalize text-[#0A0A0A]">
              {MONTHS[viewDate.getMonth()]} {viewDate.getFullYear()}
            </p>
            <button
              type="button"
              onClick={() => setViewDate((d) => addMonths(d, 1))}
              className="flex size-8 items-center justify-center rounded-lg text-[#525252] hover:bg-[#F5F5F5]"
              aria-label="Mes siguiente"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((day, index) => (
              <span key={`${day}-${index}`} className="py-1 text-[10px] font-black text-[#737373]">
                {day}
              </span>
            ))}
            {cells.map((day, index) => {
              if (!day) return <span key={`empty-${index}`} className="size-9" />
              const key = toKey(new Date(viewDate.getFullYear(), viewDate.getMonth(), day, 12))
              const selected = key === value
              const disabled = key < minKey
              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    onChange(key)
                    setOpen(false)
                  }}
                  className={`flex size-9 items-center justify-center rounded-lg text-[13px] font-bold transition-colors disabled:cursor-not-allowed disabled:text-[#d1d5db] ${
                    selected
                      ? 'bg-[var(--admin-btn)] text-[var(--admin-btn-fg)]'
                      : 'text-[#0A0A0A] hover:bg-[#f0faf4] hover:text-[#2a6b4a]'
                  }`}
                >
                  {day}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
