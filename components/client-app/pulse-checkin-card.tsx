'use client'

/**
 * PulseCheckinCard — card de check-in post-evento en la Home del atleta.
 * Pregunta sensación (caritas) + RPE, con nota opcional. Botón "Omitir" siempre
 * disponible. Efecto pulse para llamar la atención sin molestar.
 */

import { useState } from 'react'
import { CheckCircle2, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { createBrowserSupabase } from '@/lib/supabase/browser'
import { EVENT_TYPE_LABEL, EVENT_TYPE_ICON } from '@/components/client-app/player-agenda-shared'
import type { PulseBlock } from '@/components/client-app/pulse-logic'

const FEELINGS: { value: number; emoji: string; label: string }[] = [
  { value: 1, emoji: '😣', label: 'Muy mal' },
  { value: 2, emoji: '😕', label: 'Mal' },
  { value: 3, emoji: '😐', label: 'Normal' },
  { value: 4, emoji: '🙂', label: 'Bien' },
  { value: 5, emoji: '😄', label: 'Muy bien' },
]

const RPE_LABELS: Record<number, string> = {
  1: 'Muy fácil', 2: 'Fácil', 3: 'Moderado', 4: 'Algo difícil', 5: 'Difícil',
  6: 'Más difícil', 7: 'Muy difícil', 8: 'Duro', 9: 'Muy duro', 10: 'Máximo',
}

function rpeColor(rpe: number): string {
  if (rpe <= 3) return '#2a6b4a'
  if (rpe <= 6) return '#d4a024'
  if (rpe <= 8) return '#e07a2a'
  return '#e04a6b'
}

export function PulseCheckinCard({
  block,
  token,
  onDone,
}: {
  block: PulseBlock
  token: string
  onDone: () => void
}) {
  const [feeling, setFeeling] = useState<number | null>(null)
  const [rpe, setRpe]         = useState<number | null>(null)
  const [note, setNote]       = useState('')
  const [saving, setSaving]   = useState(false)
  const [done, setDone]       = useState(false)

  async function submit(status: 'responded' | 'skipped') {
    setSaving(true)
    const supabase = createBrowserSupabase()
    const { data, error } = await supabase.rpc('submit_event_checkin', {
      p_token:         token,
      p_last_event_id: block.lastEventId,
      p_rpe:           status === 'responded' ? rpe : null,
      p_feeling:       status === 'responded' ? feeling : null,
      p_note:          status === 'responded' ? (note.trim() || null) : null,
      p_status:        status,
    })
    setSaving(false)
    const result = data as { ok?: boolean; reason?: string } | null
    if (error || !result?.ok) {
      toast.error('No pudimos guardar el Pulse. Probá de nuevo.')
      return
    }
    if (status === 'responded') {
      setDone(true)
      setTimeout(onDone, 1600)
    } else {
      onDone()
    }
  }

  const canSubmit = feeling !== null && rpe !== null

  // ── Estado: registrado ─────────────────────────────────────────────────────
  if (done) {
    return (
      <div className="overflow-hidden rounded-2xl border border-[#c8ecd8] bg-[#f0f9f4] p-5">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="size-6 shrink-0 text-[#2a6b4a]" />
          <div>
            <p className="text-[14px] font-bold text-[#302f2b]">¡Gracias! Registrado</p>
            <p className="text-[13px] text-[#5f5e59]">Tu entrenador lo va a ver.</p>
          </div>
        </div>
      </div>
    )
  }

  // ── Estado: preguntar ──────────────────────────────────────────────────────
  return (
    <div className="overflow-hidden rounded-2xl border border-[#edece7] bg-white shadow-sm">
      {/* Header con pulse */}
      <div className="relative bg-[#2a6b4a] px-5 py-4">
        {/* punto pulsante */}
        <span className="absolute right-4 top-4 flex size-2.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#72e0a0] opacity-75" />
          <span className="relative inline-flex size-2.5 rounded-full bg-[#72e0a0]" />
        </span>
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#a8d8bc]">
          <Sparkles className="size-3" /> Check-in
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-[17px] font-bold leading-snug text-white">
          ¿Cómo te sentiste?
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-[#a8d8bc]">
          <span className="opacity-90">{EVENT_TYPE_ICON[block.type]}</span>
          {EVENT_TYPE_LABEL[block.type]} · {block.title}
        </p>
      </div>

      <div className="px-5 py-4">
        {/* Sensación — caritas */}
        <p className="mb-2 text-[12px] font-bold uppercase tracking-wider text-[#8f8e8b]">Sensación</p>
        <div className="mb-4 grid grid-cols-5 gap-2">
          {FEELINGS.map((f) => {
            const isSel = feeling === f.value
            return (
              <button
                key={f.value}
                onClick={() => setFeeling(f.value)}
                aria-label={f.label}
                className="flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl border-2 transition-all active:scale-95"
                style={{
                  borderColor:     isSel ? '#2a6b4a' : '#edece7',
                  backgroundColor: isSel ? '#f0f9f4' : '#fafaf8',
                }}
              >
                <span className="text-[22px] leading-none">{f.emoji}</span>
              </button>
            )
          })}
        </div>
        {feeling && (
          <p className="-mt-2 mb-4 text-center text-[12px] font-semibold text-[#2a6b4a]">
            {FEELINGS.find((f) => f.value === feeling)?.label}
          </p>
        )}

        {/* RPE */}
        <p className="mb-2 text-[12px] font-bold uppercase tracking-wider text-[#8f8e8b]">Esfuerzo (RPE)</p>
        <div className="mb-1 grid grid-cols-5 gap-2">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
            const isSel = rpe === n
            return (
              <button
                key={n}
                onClick={() => setRpe(n)}
                className="flex h-12 items-center justify-center rounded-xl border-2 text-[16px] font-bold transition-all active:scale-95"
                style={{
                  borderColor:     isSel ? rpeColor(n) : '#edece7',
                  backgroundColor: isSel ? rpeColor(n) : '#fafaf8',
                  color:           isSel ? '#ffffff' : '#302f2b',
                }}
              >
                {n}
              </button>
            )
          })}
        </div>
        <div className="mb-4 flex justify-between text-[11px] text-[#8f8e8b]">
          <span>Muy fácil</span>
          {rpe && <span className="font-semibold" style={{ color: rpeColor(rpe) }}>{RPE_LABELS[rpe]}</span>}
          <span>Máximo</span>
        </div>

        {/* Nota opcional — aparece tras elegir algo */}
        {(feeling || rpe) && (
          <textarea
            className="mb-4 w-full resize-none rounded-xl border border-[#edece7] bg-[#fafaf8] px-4 py-3 text-[14px] text-[#302f2b] placeholder:text-[#8f8e8b] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
            placeholder="¿Algo para contarle a tu entrenador? (opcional)"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        )}

        {/* CTA + Omitir */}
        <button
          onClick={() => void submit('responded')}
          disabled={!canSubmit || saving}
          className="h-12 w-full rounded-xl text-[15px] font-bold text-white transition-opacity disabled:opacity-40"
          style={{ backgroundColor: canSubmit ? '#2a6b4a' : '#9bb3a6' }}
        >
          {saving ? 'Guardando…' : 'Registrar →'}
        </button>
        <button
          onClick={() => void submit('skipped')}
          disabled={saving}
          className="mt-2 h-9 w-full text-[13px] font-semibold text-[#8f8e8b] transition-colors hover:text-[#5f5e59] disabled:opacity-40"
        >
          Omitir
        </button>
      </div>
    </div>
  )
}
