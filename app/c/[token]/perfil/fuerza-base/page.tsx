'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { IconArrowLeft as ArrowLeft, IconCheck as Check } from '@tabler/icons-react'
import { useStudentProfile } from '@/lib/hooks/use-student-profile'
import { StrengthProfileChart } from '@/components/client-app/strength-profile-chart'
import { markKeyIcon } from '@/components/client-app/app-icons'

const EXERCISES = [
  { key: 'back_squat',    label: 'Back Squat',        category: 'Sentadilla' },
  { key: 'front_squat',   label: 'Front Squat',       category: 'Sentadilla' },
  { key: 'bench_press',   label: 'Press de Banco',    category: 'Empuje' },
  { key: 'incline_press', label: 'Press Inclinado',   category: 'Empuje' },
  { key: 'overhead_press',label: 'Press Militar',     category: 'Empuje' },
  { key: 'deadlift',      label: 'Peso Muerto',       category: 'Bisagra' },
  { key: 'rdl',           label: 'RDL',               category: 'Bisagra' },
  { key: 'hip_thrust',    label: 'Hip Thrust',        category: 'Bisagra' },
  { key: 'barbell_row',   label: 'Remo con Barra',    category: 'Tirón' },
  { key: 'pullup',        label: 'Dominadas (+peso)', category: 'Tirón' },
  { key: 'power_clean',   label: 'Power Clean',       category: 'Olímpico' },
  { key: 'power_snatch',  label: 'Power Snatch',      category: 'Olímpico' },
]

// Paleta de color por categoría — fondo translúcido + ícono de color para que
// se lea igual en claro y oscuro (los pasteles fijos quedaban invisibles en dark).
const CATEGORY_STYLES: Record<string, { bg: string; icon: string; dot: string }> = {
  Sentadilla: { bg: 'rgba(251,191,36,0.14)', icon: '#f59e0b', dot: 'bg-amber-400' },
  Empuje:     { bg: 'rgba(96,165,250,0.14)', icon: '#60a5fa', dot: 'bg-blue-400' },
  Bisagra:    { bg: 'rgba(251,146,60,0.14)', icon: '#fb923c', dot: 'bg-orange-400' },
  Tirón:      { bg: 'rgba(45,212,191,0.14)', icon: '#2dd4bf', dot: 'bg-teal-500' },
  Olímpico:   { bg: 'rgba(250,204,21,0.14)', icon: '#eab308', dot: 'bg-yellow-500' },
}

// Agrupar ejercicios por categoría manteniendo el orden de aparición
const CATEGORIES = Array.from(new Set(EXERCISES.map((e) => e.category)))

export default function FuerzaBasePage() {
  const router = useRouter()
  const params = useParams<{ token: string }>()
  const { state, supabase, reload } = useStudentProfile(params.token)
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
        <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-(color:--app-border) border-t-(color:--app-accent)" />
      </div>
    )
  }

  if (state.status !== 'ready') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6 text-center">
        <p className="text-sm text-(color:--app-text-muted)">No se pudo cargar tu perfil.</p>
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

      // Guardar por RPC (resuelve el cliente por token, no toca la tabla directo).
      // Fallback al update directo si el RPC aún no está desplegado (migración
      // pendiente) → no rompe el guardado en ningún momento.
      const { data: rpcRes, error: rpcErr } = await supabase.rpc('update_client_strength', {
        p_token: profile.client_token,
        p_data:  data,
      })

      const rpcMissing = !!rpcErr && /update_client_strength|PGRST202|does not exist|Could not find the function/i.test(rpcErr.message ?? '')

      if (rpcMissing) {
        const { error: dbErr } = await supabase
          .from('clients')
          .update({ strength_data: data })
          .eq('id', profile.id)
        if (dbErr) throw dbErr
      } else if (rpcErr) {
        throw rpcErr
      } else if (!(rpcRes as { ok?: boolean } | null)?.ok) {
        throw new Error('No se pudo guardar')
      }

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
    <div
      className="min-h-screen pb-32 pt-5"
      style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
    >
      {/* Header */}
      <div className="mb-4 flex items-center gap-3 px-4">
        <button
          onClick={() => router.back()}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-(color:--app-border) bg-(--app-surface) transition-colors hover:bg-(--app-bg) active:bg-(--app-border)"
        >
          <ArrowLeft className="size-4 text-(color:--app-text)" />
        </button>
        <div>
          <h1 className="text-[20px] font-bold text-(color:--app-text)">Fuerza Base</h1>
          <p className="text-[12px] text-(color:--app-text-muted)">Ingresá tus máximos en 1 repetición (1RM)</p>
        </div>
      </div>

      {/* Descripción */}
      <div className="mx-4 mb-5 rounded-lg border border-(color:--app-border) bg-(--app-surface) px-4 py-3">
        <p className="text-[13px] text-(color:--app-text-muted) leading-relaxed">
          Tu entrenador usa estos datos para calcular tus cargas automáticamente.
        </p>
      </div>

      {/* Perfil de fuerza (gráfico) — solo si ya cargó valores */}
      <div className="mx-4 mb-5">
        <StrengthProfileChart strengthData={profile.strength_data} />
      </div>

      {/* Ejercicios agrupados por categoría */}
      <div className="space-y-5 px-4">
        {CATEGORIES.map((cat) => {
          const catExercises = EXERCISES.filter((e) => e.category === cat)
          const style = CATEGORY_STYLES[cat] ?? { bg: 'rgba(148,163,184,0.14)', icon: '#94a3b8', dot: 'bg-gray-400' }

          return (
            <div key={cat}>
              {/* Etiqueta de categoría */}
              <div className="mb-2 flex items-center gap-2 px-1">
                <div className={`h-2 w-2 rounded-full ${style.dot}`} />
                <p className="text-[11px] font-bold uppercase tracking-widest text-(color:--app-text-muted)">
                  {cat}
                </p>
              </div>

              {/* Card de ejercicios */}
              <div className="overflow-hidden rounded-lg border border-(color:--app-border) bg-(--app-surface)">
                {catExercises.map(({ key, label }, i) => {
                  const RowIcon = markKeyIcon(key)
                  return (
                  <div
                    key={key}
                    className={`flex items-center gap-4 px-4 py-4 ${i > 0 ? 'border-t border-(color:--app-border-2)' : ''}`}
                  >
                    {/* Ícono */}
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg" style={{ background: style.bg }}>
                      <RowIcon className="size-5" stroke={1.75} style={{ color: style.icon }} />
                    </div>

                    {/* Nombre */}
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-semibold text-(color:--app-text)">{label}</p>
                      <p className="text-[11px] text-(color:--app-text-muted)">Máx. 1 rep</p>
                    </div>

                    {/* Input de peso */}
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step={0.5}
                        value={values[key] ?? ''}
                        onChange={(e) => updateValue(key, e.target.value)}
                        placeholder="—"
                        className="h-11 w-[72px] rounded-xl border border-(color:--app-border) bg-(--app-bg) text-center text-[15px] font-bold text-(color:--app-text) placeholder:text-(color:--app-text-faint) focus:border-(color:--app-accent) focus:bg-(--app-surface) focus:outline-none focus:ring-1 focus:ring-(--app-accent)"
                      />
                      <span className="text-[12px] font-medium text-(color:--app-text-muted)">kg</span>
                    </div>
                  </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {error && (
        <p className="mx-4 mt-4 rounded-xl bg-red-50 px-4 py-3 text-[13px] text-red-600">
          {error}
        </p>
      )}

      {/* Botón guardar sticky */}
      <div className="fixed bottom-[72px] left-0 right-0 border-t border-(color:--app-border) bg-(--app-surface) px-4 py-3">
        <div className="mx-auto max-w-[430px]">
          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-bold text-(color:--app-btn-fg) transition-all disabled:cursor-not-allowed disabled:opacity-40"
            style={{ backgroundColor: saved ? '#16a34a' : 'var(--app-btn)' }}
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
