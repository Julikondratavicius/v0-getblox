'use client'

import { useState } from 'react'
import { IconCircleCheck as CheckCircle2 } from '@tabler/icons-react'
type Props = {
  alreadyLogged: boolean
  existingRpe?: number | null
  dateLabel?: string
  onSave: (rpe: number, comment: string) => Promise<void>
}

const RPE_LABELS: Record<number, string> = {
  1: 'Muy fácil',
  2: 'Fácil',
  3: 'Moderado',
  4: 'Algo difícil',
  5: 'Difícil',
  6: 'Más difícil',
  7: 'Muy difícil',
  8: 'Duro',
  9: 'Muy duro',
  10: 'Máximo',
}

function rpeColor(rpe: number): string {
  if (rpe <= 3) return 'var(--app-accent)'
  if (rpe <= 6) return '#d4a024'
  if (rpe <= 8) return '#e07a2a'
  return '#e04a6b'
}

function rpeBg(rpe: number): string {
  if (rpe <= 3) return 'var(--app-accent-soft)'
  if (rpe <= 6) return '#fdf8ec'
  if (rpe <= 8) return '#fdf3ec'
  return '#fdf0f3'
}

export function RpeQuickCard({ alreadyLogged, existingRpe, dateLabel, onSave }: Props) {
  const [selected, setSelected] = useState<number | null>(null)
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(alreadyLogged)
  const ctaBg = selected ? (selected <= 3 ? 'var(--app-btn)' : rpeColor(selected)) : 'var(--app-btn)'
  const ctaFg = selected && selected > 3 ? '#ffffff' : 'var(--app-btn-fg)'

  async function handleSave() {
    if (!selected) return
    setSaving(true)
    try {
      await onSave(selected, comment)
      setSaved(true)
    } finally {
      setSaving(false)
    }
  }

  // ── Estado: ya registrado ──────────────────────────────────────────────────
  if (saved) {
    const rpe = selected ?? existingRpe
    return (
      <div
        className="mb-5 rounded-lg border p-5"
        style={{
          borderColor: rpe ? rpeColor(rpe) + '40' : 'var(--app-border)',
          backgroundColor: rpe ? rpeBg(rpe) : 'var(--app-surface-2)',
        }}
      >
        <div className="flex items-center gap-3">
          <CheckCircle2 className="size-6 shrink-0" style={{ color: 'var(--app-accent)' }} />
          <div>
            <p className="text-[14px] font-semibold text-(color:--app-text)">
              RPE registrado
            </p>
            {rpe && (
              <p className="text-[13px]" style={{ color: rpeColor(rpe) }}>
                {rpe}/10 · {RPE_LABELS[rpe]}
              </p>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ── Estado: seleccionar RPE ────────────────────────────────────────────────
  return (
    <div className="mb-5 overflow-hidden rounded-lg border border-(color:--app-border) bg-(--app-surface)">
      {/* Header */}
      <div className="px-5 py-4" style={{ background: '#1a3829' }}>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#a8d8bc]">
          {dateLabel ? 'Registro pendiente' : 'Registro de hoy'}
        </p>
        <p className="mt-1 text-[17px] font-bold leading-snug text-white">
          {dateLabel
            ? `¿Cómo fue el entrenamiento del ${dateLabel}?`
            : '¿Cómo te sentiste en el entrenamiento?'}
        </p>
      </div>

      <div className="px-5 py-4">
        {/* Grid RPE */}
        <div className="mb-1 grid grid-cols-5 gap-2">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
            const isSelected = selected === n
            return (
              <button
                key={n}
                onClick={() => setSelected(n)}
                className="flex h-12 items-center justify-center rounded-xl border-2 text-[17px] font-bold transition-all active:scale-95"
                style={{
                  borderColor: isSelected ? rpeColor(n) : 'var(--app-border)',
                  backgroundColor: isSelected ? rpeColor(n) : 'var(--app-bg)',
                  color: isSelected ? 'var(--app-surface)' : 'var(--app-text)',
                }}
              >
                {n}
              </button>
            )
          })}
        </div>

        {/* Etiqueta RPE */}
        <div className="mb-4 flex justify-between text-[11px] text-(color:--app-text-muted)">
          <span>Muy fácil</span>
          {selected && (
            <span className="font-semibold" style={{ color: rpeColor(selected) }}>
              {RPE_LABELS[selected]}
            </span>
          )}
          <span>Máximo esfuerzo</span>
        </div>

        {/* Comentario opcional */}
        {selected && (
          <textarea
            className="mb-4 w-full resize-none rounded-xl border border-(color:--app-border) bg-(--app-bg) px-4 py-3 text-[14px] text-(color:--app-text) placeholder:text-(color:--app-text-muted) focus:outline-none focus:ring-1 focus:ring-(--app-accent)"
            placeholder="¿Algo que quieras contarle a tu entrenador?"
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        )}

        {/* CTA */}
        <button
          onClick={handleSave}
          disabled={!selected || saving}
          className="h-12 w-full rounded-xl text-[15px] font-bold transition-opacity disabled:opacity-40"
          style={{ backgroundColor: ctaBg, color: ctaFg }}
        >
          {saving ? 'Guardando...' : 'Registrar esfuerzo →'}
        </button>
      </div>
    </div>
  )
}
