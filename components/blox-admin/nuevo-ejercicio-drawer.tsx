'use client'

import * as React from 'react'
import { toast } from 'sonner'
import { IconLink as Link2, IconX as X } from '@tabler/icons-react'
import { createBrowserSupabase } from '@/lib/supabase/browser'

const MUSCLE_GROUPS = [
  'Abdominales',
  'Aductores',
  'Antebrazos',
  'Bíceps',
  'Core',
  'Cuádriceps',
  'Deltoides',
  'Espalda',
  'Flexores de cadera',
  'Full body',
  'Gemelos',
  'Glúteos',
  'Hombros',
  'Isquiotibiales',
  'Pecho',
  'Trapecios',
  'Tríceps',
]

const MEASUREMENT_LABELS: Record<string, string> = {
  reps_weight: 'Reps / Peso',
  time: 'Tiempo',
  distance: 'Distancia',
}

export type ExerciseOut = {
  id: string
  name: string
  muscleGroup: string
  videoUrl?: string
  description?: string
  measurementType: string
}

type Props = {
  open: boolean
  onClose: () => void
  onSaved: (exercise: ExerciseOut) => void
  /** Si se pasa, el drawer funciona en modo edición */
  editingExercise?: ExerciseOut | null
}

export function NuevoEjercicioDrawer({ open, onClose, onSaved, editingExercise }: Props) {
  const isEditing = !!editingExercise

  const [name, setName] = React.useState('')
  const [muscleGroup, setMuscleGroup] = React.useState('')
  const [measurementType, setMeasurementType] = React.useState('reps_weight')
  const [description, setDescription] = React.useState('')
  const [videoUrl, setVideoUrl] = React.useState('')
  const [saving, setSaving] = React.useState(false)

  // Hidratar campos cuando se abre en modo edición
  React.useEffect(() => {
    if (open && editingExercise) {
      setName(editingExercise.name)
      setMuscleGroup(editingExercise.muscleGroup)
      setMeasurementType(editingExercise.measurementType ?? 'reps_weight')
      setDescription(editingExercise.description ?? '')
      setVideoUrl(editingExercise.videoUrl ?? '')
    } else if (!open) {
      setName('')
      setMuscleGroup('')
      setMeasurementType('reps_weight')
      setDescription('')
      setVideoUrl('')
      setSaving(false)
    }
  }, [open, editingExercise])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) { toast.error('Escribí el nombre del ejercicio.'); return }
    if (!muscleGroup) { toast.error('Seleccioná el grupo muscular.'); return }

    setSaving(true)
    try {
      const payload = {
        name: name.trim(),
        muscle_group: muscleGroup,
        measurement_type: measurementType,
        description: description.trim() || undefined,
        video_url: videoUrl.trim() || undefined,
      }

      const url = isEditing
        ? `/api/blox-admin/exercises/${encodeURIComponent(editingExercise!.id)}`
        : '/api/blox-admin/exercises'
      const method = isEditing ? 'PATCH' : 'POST'

      // Bearer token de Supabase Auth — el endpoint lo necesita para validar al coach
      const supabase = createBrowserSupabase()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) {
        toast.error('Sesión expirada. Volvé a iniciar sesión.')
        setSaving(false)
        return
      }

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payload),
      })
      const json = (await res.json()) as { ok?: boolean; data?: ExerciseOut; error?: string }

      if (!res.ok || !json.ok || !json.data) {
        toast.error(json.error ?? 'No se pudo guardar el ejercicio.')
        setSaving(false)
        return
      }

      toast.success(isEditing ? `«${json.data.name}» actualizado.` : `«${json.data.name}» agregado al catálogo.`)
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
      <div className="fixed inset-0 z-[60] bg-black/30 transition-opacity" aria-hidden onClick={onClose} />

      {/* Drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ejercicio-drawer-title"
        className="fixed bottom-0 right-0 top-0 z-[70] flex w-full max-w-md flex-col bg-white shadow-2xl"
        style={{ fontFamily: "var(--font-dm-sans), system-ui, sans-serif" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E7EAE6] px-6 py-4">
          <div>
            <h2 id="ejercicio-drawer-title" className="text-[17px] font-semibold text-[#0C0E0C]">
              {isEditing ? 'Editar ejercicio' : 'Nuevo ejercicio'}
            </h2>
            {isEditing && (
              <p className="mt-0.5 text-[12px] text-[#667069]">{editingExercise!.name}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 items-center justify-center rounded-lg text-[#667069] transition-colors hover:bg-[#FAFBF8] hover:text-[#0C0E0C]"
            aria-label="Cerrar"
          >
            <X className="size-5" strokeWidth={2} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto">
          <div className="flex flex-col gap-5 px-6 py-6">

            {/* Nombre */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ex-name" className="text-[14px] font-semibold text-[#0C0E0C]">
                Nombre <span className="text-red-500">*</span>
              </label>
              <input
                id="ex-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ej. Sentadilla trasera con barra"
                className="h-11 rounded-xl border border-[#E7EAE6] px-4 text-[14px] text-[#0C0E0C] placeholder:text-[#c0bfbb] focus:border-[#2a6b4a] focus:outline-none"
                autoFocus
                maxLength={120}
              />
            </div>

            {/* Grupo muscular */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ex-muscle" className="text-[14px] font-semibold text-[#0C0E0C]">
                Grupo muscular <span className="text-red-500">*</span>
              </label>
              <select
                id="ex-muscle"
                value={muscleGroup}
                onChange={(e) => setMuscleGroup(e.target.value)}
                className="h-11 rounded-xl border border-[#E7EAE6] px-4 text-[14px] text-[#0C0E0C] focus:border-[#2a6b4a] focus:outline-none"
              >
                <option value="">Seleccioná un grupo…</option>
                {MUSCLE_GROUPS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            {/* Tipo de medición */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[14px] font-semibold text-[#0C0E0C]">Tipo de medición</span>
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(MEASUREMENT_LABELS).map(([value, label]) => (
                  <label
                    key={value}
                    className={[
                      'flex cursor-pointer items-center justify-center rounded-xl border py-2.5 text-[13px] font-medium transition-colors',
                      measurementType === value
                        ? 'border-[#2a6b4a] bg-[#f0f9f4] text-[#2a6b4a]'
                        : 'border-[#E7EAE6] text-[#667069] hover:border-[#2a6b4a]/40',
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
              <p className="text-[12px] text-[#667069]">
                {measurementType === 'reps_weight' && 'Para ejercicios que se miden en series, reps y carga (la mayoría).'}
                {measurementType === 'time' && 'Para planchas, isométricos y ejercicios de tiempo sostenido.'}
                {measurementType === 'distance' && 'Para correr, caminata cargada y ejercicios de distancia.'}
              </p>
            </div>

            {/* Video URL */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ex-video" className="text-[14px] font-semibold text-[#0C0E0C]">
                Video de referencia{' '}
                <span className="text-[12px] font-normal text-[#929697]">(opcional)</span>
              </label>
              <div className="flex items-center gap-2 rounded-xl border border-[#E7EAE6] px-3 focus-within:border-[#2a6b4a]">
                <Link2 className="size-4 shrink-0 text-[#667069]" />
                <input
                  id="ex-video"
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  className="h-11 min-w-0 flex-1 bg-transparent text-[14px] text-[#0C0E0C] placeholder:text-[#c0bfbb] focus:outline-none"
                />
                {videoUrl && (
                  <a
                    href={videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-[12px] font-semibold text-[#2a6b4a] hover:underline"
                  >
                    Ver
                  </a>
                )}
              </div>
              <p className="text-[12px] text-[#667069]">
                El cliente ve este video al revisar su rutina. YouTube, Instagram, etc.
              </p>
            </div>

            {/* Descripción */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="ex-desc" className="text-[14px] font-semibold text-[#0C0E0C]">
                Descripción / Técnica{' '}
                <span className="text-[12px] font-normal text-[#929697]">(opcional)</span>
              </label>
              <textarea
                id="ex-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Cómo ejecutar el ejercicio, puntos clave de técnica, errores comunes…"
                rows={4}
                maxLength={600}
                className="resize-none rounded-xl border border-[#E7EAE6] px-4 py-3 text-[14px] text-[#0C0E0C] placeholder:text-[#c0bfbb] focus:border-[#2a6b4a] focus:outline-none"
              />
              <p className="text-right text-[11px] text-[#c0bfbb]">{description.length}/600</p>
            </div>
          </div>

          <div className="flex-1" />

          {/* Actions */}
          <div className="flex gap-3 border-t border-[#E7EAE6] px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="flex-1 rounded-xl border border-[#E7EAE6] py-2.5 text-[14px] font-medium text-[#667069] transition-colors hover:bg-[#FAFBF8] disabled:opacity-40"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-[var(--admin-btn)] py-2.5 text-[14px] font-bold text-[var(--admin-btn-fg)] transition-colors hover:bg-[var(--admin-btn-hover)] disabled:opacity-50"
            >
              {saving ? 'Guardando…' : isEditing ? 'Guardar cambios' : 'Guardar ejercicio'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}
