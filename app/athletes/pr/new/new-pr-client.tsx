'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { ArrowLeft, ChevronDown, Loader2 } from 'lucide-react'

type Movement = { id: string; slug: string; name: string; category: string; measurement: string }

function createSupabase() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
}

function formatTimePreview(mins: string, secs: string): string {
  const m = parseInt(mins) || 0
  const s = parseInt(secs) || 0
  if (m === 0 && s === 0) return '—'
  if (m > 0 && s > 0) return `${m}m ${s.toString().padStart(2, '0')}s`
  if (m > 0) return `${m}m`
  return `${s}s`
}

const CAT_LABELS: Record<string, string> = {
  strength: 'Fuerza', benchmark: 'CrossFit Benchmarks', hyrox: 'HYROX', endurance: 'Resistencia',
}

export function NewPRClient({ athleteId }: { athleteId: string }) {
  const router = useRouter()
  const supabase = createSupabase()

  const [movements, setMovements] = useState<Movement[]>([])
  const [selectedMovement, setSelectedMovement] = useState<string | null>(null)
  const [prValue, setPrValue] = useState('')
  const [timeMinutes, setTimeMinutes] = useState('')
  const [timeSeconds, setTimeSeconds] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase.from('athlete_movements').select('id, slug, name, category, measurement').order('sort_order')
      .then(({ data }) => setMovements(data ?? []))
  }, [])

  const movement = movements.find(m => m.id === selectedMovement)
  const isTime = movement?.measurement === 'time_seconds'

  const hasValue = isTime
    ? (parseInt(timeMinutes) || 0) > 0 || (parseInt(timeSeconds) || 0) > 0
    : parseFloat(prValue) > 0

  const preview = !movement ? null : isTime
    ? formatTimePreview(timeMinutes, timeSeconds)
    : prValue ? `${prValue} ${movement.measurement === 'reps' ? 'reps' : 'kg'}` : null

  async function handleSave() {
    if (!movement || !hasValue) return
    setSaving(true)
    setError(null)

    let numericValue = 0
    if (isTime) {
      numericValue = (parseInt(timeMinutes) || 0) * 60 + (parseInt(timeSeconds) || 0)
    } else if (movement.measurement === 'reps') {
      numericValue = parseInt(prValue)
    } else {
      numericValue = parseFloat(prValue)
    }

    // Upsert: si ya existe un PR para el mismo movimiento en el mismo día, actualiza el valor.
    // La constraint unique(athlete_id, movement_id, achieved_at) genera 409 con plain insert.
    const { data, error: err } = await supabase
      .from('personal_records')
      .upsert(
        { athlete_id: athleteId, movement_id: movement.id, value: numericValue },
        { onConflict: 'athlete_id,movement_id,achieved_at', ignoreDuplicates: false }
      )
      .select('id')
      .single()

    if (err || !data) {
      setError('No se pudo guardar. Intentá de nuevo.')
      setSaving(false)
      return
    }

    router.push(`/card/${data.id}`)
  }

  return (
    <div className="flex min-h-screen flex-col px-4 py-8">
      {/* Nav */}
      <div className="mb-8 flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="flex h-10 w-10 items-center justify-center rounded-[10px] transition-opacity hover:opacity-70"
          style={{ background: 'var(--color-ath-surface-2)', color: 'var(--color-ath-text-2)' }}
        >
          <ArrowLeft className="size-4" />
        </button>
        <h1 className="text-[20px] font-semibold" style={{ letterSpacing: '-0.01em' }}>
          Cargar marca
        </h1>
      </div>

      <div className="mx-auto w-full max-w-[480px] flex flex-col gap-5">
        {/* Movement selector */}
        <div>
          <label className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.10em]" style={{ color: 'var(--color-ath-text-3)' }}>
            Ejercicio
          </label>
          <div className="relative">
            <select
              value={selectedMovement ?? ''}
              onChange={(e) => {
                setSelectedMovement(e.target.value || null)
                setPrValue(''); setTimeMinutes(''); setTimeSeconds('')
              }}
              className="h-12 w-full appearance-none rounded-[12px] border px-4 pr-10 text-[15px] font-medium outline-none"
              style={{
                background: 'var(--color-ath-surface-2)',
                borderColor: 'var(--color-ath-border)',
                color: selectedMovement ? 'var(--color-ath-text)' : 'var(--color-ath-text-3)',
              }}
              onFocus={(e) => { e.target.style.borderColor = 'var(--color-ath-border-strong)' }}
              onBlur={(e) => { e.target.style.borderColor = 'var(--color-ath-border)' }}
            >
              <option value="">Elegí un ejercicio</option>
              {['strength', 'benchmark', 'hyrox', 'endurance'].map(cat => {
                const items = movements.filter(m => m.category === cat)
                if (!items.length) return null
                return (
                  <optgroup key={cat} label={CAT_LABELS[cat]}>
                    {items.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </optgroup>
                )
              })}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2" style={{ color: 'var(--color-ath-text-3)' }} />
          </div>
        </div>

        {/* Value input */}
        {movement && (
          <div>
            <label className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.10em]" style={{ color: 'var(--color-ath-text-3)' }}>
              {isTime ? 'Tiempo' : movement.measurement === 'reps' ? 'Repeticiones' : 'Peso (kg)'}
            </label>
            {isTime ? (
              <div className="flex gap-3">
                {[
                  { label: 'min', val: timeMinutes, set: setTimeMinutes },
                  { label: 'seg', val: timeSeconds, set: setTimeSeconds },
                ].map(({ label, val, set }) => (
                  <div key={label} className="relative flex-1">
                    <input
                      type="number" inputMode="numeric" value={val}
                      onChange={e => set(e.target.value)} placeholder="0"
                      className="h-14 w-full rounded-[12px] border px-4 pr-14 text-[20px] font-medium outline-none"
                      style={{ background: 'var(--color-ath-surface-2)', borderColor: 'var(--color-ath-border)', color: 'var(--color-ath-text)' }}
                      onFocus={e => { e.target.style.borderColor = 'var(--color-ath-border-strong)' }}
                      onBlur={e => { e.target.style.borderColor = 'var(--color-ath-border)' }}
                    />
                    <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[13px]" style={{ color: 'var(--color-ath-text-3)' }}>{label}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="relative">
                <input
                  type="number" inputMode="decimal" value={prValue}
                  onChange={e => setPrValue(e.target.value)} placeholder="0" autoFocus
                  className="h-14 w-full rounded-[12px] border px-4 pr-16 text-[24px] font-medium outline-none"
                  style={{ background: 'var(--color-ath-surface-2)', borderColor: 'var(--color-ath-border)', color: 'var(--color-ath-text)' }}
                  onFocus={e => { e.target.style.borderColor = 'var(--color-ath-border-strong)' }}
                  onBlur={e => { e.target.style.borderColor = 'var(--color-ath-border)' }}
                />
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[14px] font-medium" style={{ color: 'var(--color-ath-text-3)' }}>
                  {movement.measurement === 'reps' ? 'reps' : 'kg'}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Preview */}
        {preview && (
          <div
            className="rounded-[16px] border p-5 text-center"
            style={{ background: 'var(--color-ath-surface)', borderColor: 'var(--color-ath-border)' }}
          >
            <div className="text-[11px] font-semibold uppercase tracking-[0.10em] mb-2" style={{ color: 'var(--color-ath-text-3)' }}>
              {movement?.name}
            </div>
            <div className="text-[40px] font-semibold leading-none" style={{ color: 'var(--color-ath-brand-light)', letterSpacing: '-0.02em' }}>
              {preview}
            </div>
          </div>
        )}

        {error && (
          <p className="rounded-[8px] p-3 text-[13px]" style={{ background: 'rgba(221,92,79,0.1)', color: 'var(--color-ath-danger)' }}>
            {error}
          </p>
        )}

        <button
          onClick={handleSave}
          disabled={!hasValue || saving}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-[12px] text-[15px] font-semibold transition-all active:scale-[0.98] disabled:opacity-40"
          style={{ background: 'var(--color-ath-brand)', color: '#F0F2EF' }}
        >
          {saving ? <Loader2 className="size-5 animate-spin" /> : 'Guardar y generar tarjeta →'}
        </button>
      </div>
    </div>
  )
}
