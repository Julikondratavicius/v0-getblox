'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { X } from 'lucide-react'

const MUSCLE_GROUPS = [
  'Abdominales',
  'Aductores',
  'Bíceps',
  'Core',
  'Cuádriceps',
  'Deltoides',
  'Espalda',
  'Flexores de cadera',
  'Glúteos',
  'Hombros',
  'Isquiotibiales',
  'Pantorrillas',
  'Pecho',
  'Tríceps',
  'Trapecios',
]

const MEASUREMENT_LABELS: Record<string, string> = {
  reps_weight: 'Repeticiones / Peso',
  time: 'Tiempo',
  distance: 'Distancia',
}

type NewExercise = {
  id: string
  name: string
  muscleGroup: string
}

type Props = {
  open: boolean
  onClose: () => void
  onSaved: (exercise: NewExercise) => void
}

export function NuevoEjercicioDrawer({ open, onClose, onSaved }: Props) {
  const [name, setName] = React.useState('')
  const [muscleGroup, setMuscleGroup] = React.useState('')
  const [measurementType, setMeasurementType] = React.useState('reps_weight')
  const [description, setDescription] = React.useState('')
  const [saving, setSaving] = React.useState(false)

  React.useEffect(() => {
    if (!open) {
      setName('')
      setMuscleGroup('')
      setMeasurementType('reps_weight')
      setDescription('')
      setSaving(false)
    }
  }, [open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !muscleGroup) {
      toast.error('Completá el nombre y el grupo muscular.')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/blox-admin/exercises', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          muscle_group: muscleGroup,
          measurement_type: measurementType,
          description: description.trim() || undefined,
        }),
      })
      const json = (await res.json()) as { ok?: boolean; data?: NewExercise; error?: string }
      if (!res.ok || !json.ok || !json.data) {
        toast.error(json.error ?? 'No se pudo guardar el ejercicio.')
        setSaving(false)
        return
      }
      toast.success(`«${json.data.name}» agregado al catálogo.`)
      onSaved(json.data)
      onClose()
    } catch {
      toast.error('Error de red al guardar.')
      setSaving(false)
    }
  }

  if (!open) return null

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-40 bg-black/30"
        aria-hidden
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="nuevo-ejercicio-title"
        className="fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-md flex-col bg-white shadow-2xl"
        style={{ fontFamily: "'Satoshi', system-ui, sans-serif" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#edece7] px-6 py-4">
          <h2 id="nuevo-ejercicio-title" className="text-lg font-semibold text-[#302f2b]">
            Nuevo ejercicio
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-lg text-[#8f8e8b] transition-colors hover:bg-[#fafaf8] hover:text-[#302f2b]"
            aria-label="Cerrar"
          >
            <X className="size-5" strokeWidth={2} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-6">
          {/* Nombre */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ex-name" className="text-[15px] font-medium text-[#302f2b]">
              Nombre <span className="text-red-500">*</span>
            </label>
            <input
              id="ex-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ej. Sentadilla trasera con barra"
              className="h-10 rounded-xl border border-[#edece7] px-4 text-base text-[#302f2b] placeholder:text-[#c0bfbb] focus:border-[#2a6b4a] focus:outline-none"
              autoFocus
              maxLength={120}
            />
          </div>

          {/* Grupo muscular */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ex-muscle" className="text-[15px] font-medium text-[#302f2b]">
              Grupo muscular <span className="text-red-500">*</span>
            </label>
            <select
              id="ex-muscle"
              value={muscleGroup}
              onChange={(e) => setMuscleGroup(e.target.value)}
              className="h-10 rounded-xl border border-[#edece7] px-4 text-base text-[#302f2b] focus:border-[#2a6b4a] focus:outline-none"
            >
              <option value="">Seleccioná un grupo…</option>
              {MUSCLE_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          {/* Medición */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[15px] font-medium text-[#302f2b]">Tipo de medición</span>
            <div className="flex gap-3">
              {Object.entries(MEASUREMENT_LABELS).map(([value, label]) => (
                <label
                  key={value}
                  className={[
                    'flex flex-1 cursor-pointer items-center justify-center rounded-xl border py-2.5 text-[14px] font-medium transition-colors',
                    measurementType === value
                      ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#2a6b4a]'
                      : 'border-[#edece7] text-[#5e5d5c] hover:border-[#2a6b4a]/40',
                  ].join(' ')}
                >
                  <input
                    type="radio"
                    name="measurement_type"
                    value={value}
                    checked={measurementType === value}
                    onChange={() => setMeasurementType(value)}
                    className="sr-only"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          {/* Descripción */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ex-desc" className="text-[15px] font-medium text-[#302f2b]">
              Descripción{' '}
              <span className="text-[13px] font-normal text-[#929697]">(opcional)</span>
            </label>
            <textarea
              id="ex-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Cómo ejecutar el ejercicio, puntos clave de técnica…"
              rows={4}
              maxLength={500}
              className="resize-none rounded-xl border border-[#edece7] px-4 py-3 text-base text-[#302f2b] placeholder:text-[#c0bfbb] focus:border-[#2a6b4a] focus:outline-none"
            />
          </div>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Actions */}
          <div className="flex gap-3 border-t border-[#edece7] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="flex-1 rounded-xl border border-[#edece7] py-2.5 text-[15px] font-medium text-[#5e5d5c] transition-colors hover:bg-[#fafaf8] disabled:opacity-40"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-[#2a6b4a] py-2.5 text-[15px] font-bold text-white transition-colors hover:bg-[#235a3e] disabled:opacity-50"
            >
              {saving ? 'Guardando…' : 'Guardar ejercicio'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
