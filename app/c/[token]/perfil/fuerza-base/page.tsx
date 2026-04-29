'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Check } from 'lucide-react'
import { useStudentProfile } from '@/lib/hooks/use-student-profile'

const EXERCISES = [
  { key: 'back_squat',       label: 'Back Squat',      emoji: '🏋️', bg: 'bg-gray-100' },
  { key: 'bench_press',      label: 'Press de Banco',  emoji: '💪', bg: 'bg-amber-50' },
  { key: 'deadlift',         label: 'Peso Muerto',     emoji: '🔩', bg: 'bg-gray-100' },
  { key: 'overhead_press',   label: 'Press Militar',   emoji: '🥊', bg: 'bg-orange-50' },
  { key: 'power_clean',      label: 'Power Clean',     emoji: '⚡', bg: 'bg-yellow-50' },
]

export default function FuerzaBasePage() {
  const router = useRouter()
  const { state, supabase, reload } = useStudentProfile()
  const [values, setValues] = useState<Record<string, string>>({})
  const initialRef = useRef<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (state.status !== 'ready') return
    const raw = state.profile.strength_data ?? {}
    const initial = Object.fromEntries(
      EXERCISES.map(({ key }) => [key, raw[key] ? String(raw[key]) : ''])
    )
    setValues(initial)
    initialRef.current = initial
  }, [state.status]) // eslint-disable-line react-hooks/exhaustive-deps

  if (state.status === 'loading') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-[#edece7] border-t-[#2a6b4a]" />
      </div>
    )
  }

  if (state.status !== 'ready') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6 text-center">
        <p className="text-sm text-[#8f8e8b]">No se pudo cargar tu perfil.</p>
      </div>
    )
  }

  const { profile } = state
  const dirty = EXERCISES.some(({ key }) => values[key] !== initialRef.current[key])

  function updateValue(key: string, raw: string) {
    setSaved(false)
    setError(null)
    // Solo permitir números y un punto decimal
    const clean = raw.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1')
    setValues((prev) => ({ ...prev, [key]: clean }))
  }

  async function handleSave() {
    if (!dirty || saving) return
    setSaving(true)
    setError(null)
    try {
      const data: Record<string, number> = {}
      for (const { key } of EXERCISES) {
        const v = parseFloat(values[key] ?? '')
        if (!isNaN(v) && v > 0) data[key] = v
      }
      const { error: dbErr } = await supabase
        .from('clients')
        .update({ strength_data: data })
        .eq('id', profile.id)
      if (dbErr) throw dbErr
      await reload()
      initialRef.current = { ...values }
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch {
      setError('No se pudieron guardar los cambios. Intentá de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen pb-32 pt-5">
      {/* Header */}
      <div className="mb-6 flex items-center gap-3 px-4">
        <button
          onClick={() => router.back()}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#edece7] bg-white transition-colors hover:bg-[#fafaf8]"
        >
          <ArrowLeft className="size-4 text-[#302f2b]" />
        </button>
        <div>
          <h1 className="text-[20px] font-bold text-[#302f2b]">Fuerza Base</h1>
          <p className="text-[12px] text-[#8f8e8b]">
            Ingresá tus 1RM para calcular cargas automáticamente
          </p>
        </div>
      </div>

      {/* Lista de ejercicios */}
      <div className="mx-4 overflow-hidden rounded-2xl border border-[#edece7] bg-white">
        {EXERCISES.map(({ key, label, emoji, bg }, i) => (
          <div
            key={key}
            className={`flex items-center gap-4 px-4 py-4 ${i > 0 ? 'border-t border-[#edece7]' : ''}`}
          >
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-xl ${bg}`}>
              {emoji}
            </div>
            <div className="flex-1">
              <p className="text-[14px] font-semibold text-[#302f2b]">{label}</p>
              <p className="text-[12px] text-[#8f8e8b]">Máximo en 1 repetición</p>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step={0.5}
                value={values[key] ?? ''}
                onChange={(e) => updateValue(key, e.target.value)}
                placeholder="0"
                className="h-10 w-20 rounded-xl border border-[#edece7] bg-[#fafaf8] text-center text-[14px] font-semibold text-[#302f2b] placeholder:text-[#c0bfbc] focus:border-[#2a6b4a] focus:outline-none focus:ring-1 focus:ring-[#2a6b4a]"
              />
              <span className="text-[13px] font-medium text-[#8f8e8b]">kg</span>
            </div>
          </div>
        ))}
      </div>

      {error && (
        <p className="mx-4 mt-4 rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-600">
          {error}
        </p>
      )}

      {/* Botón guardar sticky */}
      <div className="fixed bottom-[72px] left-0 right-0 border-t border-[#edece7] bg-white px-4 py-3">
        <div className="mx-auto max-w-[430px]">
          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-bold text-white transition-all disabled:cursor-not-allowed disabled:opacity-40"
            style={{ backgroundColor: saved ? '#16a34a' : '#2a6b4a' }}
          >
            {saved ? (
              <><Check className="size-5" />¡Guardado!</>
            ) : saving ? (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              'Guardar cambios'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
