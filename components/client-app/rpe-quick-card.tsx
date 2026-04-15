'use client'

import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import type { ClubActivityDay } from '@/lib/club-schedule'
import { getRpeCardTitle } from '@/lib/club-schedule'

type Props = {
  activity: ClubActivityDay
  alreadyLogged: boolean
  existingRpe?: number | null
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
  if (rpe <= 3) return '#2a6b4a'
  if (rpe <= 6) return '#d4a024'
  if (rpe <= 8) return '#e07a2a'
  return '#e04a6b'
}

function rpeBg(rpe: number): string {
  if (rpe <= 3) return '#f0f9f4'
  if (rpe <= 6) return '#fdf8ec'
  if (rpe <= 8) return '#fdf3ec'
  return '#fdf0f3'
}

export function RpeQuickCard({ activity, alreadyLogged, existingRpe, onSave }: Props) {
  const [selected, setSelected] = useState<number | null>(null)
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(alreadyLogged)

  const title = getRpeCardTitle(activity)
  const activityLabel = activity.type === 'game' ? 'partido' : 'entrenamiento'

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
        className="mb-5 rounded-2xl border p-5"
        style={{
          borderColor: rpe ? rpeColor(rpe) + '40' : '#edece7',
          backgroundColor: rpe ? rpeBg(rpe) : '#f9f9f7',
        }}
      >
        <div className="flex items-center gap-3">
          <CheckCircle2 className="size-6 shrink-0" style={{ color: '#2a6b4a' }} />
          <div>
            <p className="text-[14px] font-semibold text-[#302f2b]">
              RPE registrado {activity.daysAgo > 0 ? `— ${activity.dayName}` : '— hoy'}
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
    <div className="mb-5 overflow-hidden rounded-2xl border border-[#edece7] bg-white">
      {/* Header */}
      <div className="bg-[#2a6b4a] px-5 py-4">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#a8d8bc]">
          {activity.daysAgo === 0 ? 'Registro de hoy' : `Registro pendiente — ${activity.dayName}`}
        </p>
        <p className="mt-1 text-[17px] font-bold leading-snug text-white">{title}</p>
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
                  borderColor: isSelected ? rpeColor(n) : '#edece7',
                  backgroundColor: isSelected ? rpeColor(n) : '#fafaf8',
                  color: isSelected ? '#ffffff' : '#302f2b',
                }}
              >
                {n}
              </button>
            )
          })}
        </div>

        {/* Etiqueta RPE */}
        <div className="mb-4 flex justify-between text-[11px] text-[#8f8e8b]">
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
            className="mb-4 w-full resize-none rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 py-3 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
            placeholder={`¿Algo que quieras contarle a tu entrenador sobre el ${activityLabel}?`}
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        )}

        {/* CTA */}
        <button
          onClick={handleSave}
          disabled={!selected || saving}
          className="h-12 w-full rounded-xl text-[15px] font-bold text-white transition-opacity disabled:opacity-40"
          style={{ backgroundColor: selected ? rpeColor(selected) : '#2a6b4a' }}
        >
          {saving ? 'Guardando...' : 'Registrar esfuerzo →'}
        </button>
      </div>
    </div>
  )
}
