'use client'

/**
 * PulseCheckinCard — card de check-in post-evento en la Home del atleta.
 * Pregunta sensación (caritas) + RPE, con nota opcional. Botón "Omitir" siempre
 * disponible. Efecto pulse para llamar la atención sin molestar.
 */

import { useState } from 'react'
import { IconCircleCheck as CheckCircle2, IconSend as Send, IconSparkles as Sparkles } from '@tabler/icons-react'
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
  if (rpe <= 3) return 'var(--app-accent)'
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
      <div className="overflow-hidden rounded-lg border border-[#c8ecd8] bg-(--app-accent-soft) p-5">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="size-6 shrink-0 text-(color:--app-accent-fg)" />
          <div>
            <p className="text-[14px] font-bold text-(color:--app-text)">¡Gracias! Registrado</p>
            <p className="text-[13px] text-(color:--app-text-soft)">Tu entrenador lo va a ver.</p>
          </div>
        </div>
      </div>
    )
  }

  // ── Estado: preguntar ──────────────────────────────────────────────────────
  return (
    <div className="overflow-hidden rounded-lg border border-(color:--app-border) bg-(--app-surface) shadow-sm">
      {/* Header con pulse */}
      <div className="relative bg-(--app-accent) px-5 py-4">
        {/* punto pulsante — tinta oscura para verse sobre la menta */}
        <span className="absolute right-4 top-4 flex size-2.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-(--app-on-accent) opacity-60" />
          <span className="relative inline-flex size-2.5 rounded-full bg-(--app-on-accent)" />
        </span>
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-(color:--app-on-accent) opacity-70">
          <Sparkles className="size-3" /> Check-in
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-[17px] font-bold leading-snug text-(color:--app-on-accent)">
          ¿Cómo te sentiste?
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-(color:--app-on-accent) opacity-70">
          <span className="opacity-90">{EVENT_TYPE_ICON[block.type]}</span>
          {EVENT_TYPE_LABEL[block.type]} · {block.title}
        </p>
      </div>

      <div className="px-5 py-4">
        {/* Sensación — caritas */}
        <p className="mb-2 text-[12px] font-bold uppercase tracking-wider text-(color:--app-text-muted)">Sensación</p>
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
                  borderColor:     isSel ? 'var(--app-accent)' : 'var(--app-border)',
                  backgroundColor: isSel ? 'var(--app-accent-soft)' : 'var(--app-bg)',
                }}
              >
                <span className="text-[22px] leading-none">{f.emoji}</span>
              </button>
            )
          })}
        </div>
        {feeling && (
          <p className="-mt-2 mb-4 text-center text-[12px] font-semibold text-(color:--app-accent-fg)">
            {FEELINGS.find((f) => f.value === feeling)?.label}
          </p>
        )}

        {/* RPE */}
        <p className="mb-2 text-[12px] font-bold uppercase tracking-wider text-(color:--app-text-muted)">Esfuerzo (RPE)</p>
        <div className="mb-1 grid grid-cols-5 gap-2">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
            const isSel = rpe === n
            return (
              <button
                key={n}
                onClick={() => setRpe(n)}
                className="flex h-12 items-center justify-center rounded-xl border-2 text-[16px] font-bold transition-all active:scale-95"
                style={{
                  borderColor:     isSel ? rpeColor(n) : 'var(--app-border)',
                  backgroundColor: isSel ? rpeColor(n) : 'var(--app-bg)',
                  color:           isSel ? 'var(--app-on-accent)' : 'var(--app-text)',
                }}
              >
                {n}
              </button>
            )
          })}
        </div>
        <div className="mb-4 flex justify-between text-[11px] text-(color:--app-text-muted)">
          <span>Muy fácil</span>
          {rpe && <span className="font-semibold" style={{ color: rpeColor(rpe) }}>{RPE_LABELS[rpe]}</span>}
          <span>Máximo</span>
        </div>

        {/* Nota opcional — aparece tras elegir algo */}
        {(feeling || rpe) && (
          <textarea
            className="mb-4 w-full resize-none rounded-xl border border-(color:--app-border) bg-(--app-bg) px-4 py-3 text-[14px] text-(color:--app-text) placeholder:text-(color:--app-text-muted) focus:outline-none focus:ring-1 focus:ring-(--app-accent)"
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
          className="flex h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-[15px] font-bold text-(color:--app-btn-fg) transition-opacity disabled:opacity-40"
          style={{ backgroundColor: canSubmit ? 'var(--app-btn)' : '#9bb3a6' }}
        >
          {saving ? 'Guardando…' : (<>Registrar <Send className="size-4" strokeWidth={2} /></>)}
        </button>
        <button
          onClick={() => void submit('skipped')}
          disabled={saving}
          className="mt-2 h-9 w-full text-[13px] font-semibold text-(color:--app-text-muted) transition-colors hover:text-(color:--app-text-soft) disabled:opacity-40"
        >
          Omitir
        </button>
      </div>
    </div>
  )
}
